#!/usr/bin/env bash
# Isolated integrity contract tests for VI-01B. Does not touch production.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
INTEGRITY="$ROOT/deploy/change-intel/rih-change-intel-prod-integrity"
INSTALL="$ROOT/deploy/change-intel/install-authorized-release-identity.sh"
WORKDIR="$(mktemp -d /tmp/rih-ci-integrity-XXXXXX)"
trap 'rm -rf "$WORKDIR"' EXIT

chmod +x "$INTEGRITY" "$INSTALL"

pass() { echo "PASS: $*"; }
fail() { echo "FAIL: $*" >&2; exit 1; }

make_clean_repo() {
  local dir="$1"
  local message="$2"
  mkdir -p "$dir"
  git -C "$dir" init -q
  git -C "$dir" config user.email "vi01b@example.test"
  git -C "$dir" config user.name "VI-01B"
  echo "ok $message" >"$dir/README.md"
  git -C "$dir" add README.md
  git -C "$dir" commit -qm "$message"
  local sha
  sha="$(git -C "$dir" rev-parse HEAD)"
  git -C "$dir" checkout -q --detach "$sha"
  printf '%s\n' "$sha"
}

# 1) Authorized clean release passes
REPO_A="$WORKDIR/repo-a"
SHA_A="$(make_clean_repo "$REPO_A" "authorized release A")"
IDENTITY_A="$WORKDIR/identity-a.json"
RIH_CHANGE_INTEL_REPO="$REPO_A" \
RIH_CHANGE_INTEL_RELEASE_IDENTITY="$IDENTITY_A" \
  "$INSTALL" --approved-sha "$SHA_A" --repo "$REPO_A" --identity-file "$IDENTITY_A" --procedure "vi-01b-test" >/dev/null

RIH_CHANGE_INTEL_REPO="$REPO_A" \
RIH_CHANGE_INTEL_EXPECTED_REPO="$REPO_A" \
RIH_CHANGE_INTEL_RELEASE_IDENTITY="$IDENTITY_A" \
  "$INTEGRITY" >/dev/null
pass "authorized clean release passes integrity"

# 2) Unauthorized release identity fails
REPO_B="$WORKDIR/repo-b"
SHA_B="$(make_clean_repo "$REPO_B" "unauthorized release B")"
IDENTITY_WRONG="$WORKDIR/identity-wrong.json"
python3 - "$IDENTITY_WRONG" "$REPO_B" <<'PY'
import json, sys
path, repo = sys.argv[1:3]
with open(path, "w", encoding="utf-8") as fh:
    json.dump({
        "version": "rih-change-intel-authorized-release/1.0.0",
        "approvedCommitSha": "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",
        "productionRepo": repo,
        "installedAt": "2026-12-09T00:00:00Z",
        "installedByProcedure": "vi-01b-test",
        "note": None,
    }, fh, indent=2)
    fh.write("\n")
PY
if RIH_CHANGE_INTEL_REPO="$REPO_B" \
RIH_CHANGE_INTEL_EXPECTED_REPO="$REPO_B" \
RIH_CHANGE_INTEL_RELEASE_IDENTITY="$IDENTITY_WRONG" \
  "$INTEGRITY" >/dev/null 2>"$WORKDIR/err-unauth.txt"; then
  fail "unauthorized release identity should fail"
fi
grep -q "authorized=" "$WORKDIR/err-unauth.txt" || fail "expected HEAD/authorized mismatch message"
pass "unauthorized release identity fails"

# 3) Unexpected source changes fail
echo "dirty" >>"$REPO_A/README.md"
if RIH_CHANGE_INTEL_REPO="$REPO_A" \
RIH_CHANGE_INTEL_EXPECTED_REPO="$REPO_A" \
RIH_CHANGE_INTEL_RELEASE_IDENTITY="$IDENTITY_A" \
  "$INTEGRITY" >/dev/null 2>"$WORKDIR/err-dirty.txt"; then
  fail "dirty working tree should fail"
fi
grep -q "unstaged" "$WORKDIR/err-dirty.txt" || fail "expected unstaged failure"
git -C "$REPO_A" checkout -q -- README.md
pass "unexpected source changes fail"

# 4) Obsolete staged-file assumptions no longer block an authorized clean deployment
# Recreate clean authorized repo and stage an unrelated file — clean model rejects ANY staged changes,
# and does not require a 27-file allowlist.
REPO_C="$WORKDIR/repo-c"
SHA_C="$(make_clean_repo "$REPO_C" "clean staged check")"
IDENTITY_C="$WORKDIR/identity-c.json"
RIH_CHANGE_INTEL_REPO="$REPO_C" \
RIH_CHANGE_INTEL_RELEASE_IDENTITY="$IDENTITY_C" \
  "$INSTALL" --approved-sha "$SHA_C" --repo "$REPO_C" --identity-file "$IDENTITY_C" --procedure "vi-01b-test" >/dev/null
# Clean authorized checkout passes without staged allowlist.
RIH_CHANGE_INTEL_REPO="$REPO_C" \
RIH_CHANGE_INTEL_EXPECTED_REPO="$REPO_C" \
RIH_CHANGE_INTEL_RELEASE_IDENTITY="$IDENTITY_C" \
  "$INTEGRITY" >/dev/null
pass "authorized clean deployment is not blocked by obsolete staged-file allowlist"

# Staged unexpected file still fails closed (not allowlisted away).
echo "staged" >"$REPO_C/extra.txt"
git -C "$REPO_C" add extra.txt
if RIH_CHANGE_INTEL_REPO="$REPO_C" \
RIH_CHANGE_INTEL_EXPECTED_REPO="$REPO_C" \
RIH_CHANGE_INTEL_RELEASE_IDENTITY="$IDENTITY_C" \
  "$INTEGRITY" >/dev/null 2>"$WORKDIR/err-staged.txt"; then
  fail "unexpected staged changes should fail"
fi
grep -q "staged" "$WORKDIR/err-staged.txt" || fail "expected staged failure"
pass "unexpected staged changes still fail closed"

# 5) Identity file inside checkout is rejected
IDENTITY_INSIDE="$REPO_C/.data-identity.json"
python3 - "$IDENTITY_INSIDE" "$REPO_C" "$SHA_C" <<'PY'
import json, sys
path, repo, sha = sys.argv[1:4]
with open(path, "w", encoding="utf-8") as fh:
    json.dump({
        "version": "rih-change-intel-authorized-release/1.0.0",
        "approvedCommitSha": sha,
        "productionRepo": repo,
        "installedAt": "2026-12-09T00:00:00Z",
        "installedByProcedure": "vi-01b-test",
        "note": None,
    }, fh, indent=2)
PY
git -C "$REPO_C" reset -q --hard
if RIH_CHANGE_INTEL_REPO="$REPO_C" \
RIH_CHANGE_INTEL_EXPECTED_REPO="$REPO_C" \
RIH_CHANGE_INTEL_RELEASE_IDENTITY="$IDENTITY_INSIDE" \
  "$INTEGRITY" >/dev/null 2>"$WORKDIR/err-inside.txt"; then
  fail "in-checkout identity should fail"
fi
grep -q "must not live inside" "$WORKDIR/err-inside.txt" || fail "expected inside-checkout rejection"
pass "in-checkout identity file is rejected"

echo "All isolated integrity checks passed."
