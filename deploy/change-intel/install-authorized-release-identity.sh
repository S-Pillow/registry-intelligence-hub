#!/usr/bin/env bash
# Write the ops-installed authorized release identity used by scheduler integrity.
#
# The approved commit SHA must be supplied explicitly by the authorized deployment
# procedure. Generating an identity from an arbitrary current checkout without an
# approved SHA argument is rejected.
set -euo pipefail

REPO="${RIH_CHANGE_INTEL_REPO:-/root/registry_hub}"
IDENTITY_FILE="${RIH_CHANGE_INTEL_RELEASE_IDENTITY:-/etc/rih/change-intel-authorized-release.json}"
APPROVED_SHA=""
PROCEDURE="manual-authorized-deploy"
NOTE=""

usage() {
  cat <<'EOF'
Usage:
  install-authorized-release-identity.sh --approved-sha <40-char-sha> [--repo <path>] [--identity-file <path>] [--procedure <name>] [--note <text>]

The checkout at --repo must already be detached at --approved-sha.
EOF
}

while [[ $# -gt 0 ]]; do
  case "$1" in
    --approved-sha)
      APPROVED_SHA="${2:-}"; shift 2 ;;
    --repo)
      REPO="${2:-}"; shift 2 ;;
    --identity-file)
      IDENTITY_FILE="${2:-}"; shift 2 ;;
    --procedure)
      PROCEDURE="${2:-}"; shift 2 ;;
    --note)
      NOTE="${2:-}"; shift 2 ;;
    -h|--help)
      usage; exit 0 ;;
    *)
      echo "FAIL: unknown argument: $1" >&2
      usage >&2
      exit 1 ;;
  esac
done

if [[ ! "$APPROVED_SHA" =~ ^[0-9a-f]{40}$ ]]; then
  echo "FAIL: --approved-sha must be a 40-character lowercase hex commit SHA" >&2
  exit 1
fi

if [[ ! -d "$REPO/.git" && ! -f "$REPO/.git" ]]; then
  echo "FAIL: repo is not a git checkout: $REPO" >&2
  exit 1
fi

cd "$REPO"
HEAD="$(git rev-parse HEAD)"
SYMBOLIC="$(git symbolic-ref -q HEAD || true)"
if [[ -n "$SYMBOLIC" ]]; then
  echo "FAIL: production checkout must be detached before installing identity (HEAD is $SYMBOLIC)" >&2
  exit 1
fi
if [[ "$HEAD" != "$APPROVED_SHA" ]]; then
  echo "FAIL: checkout HEAD=$HEAD does not match approved SHA $APPROVED_SHA" >&2
  exit 1
fi
if ! git diff --quiet || ! git diff --cached --quiet; then
  echo "FAIL: checkout is not clean; refuse to authorize a dirty tree" >&2
  exit 1
fi

repo_real="$(readlink -f "$REPO" 2>/dev/null || python3 -c 'import os,sys; print(os.path.realpath(sys.argv[1]))' "$REPO")"
identity_dir="$(dirname "$IDENTITY_FILE")"
mkdir -p "$identity_dir"

installed_at="$(date -u +"%Y-%m-%dT%H:%M:%SZ")"
python3 - "$IDENTITY_FILE" "$APPROVED_SHA" "$repo_real" "$PROCEDURE" "$NOTE" "$installed_at" <<'PY'
import json, sys
path, sha, repo, procedure, note, installed_at = sys.argv[1:7]
payload = {
    "version": "rih-change-intel-authorized-release/1.0.0",
    "approvedCommitSha": sha,
    "productionRepo": repo,
    "installedAt": installed_at,
    "installedByProcedure": procedure,
    "note": note or None,
}
with open(path, "w", encoding="utf-8") as fh:
    json.dump(payload, fh, indent=2)
    fh.write("\n")
print(path)
PY

chmod 0644 "$IDENTITY_FILE"
echo "OK installed authorized release identity"
echo "IDENTITY_FILE=$IDENTITY_FILE"
echo "APPROVED_SHA=$APPROVED_SHA"
echo "REPO=$repo_real"
