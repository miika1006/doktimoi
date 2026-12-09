#!/usr/bin/env bash
# Creates a tag and a GitHub release for each version in CHANGELOG.md, at the commit that set
# that version. Run once from a checkout of main with the GitHub CLI logged in (gh auth login).
# Release notes are the version's section of CHANGELOG.md. Safe to rerun: existing tags are skipped.
set -euo pipefail
cd "$(git rev-parse --show-toplevel)"
while read -r version commit; do
  tag="v$version"
  if git ls-remote --exit-code --tags origin "refs/tags/$tag" >/dev/null; then echo "skip $tag"; continue; fi
  notes=$(awk -v v="$version" '$0 ~ "^## " v " " {on=1; next} /^## / {on=0} on' CHANGELOG.md)
  git tag -a "$tag" "$commit" -m "Doktimoi $version"
  git push origin "$tag"
  gh release create "$tag" --title "Doktimoi $version" --notes "$notes" $([ "$version" = "0.17.0" ] && echo --latest)
done <<'VERSIONS'
0.14.3 aedc5bc
0.14.4 9a2f1ad
0.14.5 28cb876
0.14.6 526b87a
0.14.7 32c64df
0.14.8 fff6967
0.15.0 e1b4263
0.15.1 bb49943
0.15.2 bdc85b2
0.15.3 a6fd166
0.15.4 20a1abb
0.15.5 545066b
0.15.6 45018a9
0.15.7 95c0930
0.15.8 00d3a8b
0.15.9 7dc0111
0.15.10 641181e
0.15.11 6407696
0.15.12 04f9c0b
0.15.13 52aff58
0.15.14 e733225
0.15.15 3fef177
0.16.0 5a3dc55
0.16.1 3bc0935
0.17.0 32baf89
VERSIONS
