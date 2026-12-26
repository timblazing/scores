#!/usr/bin/env bash
# Prints which parts of CI a change needs, as name=true|false lines for $GITHUB_OUTPUT:
#   website  build the website, and deploy it on main
#   app      typecheck and lint the iPhone app
#   checks   anything at all; false only for documents
# Usage: ci-scope.sh pull_request   compares the PR's merge commit with its base
#        ci-scope.sh push           compares main with the commit that is live, so a dropped or failed deploy is caught up
# When in doubt (a path not listed below, no base, no answer from GitHub) it asks for everything.
set -uo pipefail

everything() {
  echo "Running everything: $1" >&2
  printf 'website=true\napp=true\nchecks=true\n'
  exit 0
}

if [[ "${1:-}" == pull_request ]]; then
  base='HEAD^1'
else
  # Only the newest deployment counts. If it failed or is still running, nobody knows what is live.
  newest="$(gh api "repos/$GITHUB_REPOSITORY/deployments?environment=production&per_page=1" --jq '.[0] | "\(.id) \(.sha)"')" || everything "can't read the deployments"
  read -r id base <<< "$newest"
  [[ "$id" =~ ^[0-9]+$ ]] || everything 'nothing has been deployed'
  state="$(gh api "repos/$GITHUB_REPOSITORY/deployments/$id/statuses?per_page=1" --jq '.[0].state')" || everything "can't read the last deploy's result"
  [[ "$state" == success ]] || everything "the last deploy's result is '$state'"
  git merge-base --is-ancestor "$base" HEAD || everything "the live commit $base isn't in this history"
fi
# Without rename detection a moved file counts at both its old and new path.
files="$(git -c core.quotePath=false diff --name-only --no-renames "$base" HEAD)" || everything "can't compare with $base"

website=false app=false checks=false
while IFS= read -r file; do
  case "$file" in
    '') ;;
    shared/*) website=true app=true checks=true ;;
    src/* | public/* | worker/* | index.html | package.json | pnpm-lock.yaml | pnpm-workspace.yaml | tsconfig.json | vite.config.ts | cloudflare.config.ts)
      website=true checks=true ;;
    tests/* | docs/mockups/sky/*.js) checks=true ;; # the tests compare against the mockups' code
    docs/* | *.md) ;;
    mobile/*) app=true checks=true ;;
    *) everything "$file isn't a path this script knows" ;;
  esac
done <<< "$files"
echo "Compared with $base: website=$website app=$app checks=$checks" >&2
printf 'website=%s\napp=%s\nchecks=%s\n' "$website" "$app" "$checks"
