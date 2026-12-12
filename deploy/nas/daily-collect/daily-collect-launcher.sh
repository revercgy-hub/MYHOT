#!/bin/sh
# 财政热点站 · 每日采集链（NAS 侧，机械步骤全部在容器内完成）
#
# 谁触发：NAS crontab 每天 06:30。
# 做什么：影子源 → 画像 35 局 61 栏目采集 → 画像入库 → 镜像主站。
#         补抓正文仍由 08:30 的 body-refill 任务负责；判定/日报/热点/标注/晨检/日结留给 agent。
# 怎么跑：每步一次 `docker run --rm`，镜像取 api 容器正在用的那个 —— 不另立镜像 pin，
#         因为「跑的和站点同一镜像」本身就是最强的绑定，改镜像时不用再对齐哈希。
#
# 用法：
#   sh daily-collect-launcher.sh              # 正常执行
#   sh daily-collect-launcher.sh --plan-only  # 只做预检并打印将要执行的命令
#   sh daily-collect-launcher.sh --step=shadow-feeds   # 只跑某一步（排障用）
set -eu
umask 077

readonly WORKSPACE=/vol2/1000/docker/fiscalhot-daily-collect-20261202
readonly API_CONTAINER=fiscalhot-staging-api-1
readonly DB_CONTAINER=fiscalhot-staging-db-1
readonly DATA_DIR=$WORKSPACE/data
readonly STATE_DIR=$WORKSPACE/state
readonly LOGS_DIR=$WORKSPACE/logs
readonly RESULTS_DIR=$WORKSPACE/results
readonly LOCK_FILE=$STATE_DIR/daily-collect.lock
readonly LAST_RUN=$STATE_DIR/last-run.json
readonly PIPELINE_SRC=$WORKSPACE/tools/pipeline.mjs
readonly PIPELINE_PIN=$WORKSPACE/tools/pipeline.sha256
readonly PIPELINE_DST=/app/scripts/fiscal/fiscal-profile/pipeline.mjs
readonly STEP_TIMEOUT=${DAILY_COLLECT_STEP_TIMEOUT:-1800}
readonly CHAIN_TIMEOUT=${DAILY_COLLECT_CHAIN_TIMEOUT:-3600}

fail() { printf 'DAILY_COLLECT_FAILED=%s\n' "$1" >&2; exit 1; }
need() { command -v "$1" >/dev/null 2>&1 || fail "MISSING_$1"; }
mode() { stat -c '%a' "$1" 2>/dev/null || stat -f '%Lp' "$1"; }
emit() { printf '%s\n' "$1"; }

step_args() {
  case "$1" in
    shadow-feeds) printf '%s' 'scripts/fiscal/nas-gov-feed-auto-import.mjs --limit=20' ;;
    profile-collect) printf '%s' 'scripts/fiscal/fiscal-profile/collect.mjs --all --lookback=7 --concurrency=3' ;;
    profile-import) printf '%s' 'scripts/fiscal/fiscal-profile/pipeline.mjs import --push' ;;
    fiscal-mirror) printf '%s' 'scripts/fiscal/nas-fiscal-mirror.mjs --push' ;;
    *) return 1 ;;
  esac
}

# ---------- 预检 ----------
[ "$#" -le 1 ] || fail INVALID_ARGUMENTS
case "${1:-}" in
  ""|--plan-only|--step=shadow-feeds|--step=profile-collect|--step=profile-import|--step=fiscal-mirror) ;;
  *) fail INVALID_STEP ;;
esac
[ "$(id -u)" -ne 0 ] || fail ROOT_USER_NOT_ALLOWED
[ -d "$WORKSPACE" ] && [ "$(mode "$WORKSPACE")" = 700 ] || fail PRIVATE_WORKSPACE_INVALID
[ -d "$WORKSPACE/tools" ] && [ "$(mode "$WORKSPACE/tools")" = 700 ] || fail PRIVATE_TOOLS_INVALID
[ -d "$DATA_DIR" ] && [ "$(mode "$DATA_DIR")" = 700 ] || fail PRIVATE_DATA_INVALID
[ -d "$STATE_DIR" ] && [ "$(mode "$STATE_DIR")" = 700 ] || fail PRIVATE_STATE_INVALID
[ -d "$LOGS_DIR" ] && [ "$(mode "$LOGS_DIR")" = 700 ] || fail PRIVATE_LOGS_INVALID
[ -d "$RESULTS_DIR" ] && [ "$(mode "$RESULTS_DIR")" = 700 ] || fail PRIVATE_RESULTS_INVALID
[ -f "$PIPELINE_SRC" ] && [ -f "$PIPELINE_PIN" ] || fail PIPELINE_PATCH_MISSING
[ "$(mode "$PIPELINE_SRC")" = 600 ] && [ "$(mode "$PIPELINE_PIN")" = 600 ] || fail PRIVATE_PIPELINE_MODE

need sha256sum
need docker
need flock
need date
need cut
need timeout
need printf

[ "$(date +%z)" = +0800 ] || fail HOST_OFFSET_NOT_SHANGHAI
[ "$(TZ=Asia/Shanghai date +%z)" = +0800 ] || fail SHANGHAI_TZDATA_UNAVAILABLE

pipeline_sha=$(sha256sum "$PIPELINE_SRC" | cut -d ' ' -f 1) || fail PIPELINE_HASH_READ
[ "$pipeline_sha" = "$(cat "$PIPELINE_PIN")" ] || fail PIPELINE_HASH_MISMATCH
grep -q 'MYHOT_PSQL_URL' "$PIPELINE_SRC" || fail PIPELINE_PATCH_STALE
for script in collect.mjs nas-fiscal-mirror.mjs; do
  src="$WORKSPACE/tools/$script"
  [ -f "$src" ] && [ "$(mode "$src")" = 600 ] || fail WRITER_FILE_INVALID
  [ "$(sha256sum "$src" | cut -c1-64)" = "$(cat "$src.sha256")" ] || fail WRITER_HASH_MISMATCH
done

# ---------- 运行时绑定：镜像 / 网络 / 数据库 URL 全部取自运行中的 api 容器 ----------
docker inspect "$API_CONTAINER" >/dev/null 2>&1 || fail API_CONTAINER_MISSING
[ "$(docker inspect -f '{{.State.Running}}' "$API_CONTAINER")" = true ] || fail API_CONTAINER_NOT_RUNNING
[ "$(docker inspect -f '{{.State.Running}}' "$DB_CONTAINER")" = true ] || fail DB_CONTAINER_NOT_RUNNING

IMAGE=$(docker inspect -f '{{.Image}}' "$API_CONTAINER") || fail IMAGE_INSPECT_FAILED
case "$IMAGE" in sha256:*) : ;; *) fail IMAGE_ID_INVALID ;; esac
NET=$(docker inspect -f '{{range $k,$v := .NetworkSettings.Networks}}{{$k}} {{end}}' "$API_CONTAINER" | awk '{print $1}')
[ -n "$NET" ] || fail NETWORK_UNRESOLVED
DBURL=$(docker exec "$API_CONTAINER" printenv DATABASE_URL) || fail DATABASE_URL_UNREADABLE
case "$DBURL" in postgres://*|postgresql://*) : ;; *) fail DATABASE_URL_INVALID ;; esac

node_version=$(docker run --rm --entrypoint node "$IMAGE" --version 2>/dev/null) || fail NODE_VERSION_UNREADABLE
case "$node_version" in v24.*|v25.*) : ;; *) fail NODE_VERSION_UNSUPPORTED ;; esac
docker run --rm --entrypoint sh "$IMAGE" -c 'command -v psql >/dev/null' >/dev/null 2>&1 || fail PSQL_MISSING_IN_IMAGE

docker exec "$DB_CONTAINER" sh -lc 'pg_isready -U "$POSTGRES_USER" -d "$POSTGRES_DB"' >/dev/null 2>&1 \
  || fail DB_NOT_READY

readonly RUN_ID=$(TZ=Asia/Shanghai date +%Y%m%d-%H%M%S)
readonly RUN_DIR=$RESULTS_DIR/$RUN_ID

# ---------- 计划模式 ----------
if [ "${1:-}" = "--plan-only" ]; then
  printf 'image      = %s (%s)\n' "$IMAGE" "$(docker inspect -f '{{.Config.Image}}' "$API_CONTAINER")"
  printf 'network    = %s\n' "$NET"
  printf 'node       = %s\n' "$node_version"
  printf 'database   = resolved from api container env (%s chars)\n' "${#DBURL}"
  printf 'data dir   = %s\n' "$DATA_DIR"
  printf 'run id     = %s\n' "$RUN_ID"
  for s in shadow-feeds profile-collect profile-import fiscal-mirror; do
    printf 'step %-16s = node %s\n' "$s" "$(step_args "$s")"
  done
  emit DAILY_COLLECT_PLAN=OK
  exit 0
fi

# ---------- 抢锁 ----------
exec 9>"$LOCK_FILE" || fail LOCK_OPEN_FAILED
flock -n 9 || fail LOCK_HELD

mkdir -p "$RUN_DIR" || fail RUN_DIR_CREATE_FAILED

STEPS='shadow-feeds profile-collect profile-import fiscal-mirror'
CHAIN_START=$(date +%s)
FAILED=''
DONE=''

run_step() {
  step=$1
  # shellcheck disable=SC2086
  set -- $(step_args "$step")
  container="fiscalhot-daily-collect-$step"
  log=$RUN_DIR/$step.log
  started_cst=$(TZ=Asia/Shanghai date '+%Y-%m-%dT%H:%M:%S%z')
  t0=$(date +%s)
  rc=0
  timeout "$STEP_TIMEOUT" docker run --rm --name "$container" --network "$NET" --user 0 \
    -e DATABASE_URL="$DBURL" -e MYHOT_PSQL_URL="$DBURL" -e HOME=/tmp -e TZ=Asia/Shanghai \
    -v "$DATA_DIR":/app/.data \
    -v "$PIPELINE_SRC":"$PIPELINE_DST":ro \
    -v "$WORKSPACE/tools/collect.mjs":/app/scripts/fiscal/fiscal-profile/collect.mjs:ro \
    -v "$WORKSPACE/tools/nas-fiscal-mirror.mjs":/app/scripts/fiscal/nas-fiscal-mirror.mjs:ro \
    -w /app --entrypoint node "$IMAGE" "$@" >"$log" 2>&1 || rc=$?
  dur=$(( $(date +%s) - t0 ))
  if [ "$rc" -eq 124 ]; then
    docker rm -f "$container" >/dev/null 2>&1 || true
    printf 'DAILY_COLLECT_STEP_TIMEOUT=%s\n' "$step" >>"$log"
  fi
  if [ "$rc" -ne 0 ]; then
    FAILED="$FAILED $step"
    emit "STEP $step FAILED rc=$rc ${dur}s"
    [ -s "$log" ] && tail -n 12 "$log" | sed 's/^/    | /'
  else
    DONE="$DONE $step"
    emit "STEP $step OK ${dur}s"
    [ -s "$log" ] && tail -n 3 "$log" | sed 's/^/    | /'
  fi
  printf '%s\t%s\t%s\t%s\t%s\n' "$step" "$rc" "$dur" "$started_cst" "$(basename "$log")" >> "$RUN_DIR/steps.tsv"
}

for step in $STEPS; do
  if [ -n "${1:-}" ] && [ "${1#--step=}" != "$step" ]; then continue; fi
  run_step "$step"
done

CHAIN_SECONDS=$(( $(date +%s) - CHAIN_START ))

# 让宿主上的数据文件归 cron 用户所有，便于人工排查与清理
docker run --rm --entrypoint sh --user 0 -v "$DATA_DIR":/app/.data "$IMAGE" \
  -c "chown -R $(id -u):$(id -g) /app/.data" >/dev/null 2>&1 || true

status=COMPLETE
[ -z "$FAILED" ] || status=PARTIAL
finished_cst=$(TZ=Asia/Shanghai date '+%Y-%m-%dT%H:%M:%S%z')
{
  printf '{\n'
  printf '  "runId": "%s",\n' "$RUN_ID"
  printf '  "status": "%s",\n' "$status"
  printf '  "finishedAt": "%s",\n' "$finished_cst"
  printf '  "chainSeconds": %s,\n' "$CHAIN_SECONDS"
  printf '  "image": "%s",\n' "$IMAGE"
  printf '  "node": "%s",\n' "$node_version"
  printf '  "steps": {\n'
  first=1
  while IFS='	' read -r name rc dur started logf; do
    [ "$first" -eq 1 ] || printf ',\n'
    first=0
    printf '    "%s": { "rc": %s, "seconds": %s, "startedAt": "%s", "log": "%s" }' "$name" "$rc" "$dur" "$started" "$logf"
  done < "$RUN_DIR/steps.tsv"
  printf '\n  }\n}\n'
} > "$RUN_DIR/summary.json"
cp "$RUN_DIR/summary.json" "$LAST_RUN"

if [ -n "$FAILED" ]; then
  printf 'DAILY_COLLECT_PARTIAL=failed:%s\n' "$(echo "$FAILED" | tr -d ' ')"
  exit 1
fi

printf 'DAILY_COLLECT_COMPLETE runId=%s seconds=%s\n' "$RUN_ID" "$CHAIN_SECONDS"
