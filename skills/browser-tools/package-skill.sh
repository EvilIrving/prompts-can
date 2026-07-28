#!/bin/bash
set -euo pipefail

base_dir="$(cd "$(dirname "$0")" && pwd)"
output="${1:-$base_dir/browser-tools-skill.zip}"
staging="$(mktemp -d)"
trap 'rm -rf "$staging"' EXIT

mkdir -p "$staging/browser-tools/evals" "$staging/browser-tools/lib" "$staging/browser-tools/test"
cp \
	"$base_dir/SKILL.md" \
	"$base_dir/package.json" \
	"$base_dir/package-lock.json" \
	"$base_dir/package-skill.sh" \
	"$base_dir/browser-start.js" \
	"$base_dir/browser-research.js" \
	"$base_dir/browser-content.js" \
	"$base_dir/browser-nav.js" \
	"$base_dir/browser-list.js" \
	"$base_dir/browser-tabs.js" \
	"$base_dir/browser-page.js" \
	"$base_dir/browser-action.js" \
	"$base_dir/browser-eval.js" \
	"$base_dir/browser-pick.js" \
	"$base_dir/browser-screenshot.js" \
	"$base_dir/browser-cookies.js" \
	"$staging/browser-tools/"
cp "$base_dir/lib/"*.js "$staging/browser-tools/lib/"
cp "$base_dir/evals/evals.json" "$staging/browser-tools/evals/"
cp "$base_dir/test/"*.test.js "$staging/browser-tools/test/"

mkdir -p "$(dirname "$output")"
rm -f "$output"
(cd "$staging" && zip -qr "$output" browser-tools)
echo "$output"
