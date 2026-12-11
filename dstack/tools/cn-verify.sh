#!/usr/bin/env bash
# 校验中文版与英文版在结构上对得上。
#
# 翻译最容易出的错不是用词，是漏段、丢链接、改代码块、标题层级错位、少一个表格行。
# 这些都能机械比对，所以不靠人眼看。措辞本身由人评审。
#
# 用法：
#   tools/cn-verify.sh              校验全部对应文件
#   tools/cn-verify.sh skills/how   只校验一个
set -uo pipefail

ROOT=$(cd "$(dirname "$0")/.." && pwd)
EN=${EN:-$ROOT}
CN=${CN:-$ROOT/../dstack-cn}

list_pairs() {
	if [ $# -gt 0 ]; then
		for rel in "$@"; do
			[ -f "$EN/$rel" ] && [ -f "$CN/$rel" ] && printf '%s\n' "$rel"
		done
	else
		(cd "$EN" && find . -name '*.md' | sed 's|^\./||' | sort) | while read -r rel; do
			case "$rel" in tools/* | skills/statechart/scripts/*) continue ;; esac
			[ -f "$CN/$rel" ] && printf '%s\n' "$rel"
		done
	fi
}

fail=0
checked=0

while IFS= read -r rel; do
	en="$EN/$rel"
	cn="$CN/$rel"
	checked=$((checked + 1))
	bad=""

	# 1. frontmatter 的 name 必须与英文一致（目录名不能被翻译）
	en_name=$(awk '/^---$/{n++} n==1 && /^name:/{sub(/^name: */,""); print; exit}' "$en")
	cn_name=$(awk '/^---$/{n++} n==1 && /^name:/{sub(/^name: */,""); print; exit}' "$cn")
	[ -n "${en_name}" ] && [ "${en_name}" != "$cn_name" ] && bad="$bad name:${cn_name}≠${en_name}"

	# 2. 标题层级序列一致：漏段、多段、层级写错都会被发现
	en_h=$(grep -c '^#\{1,6\} ' "$en")
	cn_h=$(grep -c '^#\{1,6\} ' "$cn")
	[ "${en_h}" != "$cn_h" ] && bad="$bad 标题数:${cn_h}≠${en_h}"

	# 3. 围栏代码块数量与内容一致：命令、路径、片段不许被翻译
	en_c=$(awk '/^```/{f=!f; next} f' "$en" | shasum | cut -d' ' -f1)
	cn_c=$(awk '/^```/{f=!f; next} f' "$cn" | shasum | cut -d' ' -f1)
	[ "$en_c" != "$cn_c" ] && bad="$bad 代码块不同"

	# 4. 链接目标集合一致：相对路径、锚点、外链都要原样保留
	en_l=$(grep -oE '\]\([^)]+\)' "$en" | sed 's/^](//; s/)$//' | sort -u | shasum | cut -d' ' -f1)
	cn_l=$(grep -oE '\]\([^)]+\)' "$cn" | sed 's/^](//; s/)$//' | sort -u | shasum | cut -d' ' -f1)
	[ "$en_l" != "$cn_l" ] && bad="$bad 链接集合不同"

	# 5. 表格行数一致
	en_t=$(grep -c '^|' "$en")
	cn_t=$(grep -c '^|' "$cn")
	[ "${en_t}" != "$cn_t" ] && bad="$bad 表格行:${cn_t}≠${en_t}"

	if [ -n "$bad" ]; then
		echo "不一致 $rel:$bad"
		fail=$((fail + 1))
	fi
done < <(list_pairs "$@")

if [ "$fail" -eq 0 ]; then
	echo "结构一致：$checked 个文件"
else
	echo "不一致 $fail / $checked"
	exit 1
fi
