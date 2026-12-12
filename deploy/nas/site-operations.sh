#!/bin/sh
# Install under the NAS Compose project's tools/ directory.
set -eu
umask 077

readonly PROJECT=$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)
readonly NAS_ROOT=/vol2/1000/docker
readonly API=fiscalhot-staging-api-1
readonly COLLECTOR=$NAS_ROOT/fiscalhot-latest-collector-20261028
readonly DAILY=$NAS_ROOT/fiscalhot-daily-collect-20261202
readonly SUMMARY=$NAS_ROOT/fiscalhot-summary-draft-nightly-20261028

digest() { sha256sum "$1" | cut -c1-64; }
fail() { printf "%s\n" "$1" >&2; exit 1; }

check_cron_entry() {
  name=$1
  entry=$2
  hash=$(digest "$entry")
  line=$(crontab -l | grep -F "tools/$name" | sed -n "1p")
  [ -n "$line" ] && printf "%s\n" "$line" | grep -Fq "$hash" \
    || fail "CRON_ENTRY_MISMATCH=$name"
}

check_release() {
  check_cron_entry latest-entrypoint.sh "$COLLECTOR/tools/latest-entrypoint.sh"
  check_cron_entry daily-collect-entrypoint.sh "$DAILY/tools/daily-collect-entrypoint.sh"
  (
    cd "$COLLECTOR"
    export LATEST_COLLECTOR_MANIFEST_SHA256=$(digest tools/candidate-manifest.json)
    grep -Fxq "export LATEST_COLLECTOR_MANIFEST_SHA256='$LATEST_COLLECTOR_MANIFEST_SHA256'" tools/latest-entrypoint.sh \
      || fail COLLECTOR_EXPORT_MISMATCH
    launcher_sha=$(digest tools/nas-latest-collector-launcher.sh)
    grep -Fq "'$launcher_sha'" tools/latest-entrypoint.sh || fail COLLECTOR_LAUNCHER_MISMATCH
    sh tools/nas-latest-collector-launcher.sh --plan-only > "$PROJECT/tools/collector-preflight.log"
    grep -q PLAN_ONLY_NO_DATABASE_NO_HTTP_NO_WRITES "$PROJECT/tools/collector-preflight.log" \
      || fail COLLECTOR_PLAN_FAILED
  )
  sh "$DAILY/tools/daily-collect-entrypoint.sh" --plan-only > "$PROJECT/tools/daily-collect-preflight.log"
  grep -q DAILY_COLLECT_PLAN=OK "$PROJECT/tools/daily-collect-preflight.log" || fail DAILY_COLLECT_PLAN_FAILED
  checks=$(sh "$PROJECT/tools/verify-nightly-pin.sh")
  [ "$(printf '%s\n' "$checks" | grep -c ' OK$')" -eq 10 ] || fail NIGHTLY_PIN_CHECK_FAILED
  manifest_sha=$(digest "$SUMMARY/tools/summary-draft-manifest.json")
  grep -Fxq "export SUMMARY_DRAFT_MANIFEST_SHA256='$manifest_sha'" "$SUMMARY/tools/summary-draft-entrypoint.sh" \
    || fail SUMMARY_MANIFEST_EXPORT_MISMATCH
  docker exec -w /app "$API" test -r scripts/fiscal/nas-hot-aggregate.mjs || fail HOT_SCRIPT_MISSING
  printf 'RELEASE_PREFLIGHT=OK image=%s\n' "$(docker inspect -f '{{.Image}}' "$API")"
}

reconcile_release() {
  pipeline=$DAILY/tools/pipeline.mjs
  pin=$DAILY/tools/pipeline.sha256
  [ -f "$pipeline" ] && [ ! -L "$pipeline" ] && [ -f "$pin" ] && [ ! -L "$pin" ] \
    || fail DAILY_PIPELINE_FILE_INVALID
  [ "$(digest "$pipeline")" = "$(cat "$pin")" ] || fail DAILY_PIPELINE_HASH_MISMATCH
  chmod 600 "$pipeline" "$pin"
  sh "$COLLECTOR/tools/align-pin.sh"
  python3 "$PROJECT/tools/align-nightly-pin.py"
  check_release
}

refresh_hot() {
  exec 9>"$PROJECT/tools/hot-refresh.lock"
  if ! flock -n 9; then
    printf 'HOT_REFRESH_SKIPPED=LOCK_HELD\n'
    return 0
  fi
  printf 'HOT_REFRESH_START %s\n' "$(date '+%Y-%m-%dT%H:%M:%S%z')"
  if ! timeout 120 docker exec -w /app "$API" node scripts/fiscal/nas-hot-aggregate.mjs --days=30 --top=10; then
    fail HOT_REFRESH_FAILED
  fi
  printf 'HOT_REFRESH_COMPLETE %s\n' "$(date '+%Y-%m-%dT%H:%M:%S%z')"
}

compose_daily_fallback() {
  printf 'DAILY_FALLBACK_START %s\n' "$(date '+%Y-%m-%dT%H:%M:%S%z')"
  if ! timeout 120 docker exec -w /app "$API" node scripts/fiscal/nas-daily-agent-compose.mjs --fallback; then
    fail DAILY_FALLBACK_FAILED
  fi
  printf 'DAILY_FALLBACK_COMPLETE %s\n' "$(date '+%Y-%m-%dT%H:%M:%S%z')"
}

install_schedule() {
  cron_begin="# BEGIN MYHOT NAS $1"
  cron_end="# END MYHOT NAS $1"
  schedule=$2
  command=$3
  log=$4
  next=$(mktemp "$PROJECT/tools/.myhot-cron.XXXXXX")
  trap 'rm -f "$next"' EXIT
  current=$(crontab -l) || fail CRONTAB_UNREADABLE
  printf '%s\n' "$current" | awk -v start="$cron_begin" -v end="$cron_end" '
    $0 == start { block = 1; next }
    $0 == end { block = 0; next }
    !block { print }' > "$next"
  {
    printf '%s\n' "$cron_begin" CRON_TZ=Asia/Shanghai TZ=Asia/Shanghai
    printf '%s /bin/sh "%s/tools/site-operations.sh" %s >> "%s/tools/%s" 2>&1\n' "$schedule" "$PROJECT" "$command" "$PROJECT" "$log"
    printf '%s\n' "$cron_end"
  } >> "$next"
  crontab "$next"
  printf 'SCHEDULE_INSTALLED=%s %s\n' "$1" "$schedule"
}

case "${1:-}" in
  --check) check_release ;;
  --reconcile) reconcile_release ;;
  --refresh-hot) refresh_hot ;;
  --install-hot-schedule)
    docker exec -w /app "$API" test -r scripts/fiscal/nas-hot-aggregate.mjs || fail HOT_SCRIPT_MISSING
    install_schedule "HOT REFRESH" "30 10,18 * * *" --refresh-hot hot-refresh.log ;;
  --compose-daily-fallback) compose_daily_fallback ;;
  --install-daily-fallback)
    docker exec -w /app "$API" node --check scripts/fiscal/nas-daily-agent-compose.mjs || fail DAILY_FALLBACK_SCRIPT_INVALID
    install_schedule "DAILY FALLBACK" "15 10 * * *" --compose-daily-fallback daily-fallback.log ;;
  *) fail "Usage: site-operations.sh --check|--reconcile|--refresh-hot|--install-hot-schedule|--compose-daily-fallback|--install-daily-fallback" ;;
esac
