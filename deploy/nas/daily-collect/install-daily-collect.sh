#!/bin/sh
# 每日采集链 · 安装 / 重新对齐（在 NAS 上执行，幂等，可反复跑）
#
# 做的事：
#   1. 校正目录与文件权限（700/600）
#   2. 用 launcher 的实际 sha256 生成 entrypoint（entrypoint 只做哈希断言 + 转交）
#   3. 用 entrypoint 的实际 sha256 重写 crontab 里那一条（标记块整体替换）
#   4. 跑 --plan-only 预检，确认镜像/网络/数据库/psql 全部就位
#
# 什么时候要重跑：改了 launcher、改了 crontab 时间、或者换了 api 镜像后想复核绑定关系。
#   sh tools/install-daily-collect.sh            # 安装 + 校验
#   sh tools/install-daily-collect.sh --no-cron  # 只装文件、不动 crontab
#   sh tools/install-daily-collect.sh --at=6:20  # 换个时间点（24 小时制 HH:MM）
set -eu
umask 077

readonly WORKSPACE=/vol2/1000/docker/fiscalhot-daily-collect-20261202
readonly TOOLS=$WORKSPACE/tools
readonly LAUNCHER=$TOOLS/daily-collect-launcher.sh
readonly ENTRYPOINT=$TOOLS/daily-collect-entrypoint.sh
readonly PIPELINE=$TOOLS/pipeline.mjs
readonly PIPELINE_PIN=$TOOLS/pipeline.sha256
readonly LOGS=$WORKSPACE/logs
readonly CRON_BEGIN='# BEGIN CODEX FISCAL DAILY COLLECT v1'
readonly CRON_END='# END CODEX FISCAL DAILY COLLECT v1'

AT=6:30
WRITE_CRON=1
for arg in "$@"; do
  case "$arg" in
    --no-cron) WRITE_CRON=0 ;;
    --at=*) AT=${arg#--at=} ;;
    *) printf 'unknown arg: %s\n' "$arg" >&2; exit 2 ;;
  esac
done

hour=${AT%%:*}
minute=${AT##*:}
case "$hour$minute" in ''|*[!0-9]*) printf 'bad --at: %s\n' "$AT" >&2; exit 2 ;; esac
[ "$hour" -le 23 ] && [ "$minute" -le 59 ] || { printf 'bad --at: %s\n' "$AT" >&2; exit 2; }

[ -d "$WORKSPACE" ] || { mkdir -p "$WORKSPACE"; }
for d in "$TOOLS" "$WORKSPACE/data" "$WORKSPACE/state" "$LOGS" "$WORKSPACE/results"; do
  [ -d "$d" ] || mkdir -p "$d"
  chmod 700 "$d"
done
[ -d "$WORKSPACE/data/fiscal-qa/fiscal-profile" ] || {
  printf 'missing data seed: %s\n' "$WORKSPACE/data/fiscal-qa/fiscal-profile" >&2
  exit 1
}

[ -f "$LAUNCHER" ] || { printf 'missing launcher: %s\n' "$LAUNCHER" >&2; exit 1; }
[ -f "$PIPELINE" ] || { printf 'missing pipeline patch: %s\n' "$PIPELINE" >&2; exit 1; }
for script in collect.mjs nas-fiscal-mirror.mjs; do
  src="$TOOLS/$script"
  [ -f "$src" ] || { printf 'missing script: %s\n' "$src" >&2; exit 1; }
  chmod 600 "$src"
  sha256sum "$src" | cut -c1-64 > "$src.sha256"
  chmod 600 "$src.sha256"
done

chmod 700 "$LAUNCHER"
chmod 600 "$PIPELINE"
sha256sum "$PIPELINE" | cut -d ' ' -f 1 > "$PIPELINE_PIN"
chmod 600 "$PIPELINE_PIN"
touch "$LOGS/cron.log"
chmod 600 "$LOGS/cron.log"

# ---- entrypoint ----
launcher_sha=$(sha256sum "$LAUNCHER" | cut -d ' ' -f 1)
tmp=$(mktemp "$TOOLS/.entrypoint.XXXXXX")
cat > "$tmp" <<EOF
#!/bin/sh
# 生成物，勿手工编辑；改 launcher 后跑 tools/install-daily-collect.sh 重新生成。
set -eu
cd '$WORKSPACE'
[ "\$(sha256sum tools/daily-collect-launcher.sh | cut -c1-64)" = '$launcher_sha' ] \\
  || { printf 'DAILY_COLLECT_FAILED=LAUNCHER_HASH_MISMATCH\n' >&2; exit 1; }
exec /bin/sh tools/daily-collect-launcher.sh "\$@"
EOF
mv "$tmp" "$ENTRYPOINT"
chmod 700 "$ENTRYPOINT"
entry_sha=$(sha256sum "$ENTRYPOINT" | cut -d ' ' -f 1)

# ---- crontab ----
if [ "$WRITE_CRON" -eq 1 ]; then
  current=$(mktemp "$TOOLS/.crontab-current.XXXXXX")
  next=$(mktemp "$TOOLS/.crontab-next.XXXXXX")
  crontab -l > "$current" || { printf 'cannot read existing crontab\n' >&2; exit 1; }
  # 只摘掉本任务的标记块，其余条目逐行原样保留
  awk -v b="$CRON_BEGIN" -v e="$CRON_END" '
    $0 == b { skip = 1; next }
    $0 == e { skip = 0; next }
    skip != 1 { print }' "$current" > "$next"
  {
    printf '\n%s\n' "$CRON_BEGIN"
    printf 'CRON_TZ=Asia/Shanghai\n'
    printf 'TZ=Asia/Shanghai\n'
    printf '%s %s * * * /bin/sh -c '"'"'cd "%s" && test "$(sha256sum tools/daily-collect-entrypoint.sh | cut -c1-64)" = "%s" && exec /bin/sh tools/daily-collect-entrypoint.sh'"'"' >> "%s/cron.log" 2>&1\n' \
      "$minute" "$hour" "$WORKSPACE" "$entry_sha" "$LOGS"
    printf '%s\n' "$CRON_END"
  } >> "$next"
  crontab "$next"
  rm -f "$current" "$next"
  printf 'crontab installed: %s:%s entrypoint_sha=%s\n' "$hour" "$minute" "$entry_sha"
else
  printf 'crontab untouched (entrypoint_sha=%s)\n' "$entry_sha"
fi

printf 'launcher_sha=%s\n' "$launcher_sha"
printf 'pipeline_sha=%s\n' "$(cat "$PIPELINE_PIN")"

# ---- 预检 ----
DAILY_COLLECT_STEP_TIMEOUT=${DAILY_COLLECT_STEP_TIMEOUT:-1800} sh "$ENTRYPOINT" --plan-only
