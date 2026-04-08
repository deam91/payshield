#!/usr/bin/env bash
#
# sync-env-and-deploy.sh
#
# Pushes env vars to Vercel for the current branch, then `git push` to trigger
# Vercel's Git integration deploy.
#
# Branch → target mapping:
#   dev   → preview  (scoped to --git-branch=dev)
#   main  → production
#
# File layout (all gitignored via .env*):
#   .env.preview            non-sensitive vars for preview
#   .env.preview.secret     sensitive vars for preview
#   .env.production         non-sensitive vars for production
#   .env.production.secret  sensitive vars for production
#
# Usage:
#   ./scripts/sync-env-and-deploy.sh <branch>            # required: dev or main
#   ./scripts/sync-env-and-deploy.sh dev --no-push       # sync env only
#   ./scripts/sync-env-and-deploy.sh main --dry-run      # print actions, don't run

set -euo pipefail

PROJECT_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$PROJECT_ROOT"

DRY_RUN=0
DO_PUSH=1
BRANCH=""
for arg in "$@"; do
  case "$arg" in
    --dry-run) DRY_RUN=1 ;;
    --no-push) DO_PUSH=0 ;;
    -*) echo "Unknown flag: $arg" >&2; exit 2 ;;
    *)
      if [[ -n "$BRANCH" ]]; then
        echo "Unexpected extra arg: $arg" >&2; exit 2
      fi
      BRANCH="$arg"
      ;;
  esac
done

if [[ -z "$BRANCH" ]]; then
  echo "Usage: $0 <branch> [--no-push] [--dry-run]" >&2
  echo "  branch must be 'dev' or 'main'" >&2
  exit 2
fi

run() {
  if [[ $DRY_RUN -eq 1 ]]; then
    echo "DRY: $*"
  else
    eval "$@"
  fi
}

case "$BRANCH" in
  dev)
    TARGET="preview"
    BRANCH_FLAG="--git-branch=dev"
    PLAIN_FILE=".env.preview"
    SECRET_FILE=".env.preview.secret"
    ;;
  main)
    TARGET="production"
    BRANCH_FLAG=""
    PLAIN_FILE=".env.production"
    SECRET_FILE=".env.production.secret"
    ;;
  *)
    echo "Branch '$BRANCH' is not mapped. Only 'dev' and 'main' are supported." >&2
    exit 1
    ;;
esac

echo "Branch:  $BRANCH"
echo "Target:  $TARGET"
echo "Files:   $PLAIN_FILE  +  $SECRET_FILE"
echo

# Backup current Vercel env vars before mutating anything
BACKUP_FILE=".env.vercel.old"
echo "Backing up current Vercel env to $BACKUP_FILE"
if [[ "$TARGET" == "preview" ]]; then
  run "vercel env pull \"$BACKUP_FILE\" --environment=preview $BRANCH_FLAG --yes"
else
  run "vercel env pull \"$BACKUP_FILE\" --environment=production --yes"
fi
echo

# Push one var: $1=key  $2=value  $3=sensitive flag (0|1)
push_var() {
  local key="$1" value="$2" sensitive="$3"
  local sensitive_flag=""
  [[ "$sensitive" == "1" ]] && sensitive_flag="--sensitive"

  # Remove first so re-runs are idempotent (vercel env add errors if key exists)
  run "vercel env rm \"$key\" \"$TARGET\" $BRANCH_FLAG --yes >/dev/null 2>&1 || true"
  run "printf '%s' \"$value\" | vercel env add \"$key\" \"$TARGET\" $BRANCH_FLAG $sensitive_flag"
}

# Read KEY=VALUE lines from a file. Skips blanks and # comments. Strips surrounding quotes.
sync_file() {
  local file="$1" sensitive="$2"
  if [[ ! -f "$file" ]]; then
    echo "Skipping (not found): $file"
    return
  fi
  echo "Syncing $file (sensitive=$sensitive)"
  while IFS= read -r line || [[ -n "$line" ]]; do
    [[ -z "${line// }" ]] && continue
    [[ "$line" =~ ^[[:space:]]*# ]] && continue
    local key="${line%%=*}"
    local value="${line#*=}"
    key="${key// /}"
    # Strip wrapping single or double quotes
    if [[ "$value" =~ ^\".*\"$ ]] || [[ "$value" =~ ^\'.*\'$ ]]; then
      value="${value:1:${#value}-2}"
    fi
    [[ -z "$key" ]] && continue
    push_var "$key" "$value" "$sensitive"
  done < "$file"
}

sync_file "$PLAIN_FILE"  0
sync_file "$SECRET_FILE" 1

echo
if [[ $DO_PUSH -eq 1 ]]; then
  echo "Pushing $BRANCH to origin (Vercel Git integration will deploy)..."
  run "git push origin \"$BRANCH\""
else
  echo "Skipping git push (--no-push)"
fi

echo "Done."
