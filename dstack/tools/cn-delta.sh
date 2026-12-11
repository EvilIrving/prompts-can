#!/usr/bin/env bash
# 列出中文版相对英文版差在哪些文件上，并维护「每个中文文件译自哪一版英文」的基线。
#
# 英文侧 dstack 是权威来源，dstack-cn 是它的中文版，结构一一对应。
# 英文改完之后跑这个得到补译 / 重译 / 删除清单，逐批做完再跑 --stamp 记录基线。
#
# 用法：
#   tools/cn-delta.sh            出清单（写到 tools/cn-report.txt）
#   tools/cn-delta.sh --stamp    把当前英文版记为已同步基线
#   tools/cn-delta.sh --check    有未同步文件时返回非零
#
# 判定口径：
#   补译  英文有、中文没有
#   重译  两边都有，但英文内容与基线记录的不一样（即英文改过而中文没跟上）
#   删除  中文有、英文没有了
#   跳过  代码与资源文件，以及 statechart 的脚本内部文档
set -euo pipefail

ROOT=$(cd "$(dirname "$0")/.." && pwd)
EN=${EN:-$ROOT}
CN=${CN:-$ROOT/../dstack-cn}
REPORT="$ROOT/tools/cn-report.txt"
BASELINE="$CN/tools/cn-baseline.tsv"

MODE=report
case "${1:-}" in
	--stamp) MODE=stamp ;;
	--check) MODE=check ;;
esac

skip_file() {
	case "$1" in
		tools/* | *.lock | *.json | *.sh | *.ts | *.mjs | *.jpg | *.png) return 0 ;;
		skills/statechart/scripts/*) return 0 ;;
	esac
	return 1
}

en_hash() {
	git -C "$ROOT/.." hash-object "dstack/$1" 2>/dev/null || shasum "$EN/$1" | cut -d' ' -f1
}

baseline_hash() {
	[ -f "$BASELINE" ] || return 1
	awk -F'\t' -v p="$1" '$1 == p { print $2; found = 1 } END { exit !found }' "$BASELINE"
}

missing=0
stale=0
orphan=0
unstamped=0
rows=()
stamp_rows=()

while IFS= read -r f; do
	rel=${f#"$EN"/}
	skip_file "$rel" && continue
	if [ ! -e "$CN/$rel" ]; then
		rows+=("补译	$rel")
		missing=$((missing + 1))
		continue
	fi
	now=$(en_hash "$rel")
	if base=$(baseline_hash "$rel"); then
		if [ "$base" != "$now" ]; then
			rows+=("重译	$rel")
			stale=$((stale + 1))
		fi
	else
		rows+=("未标定	$rel")
		unstamped=$((unstamped + 1))
	fi
	stamp_rows+=("$rel	$now")
done < <(find "$EN" -name '*.md' | sort)

while IFS= read -r f; do
	rel=${f#"$CN"/}
	skip_file "$rel" && continue
	if [ ! -e "$EN/$rel" ]; then
		rows+=("删除	$rel")
		orphan=$((orphan + 1))
	fi
done < <(find "$CN" -name '*.md' | sort)

if [ "$MODE" = "stamp" ]; then
	mkdir -p "$(dirname "$BASELINE")"
	printf '%s\n' "${stamp_rows[@]}" | sort >"$BASELINE"
	echo "已记录基线：$(wc -l <"$BASELINE" | tr -d ' ') 个文件"
	exit 0
fi

if [ "$MODE" = "report" ]; then
	{
		printf '补译 %s  重译 %s  删除 %s  未标定 %s\n\n' "$missing" "$stale" "$orphan" "$unstamped"
		printf '%s\n' "${rows[@]}"
	} >"$REPORT"
	echo "补译 $missing  重译 $stale  删除 $orphan  未标定 $unstamped"
	echo "清单: $REPORT"
else
	if [ "$missing" -eq 0 ] && [ "$stale" -eq 0 ] && [ "$orphan" -eq 0 ] && [ "$unstamped" -eq 0 ]; then
		echo "中文版与英文版一致"
	else
		echo "中文版未同步：补译 $missing  重译 $stale  删除 $orphan  未标定 $unstamped" >&2
		exit 1
	fi
fi
