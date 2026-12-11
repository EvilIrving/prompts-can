#!/usr/bin/env bash
# 把 pstack 上游的改动同步进 dstack。
#
# 上游在 cursor/plugins 的 pstack/ 目录，没有 CHANGELOG，所以同步基准靠 commit 钉住：
#   BASE_SHA  dstack 这次 fork 的起点（本地正文与它逐行对得上）
#   HEAD_SHA  这次要同步到的上游版本
#
# 每个文件走三方合并：base 是 BASE_SHA 里的版本，ours 是 dstack 现在的版本，
# theirs 是 HEAD_SHA 的版本。dstack 这层改造（去 Cursor/Grok 专有写法、
# poteto- 前缀改 onacat-、删按角色配模型）会被保留，上游新增的内容被吸收，
# 两边都改过的文件留下冲突标记，由人裁决。
#
# 用法：
#   tools/sync-upstream.sh                只看报告，不动文件
#   tools/sync-upstream.sh --apply        写入合并结果
#   tools/sync-upstream.sh --check        校验 dstack 现在的树（不碰上游）
#
# 环境变量：
#   UPSTREAM  上游仓库 checkout 路径，默认 /tmp/pstack-probe
#   BASE_SHA / HEAD_SHA  覆盖钉住的版本
#
# 不同步的东西（dstack 有意不要）：
#   skills/make-bot-ui     Grok Bot webhook 与 Tailscale 暴露
#   skills/setup-pstack    按角色配模型，写 Cursor 专属规则文件
#   automations/           Slack 与 bot 自动化
#   docs/harness/          各家 harness 的适配文档，dstack 只用 references/harnesses.md
set -euo pipefail

UPSTREAM=${UPSTREAM:-/tmp/pstack-probe}
BASE_SHA=${BASE_SHA:-ce649c0}
HEAD_SHA=${HEAD_SHA:-b7b93c3}

DST=$(cd "$(dirname "$0")/.." && pwd)
REPORT="$DST/tools/sync-report.txt"

SKIP_PATHS=(
	"skills/make-bot-ui"
	"skills/setup-pstack"
	"automations"
	"docs/harness"
)

# 有些目录是 dstack 早期手工从更晚的上游移植过来的，拿旧 base 合会整目录冲突。
# 这些路径直接以上游 HEAD 为底，再叠本地改动。
LATE_PORTED=(
	"skills/statechart"
	"skills/create-formal-verification-skill"
	"skills/maintain-formal-verification-skill"
	"skills/reframe"
	"skills/ketchup-video"
)

# poteto- 前缀在 dstack 里是 onacat-，路径和正文都要换。
rename_path() {
	local p=$1
	p=${p//poteto-mode/onacat-mode}
	p=${p//poteto-help/onacat-help}
	p=${p//poteto-agent/onacat-agent}
	printf '%s' "$p"
}

rename_text() {
	local f=$1
	[ -f "$f" ] || return 0
	sed -i '' \
		-e 's/poteto-mode/onacat-mode/g' \
		-e 's/poteto-help/onacat-help/g' \
		-e 's/poteto-agent/onacat-agent/g' \
		-e 's/poteto-/onacat-/g' \
		"$f"
}

skipped() {
	local rel=$1
	for s in "${SKIP_PATHS[@]}"; do
		case "$rel" in
			"$s" | "$s"/*) return 0 ;;
		esac
	done
	return 1
}

late_ported() {
	local rel=$1
	for s in "${LATE_PORTED[@]}"; do
		case "$rel" in
			"$s" | "$s"/*) return 0 ;;
		esac
	done
	return 1
}

# 校验 dstack 自己的树，不碰上游。
check_tree() {
	local fail=0
	echo "== 校验 dstack =="

	# 1. 每个 skill 都要有 SKILL.md，frontmatter 里要有 name 和 description
	for d in "$DST"/skills/*/; do
		local name
		name=$(basename "$d")
		if [ ! -f "$d/SKILL.md" ]; then
			echo "缺 SKILL.md: skills/$name"
			fail=1
			continue
		fi
		if ! head -4 "$d/SKILL.md" | grep -q '^name:'; then
			echo "frontmatter 缺 name: skills/$name"
			fail=1
		fi
		if ! head -6 "$d/SKILL.md" | grep -q '^description:'; then
			echo "frontmatter 缺 description: skills/$name"
			fail=1
		fi
	done

	# 2. 不该残留的上游专有写法。
	#    ~/.cursor 本身是合法的（dstack 支持 Cursor，setup-dstack 会写那边），
	#    只禁止上游的文件名与调用语法。
	local bad
	bad=$(grep -rlE 'poteto|pstack-models|subagent_type: generalPurpose|generalPurpose' \
		--exclude='bun.lock' "$DST/skills" 2>/dev/null || true)
	if [ -n "$bad" ]; then
		echo "残留上游专有写法："
		printf '  %s\n' $bad
		fail=1
	fi

	# 3. 技能之间用相对路径互相引用，断链会导致触发时读不到东西
	while IFS= read -r md; do
		while IFS= read -r ref; do
			case "$ref" in
				http* | '#'*) continue ;;
			esac
			local target
			target=$(cd "$(dirname "$md")" && printf '%s' "$ref" | sed 's/#.*//')
			if [ -n "$target" ] && [ ! -e "$(dirname "$md")/$target" ]; then
				echo "断链: ${md#"$DST"/} -> $ref"
				fail=1
			fi
		done < <(grep -oE '\]\([^)]+\)' "$md" 2>/dev/null | sed 's/^](//; s/)$//' || true)
	done < <(find "$DST/skills" -name '*.md')

	# 4. 装到 ~/.agents/skills 的符号链接还指着这里
	local link
	for link in "$HOME"/.agents/skills/*; do
		[ -L "$link" ] || continue
		local tgt
		tgt=$(readlink "$link")
		case "$tgt" in
			"$DST"/*)
				if [ ! -e "$link" ]; then
					echo "断链符号链接: $(basename "$link")"
					fail=1
				fi
				;;
		esac
	done

	if [ "$fail" -eq 0 ]; then
		echo "全部通过"
	fi
	return "$fail"
}

if [ "${1:-}" = "--check" ]; then
	check_tree
	exit $?
fi

APPLY=0
[ "${1:-}" = "--apply" ] && APPLY=1

if [ ! -d "$UPSTREAM/.git" ]; then
	echo "找不到上游仓库: $UPSTREAM" >&2
	echo "先跑: git clone --filter=blob:none --sparse https://github.com/cursor/plugins $UPSTREAM" >&2
	exit 2
fi

WORK=$(mktemp -d)
trap 'rm -rf "$WORK"' EXIT
mkdir -p "$WORK/base" "$WORK/head"
git -C "$UPSTREAM" archive "$BASE_SHA" pstack | tar -x -C "$WORK/base"
git -C "$UPSTREAM" archive "$HEAD_SHA" pstack | tar -x -C "$WORK/head"

BASE="$WORK/base/pstack"
HEAD="$WORK/head/pstack"

: >"$REPORT"
say() { printf '%s\n' "$*" >>"$REPORT"; }

added=0
merged=0
conflicts=0
removed=0
conflict_list=()

# 以 HEAD 的文件清单为准遍历，BASE 里有而 HEAD 没有的算上游删除。
while IFS= read -r src; do
	rel=${src#"$HEAD"/}
	skipped "$rel" && continue

	dstrel=$(rename_path "$rel")
	dst="$DST/$dstrel"
	base="$BASE/$rel"

	mkdir -p "$(dirname "$dst")"

	if late_ported "$rel"; then
		# 晚移植的目录：没有可靠的 base，直接对齐上游，本地改动留给人看
		if [ ! -e "$dst" ]; then
			say "ADD    $dstrel"
			[ "$APPLY" -eq 1 ] && cp "$src" "$dst"
			added=$((added + 1))
		elif ! cmp -s "$src" "$dst"; then
			say "DIFF   ${dstrel}（晚移植目录，需人工看）"
			[ "$APPLY" -eq 1 ] && cp "$src" "$dst"
			added=$((added + 1))
		fi
		[ "$APPLY" -eq 1 ] && [ -f "$dst" ] && rename_text "$dst"
		continue
	fi

	if [ ! -e "$base" ]; then
		# 上游新增
		if [ ! -e "$dst" ]; then
			say "ADD    $dstrel"
			[ "$APPLY" -eq 1 ] && cp "$src" "$dst" && rename_text "$dst"
			added=$((added + 1))
		fi
		continue
	fi

	if [ ! -e "$dst" ]; then
		say "GONE   ${dstrel}（base 有、上游删了、本地也没有，忽略）"
		continue
	fi

	if cmp -s "$base" "$dst"; then
		# 本地没动过：上游怎么写就怎么来
		if ! cmp -s "$base" "$src"; then
			[ "$APPLY" -eq 1 ] && cp "$src" "$dst" && rename_text "$dst"
			merged=$((merged + 1))
		fi
		continue
	fi

	# 两边都动过：三方合并
	if cmp -s "$src" "$base"; then
		continue
	fi
	if cmp -s "$src" "$dst"; then
		continue
	fi
	tmp="$WORK/merged"
	cp "$dst" "$tmp"
	if git merge-file -q --diff3 "$tmp" "$base" "$src" >/dev/null 2>&1; then
		say "MERGE  $dstrel"
		[ "$APPLY" -eq 1 ] && cp "$tmp" "$dst" && rename_text "$dst"
		merged=$((merged + 1))
	else
		say "CONFLICT $dstrel"
		conflict_list+=("$dstrel")
		[ "$APPLY" -eq 1 ] && cp "$tmp" "$dst"
		conflicts=$((conflicts + 1))
	fi
done < <(find "$HEAD" -type f | sort)

# 上游删掉、本地还在的文件
while IFS= read -r b; do
	rel=${b#"$BASE"/}
	skipped "$rel" && continue
	late_ported "$rel" && continue
	if [ ! -e "$HEAD/$rel" ] && [ -e "$DST/$(rename_path "$rel")" ]; then
		say "DELETED-UPSTREAM ${rel}（上游删了，本地还在）"
		removed=$((removed + 1))
	fi
done < <(find "$BASE" -type f | sort)

{
	echo
	echo "== 汇总 =="
	printf '新增/覆盖 %s  三方合并 %s  冲突 %s  上游已删 %s\n' "$added" "$merged" "$conflicts" "$removed"
	if [ ${#conflict_list[@]} -gt 0 ]; then
		echo "冲突清单："
		printf '  %s\n' "${conflict_list[@]}"
	fi
} >>"$REPORT"

if [ "$APPLY" -eq 1 ]; then
	echo "已写入。报告: $REPORT"
else
	echo "只出报告，没动文件。加 --apply 写入。报告: $REPORT"
fi
tail -6 "$REPORT"
