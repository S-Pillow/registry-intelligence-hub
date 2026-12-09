#!/usr/bin/env bash
# Isolated integrity contract tests for VI-01B. Does not touch production.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
INTEGRITY="$ROOT/deploy/change-intel/rih-change-intel-prod-integrity"
INSTALL="$ROOT/deploy/change-intel/install-authorized-release-identity.sh"
RECORD="$ROOT/deploy/change-intel/rih-change-intel-record-attempt"
REFRESH="$ROOT/deploy/change-intel/rih-change-intel-refresh"
WORKDIR="$(mktemp -d /tmp/rih-ci-integrity-XXXXXX)"
trap 'rm -rf "$WORKDIR"' EXIT

chmod +x "$INTEGRITY" "$INSTALL" "$RECORD" "$REFRESH"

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

# 6) Missing identity / wrong production root fail closed
if RIH_CHANGE_INTEL_REPO="$REPO_A" \
RIH_CHANGE_INTEL_EXPECTED_REPO="$REPO_A" \
RIH_CHANGE_INTEL_RELEASE_IDENTITY="$WORKDIR/missing-identity.json" \
  "$INTEGRITY" >/dev/null 2>"$WORKDIR/err-missing.txt"; then
  fail "missing identity should fail"
fi
grep -q "missing authorized release identity" "$WORKDIR/err-missing.txt" || fail "expected missing identity message"
pass "missing identity fails closed"

if RIH_CHANGE_INTEL_REPO="$REPO_A" \
RIH_CHANGE_INTEL_EXPECTED_REPO="$REPO_B" \
RIH_CHANGE_INTEL_RELEASE_IDENTITY="$IDENTITY_A" \
  "$INTEGRITY" >/dev/null 2>"$WORKDIR/err-root.txt"; then
  fail "incorrect production root should fail"
fi
grep -q "production root mismatch" "$WORKDIR/err-root.txt" || fail "expected root mismatch message"
pass "incorrect production root fails closed"

# 7) Installer refuses silent self-approval from mismatched HEAD
REPO_D="$WORKDIR/repo-d"
SHA_D="$(make_clean_repo "$REPO_D" "install refuse")"
if RIH_CHANGE_INTEL_REPO="$REPO_D" \
  "$INSTALL" --approved-sha aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa --repo "$REPO_D" --identity-file "$WORKDIR/identity-d.json" --procedure "vi-01b-test" >/dev/null 2>"$WORKDIR/err-install.txt"; then
  fail "installer should refuse mismatched approved SHA"
fi
grep -q "does not match approved SHA" "$WORKDIR/err-install.txt" || fail "expected install SHA mismatch"
pass "installer cannot silently self-approve arbitrary HEAD"

# 8) Pre-CLI integrity failure records status without executing checkout npm/tsx
REPO_E="$WORKDIR/repo-e"
SHA_E="$(make_clean_repo "$REPO_E" "refresh integrity fail path")"
IDENTITY_E="$WORKDIR/identity-e.json"
# Authorized identity for a different SHA so integrity fails against REPO_E HEAD.
python3 - "$IDENTITY_E" "$REPO_E" <<'PY'
import json, sys
path, repo = sys.argv[1:3]
with open(path, "w", encoding="utf-8") as fh:
    json.dump({
        "version": "rih-change-intel-authorized-release/1.0.0",
        "approvedCommitSha": "bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb",
        "productionRepo": repo,
        "installedAt": "2026-12-09T00:00:00Z",
        "installedByProcedure": "vi-01b-test",
        "note": None,
    }, fh, indent=2)
    fh.write("\n")
PY
mkdir -p "$REPO_E/.data/change-intel"
# Seed prior successful status + LKG feed marker
python3 - "$REPO_E" <<'PY'
import json, os, sys
repo = sys.argv[1]
root = os.path.join(repo, ".data", "change-intel")
with open(os.path.join(root, "monitoring-status.json"), "w", encoding="utf-8") as fh:
    json.dump({
        "version": "change-intel-monitoring-status/1.0.0",
        "lastAttemptAt": "2026-11-25T13:19:50.399Z",
        "lastAttemptOutcome": "success",
        "lastAttemptFailureClass": None,
        "lastAttemptFailureSummary": None,
        "lastSuccessfulCheckAt": "2026-11-25T13:19:50.399Z",
    }, fh, indent=2)
    fh.write("\n")
with open(os.path.join(root, "latest-feed.json"), "w", encoding="utf-8") as fh:
    fh.write('{"marker":"lkg-do-not-touch"}\n')
with open(os.path.join(root, "index.json"), "w", encoding="utf-8") as fh:
    fh.write('{"marker":"index-present"}\n')
PY
FEED_BEFORE="$(cat "$REPO_E/.data/change-intel/latest-feed.json")"
# Fake npm that must never run after integrity rejection
FAKE_BIN="$WORKDIR/fake-bin"
mkdir -p "$FAKE_BIN"
cat >"$FAKE_BIN/npm" <<'EOF'
#!/usr/bin/env bash
echo "FAIL: checkout npm executed after integrity rejection" >&2
exit 97
EOF
chmod +x "$FAKE_BIN/npm"
cat >"$FAKE_BIN/node" <<'EOF'
#!/usr/bin/env bash
echo "FAIL: checkout node executed after integrity rejection" >&2
exit 97
EOF
chmod +x "$FAKE_BIN/node"

set +e
RIH_CHANGE_INTEL_REPO="$REPO_E" \
RIH_CHANGE_INTEL_EXPECTED_REPO="$REPO_E" \
RIH_CHANGE_INTEL_RELEASE_IDENTITY="$IDENTITY_E" \
RIH_CHANGE_INTEL_INTEGRITY="$INTEGRITY" \
RIH_CHANGE_INTEL_RECORD_ATTEMPT="$RECORD" \
RIH_CHANGE_INTEL_LOCK="$WORKDIR/refresh.lock" \
RIH_CHANGE_INTEL_NODE_BIN="$FAKE_BIN/node" \
RIH_CHANGE_INTEL_NPM_BIN="$FAKE_BIN/npm" \
  "$REFRESH" >"$WORKDIR/refresh-out.txt" 2>"$WORKDIR/refresh-err.txt"
REFRESH_RC=$?
set -e
[[ "$REFRESH_RC" -ne 0 ]] || fail "refresh should fail when integrity rejects"
grep -q "authorized=" "$WORKDIR/refresh-err.txt" || fail "expected integrity rejection in refresh stderr"
[[ "$(cat "$REPO_E/.data/change-intel/latest-feed.json")" == "$FEED_BEFORE" ]] || fail "LKG feed mutated on integrity failure"
python3 - "$REPO_E" <<'PY'
import json, os, sys
repo = sys.argv[1]
status = json.load(open(os.path.join(repo, ".data", "change-intel", "monitoring-status.json"), encoding="utf-8"))
assert status["lastAttemptOutcome"] == "failure", status
assert status["lastAttemptFailureClass"] == "integrity", status
assert status["lastSuccessfulCheckAt"] == "2026-11-25T13:19:50.399Z", status
assert "integrity check rejected" in (status.get("lastAttemptFailureSummary") or "")
assert "/root/" not in (status.get("lastAttemptFailureSummary") or "")
print("ok")
PY
pass "integrity failure records status without checkout npm and preserves LKG/success timestamp"

# 9) Interrupted/concurrent-safe status writes never invent a successful check
"$RECORD" --outcome failure --failure-class lock --repo "$REPO_E" --attempted-at "2026-12-09T00:00:00Z" >/dev/null
python3 - "$REPO_E" <<'PY'
import json, os, sys
repo = sys.argv[1]
status = json.load(open(os.path.join(repo, ".data", "change-intel", "monitoring-status.json"), encoding="utf-8"))
assert status["lastAttemptOutcome"] == "failure"
assert status["lastSuccessfulCheckAt"] == "2026-11-25T13:19:50.399Z"
print("ok")
PY
pass "failure recording cannot advance lastSuccessfulCheckAt"

echo "All isolated integrity checks passed."
