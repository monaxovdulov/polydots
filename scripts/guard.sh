#!/usr/bin/env bash
set -euo pipefail

ALLOW_RED_ZONE=0
BASE_REF=""

while [[ $# -gt 0 ]]; do
  case "$1" in
    --allow-red-zone)
      ALLOW_RED_ZONE=1
      shift
      ;;
    --base)
      if [[ $# -lt 2 ]]; then
        echo "ERROR: --base requires a git ref argument" >&2
        exit 1
      fi
      BASE_REF="$2"
      shift 2
      ;;
    *)
      echo "ERROR: Unknown argument: $1" >&2
      exit 1
      ;;
  esac
done

ROOT_DIR="$(git rev-parse --show-toplevel 2>/dev/null || pwd)"
cd "$ROOT_DIR"

collect_changed_files() {
  if ! git rev-parse --verify HEAD >/dev/null 2>&1; then
    git ls-files --cached --others --exclude-standard
    return
  fi

  local diff_base="$BASE_REF"
  if [[ -z "$diff_base" ]]; then
    if git rev-parse --verify '@{upstream}' >/dev/null 2>&1; then
      diff_base='@{upstream}'
    elif git rev-parse --verify origin/main >/dev/null 2>&1; then
      diff_base='origin/main'
    else
      diff_base='HEAD'
    fi
  fi

  {
    if [[ "$diff_base" != "HEAD" ]]; then
      local merge_base
      merge_base="$(git merge-base "$diff_base" HEAD 2>/dev/null || echo "$diff_base")"
      git diff --name-only "$merge_base"...HEAD
    fi
    git diff --name-only HEAD
    git ls-files --others --exclude-standard
  } | awk 'NF && !seen[$0]++'
}

is_red_zone_file() {
  local file="$1"
  case "$file" in
    package.json|package-lock.json|pnpm-lock.yaml|tsconfig.json|scripts/guard.sh|rules.yaml)
      return 0 ;;
    packages/protocol/*|packages/runtime-pi-durable/*|src/policy/*|packages/core/src/policy/*|packages/node-daemon/src/sandbox/*)
      return 0 ;;
    src/memory/schema*|packages/core/src/memory/schema*|*/migrations/*)
      return 0 ;;
    *)
      return 1 ;;
  esac
}

echo "[guard] 1/6 Checking Red Zone..."
CHANGED_FILES="$(collect_changed_files)"
if [[ "$ALLOW_RED_ZONE" -eq 0 && -n "$CHANGED_FILES" ]]; then
  RED_HITS=()
  while IFS= read -r file; do
    [[ -z "$file" ]] && continue
    if is_red_zone_file "$file"; then
      RED_HITS+=("$file")
    fi
  done <<< "$CHANGED_FILES"

  if [[ ${#RED_HITS[@]} -gt 0 ]]; then
    echo "FAIL [Red Zone]: Modified protected files without --allow-red-zone:" >&2
    printf '  - %s\n' "${RED_HITS[@]}" >&2
    exit 1
  fi
fi

echo "[guard] 2/6 Checking document line limits and required sections..."
check_max_lines() {
  local file="$1"
  local max_lines="$2"
  [[ -f "$file" ]] || return 0
  local count
  count="$(wc -l < "$file" | tr -d ' ')"
  if [[ "$count" -gt "$max_lines" ]]; then
    echo "FAIL [Line limit]: $file has $count lines (limit: $max_lines)" >&2
    exit 1
  fi
}

check_max_lines "AGENTS.md" 50
check_max_lines "product-spec/00-global.md" 80

shopt -s nullglob
for file in product-spec/ux/*.md; do
  check_max_lines "$file" 80
done

for file in product-spec/business/*.md; do
  check_max_lines "$file" 100
  if ! awk 'BEGIN{in_fm=0; ok=0} NR==1 && /^---$/{in_fm=1; next} in_fm && /^---$/{exit} in_fm && /^watch:/{ok=1} END{exit (ok ? 0 : 1)}' "$file"; then
    echo "FAIL [Spec header]: $file must define watch: in YAML frontmatter" >&2
    exit 1
  fi
done

for file in adr/*.md; do
  check_max_lines "$file" 30
  if ! grep -qE '^## Жёсткое правило для агентов' "$file"; then
    echo "FAIL [ADR]: $file must contain '## Жёсткое правило для агентов'" >&2
    exit 1
  fi
done
shopt -u nullglob

echo "[guard] 3/6 Checking upward-only spec references..."
if [[ -f "product-spec/00-global.md" ]]; then
  if grep -nE '(business/|ux/|__specs__)' "product-spec/00-global.md" >/dev/null 2>&1; then
    echo "FAIL [Layering]: product-spec/00-global.md must not reference lower layers (business/, ux/, __specs__)" >&2
    exit 1
  fi
fi

shopt -s nullglob
for file in product-spec/business/*.md; do
  if awk 'BEGIN{fm=0} /^---$/{fm++; next} fm>=2 && /(ux\/|__specs__)/{exit 1}' "$file"; then
    :
  else
    echo "FAIL [Layering]: $file body must not reference lower layers (ux/, __specs__)" >&2
    exit 1
  fi
done
shopt -u nullglob

echo "[guard] 4/6 Checking forbidden hacks in code..."
CODE_FILES=()
shopt -s nullglob
for dir in src packages surfaces; do
  if [[ -d "$dir" ]]; then
    while IFS= read -r f; do
      CODE_FILES+=("$f")
    done < <(find "$dir" -type f \( -name '*.ts' -o -name '*.tsx' -o -name '*.js' -o -name '*.mjs' -o -name '*.kt' \))
  fi
done
shopt -u nullglob

if [[ ${#CODE_FILES[@]} -gt 0 ]]; then
  HACK_PATTERN='(@ts-ignore|@ts-expect-error|eslint-disable|\bas any\b|\b(it|test|describe)\.skip\b|skip:[[:space:]]*true)'
  for file in "${CODE_FILES[@]}"; do
    if grep -nE "$HACK_PATTERN" "$file" >&2; then
      echo "FAIL [Forbidden hack]: Found forbidden directive/skip/any in $file" >&2
      exit 1
    fi
    if awk '{gsub(/\r/,""); buf = buf $0 "\n"} END { if (buf ~ /catch[[:space:]]*(\([^)]*\))?[[:space:]]*\{[[:space:]]*\}/) exit 1 }' "$file"; then
      :
    else
      echo "FAIL [Empty catch]: Found empty catch block in $file" >&2
      exit 1
    fi
  done
fi

echo "[guard] 5/6 Checking architectural boundaries (surfaces/)..."
if [[ -d "surfaces" ]]; then
  while IFS= read -r file; do
    if grep -nE '(node:sqlite|packages/core|packages/runtime-pi-durable|packages/adapters|packages/node-daemon)' "$file" >&2; then
      echo "FAIL [Boundary]: Surface file $file must not import core/runtime/adapters/node:sqlite" >&2
      exit 1
    fi
  done < <(find "surfaces" -type f \( -name '*.ts' -o -name '*.tsx' -o -name '*.js' -o -name '*.mjs' -o -name '*.kt' \))
fi

echo "[guard] 6/6 Running specs and checks..."
if [[ -f "tsconfig.json" && -x "./node_modules/.bin/tsc" ]]; then
  ./node_modules/.bin/tsc --noEmit
fi

node --test "src/__specs__/**/*.spec.ts"
echo "[guard] OK"
