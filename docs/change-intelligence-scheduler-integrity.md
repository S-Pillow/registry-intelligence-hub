# Change Intelligence scheduler integrity (VI-01B)

## Problem

The previous scheduler integrity script pinned a hard-coded HEAD (`62e4edd…`) and required 27 approved **staged** selective patches. Production now deploys a **clean committed detached checkout**, so the daily timer started the oneshot service but integrity rejected every run before acquisition.

## Durable contract

Version-controlled candidates live in `deploy/change-intel/`:

| Artifact | Role |
| --- | --- |
| `rih-change-intel-prod-integrity` | Validates production root, authorized release identity, detached HEAD match, and clean tree |
| `rih-change-intel-record-attempt` | Ops-owned monitoring-status writer (Python/stdlib only; does **not** execute checkout Node/tsx) |
| `rih-change-intel-refresh` | Wrapper: integrity → initialized check → flock → refresh; records pre-CLI failures via the ops helper |
| `install-authorized-release-identity.sh` | Authorized deploy helper that writes the ops identity file |
| `authorized-release.example.json` | Schema example only — **not** proof of an approved release |

After integrity rejection, the wrapper records failure status with `rih-change-intel-record-attempt` and exits. It must not run `npm`/`tsx` from the rejected checkout.

### Authorized release identity

Installed **outside** the application checkout (default `/etc/rih/change-intel-authorized-release.json`).

Required fields (`rih-change-intel-authorized-release/1.0.0`):

- `approvedCommitSha` — 40-char SHA authorized by the deployment procedure
- `productionRepo` — absolute production root (default `/root/registry_hub`)
- `installedAt`, `installedByProcedure`
- optional `note`

A manifest generated from an arbitrary current checkout is **not** independent proof of approval. The install helper requires an explicit `--approved-sha` and verifies the detached clean checkout already matches that SHA.

### Integrity checks

1. Repository path equals the expected production root.
2. Ops identity file exists and is **not** inside the checkout.
3. Identity `productionRepo` matches the expected root.
4. HEAD is detached.
5. `HEAD == approvedCommitSha`.
6. No unstaged or staged tracked mutations (clean committed model).
7. Obsolete staged-file allowlists are **not** used.

Environment overrides (isolated tests / non-default hosts):

- `RIH_CHANGE_INTEL_REPO`
- `RIH_CHANGE_INTEL_EXPECTED_REPO`
- `RIH_CHANGE_INTEL_RELEASE_IDENTITY`
- `RIH_CHANGE_INTEL_INTEGRITY`
- `RIH_CHANGE_INTEL_RECORD_ATTEMPT`
- `RIH_CHANGE_INTEL_LOCK`
- `RIH_CHANGE_INTEL_NODE_BIN` / `RIH_CHANGE_INTEL_NPM_BIN`

## Freshness / monitoring status

Sidecar: `.data/change-intel/monitoring-status.json` (`change-intel-monitoring-status/1.0.0`).

- Records latest attempt outcome without mutating the LKG feed.
- `lastSuccessfulCheckAt` advances **only** after a successful persisted refresh.
- Integrity / lock / not-initialized failures are recorded by the wrapper before the refresh CLI starts.
- Acquisition failures are recorded by `change-intel` CLI.

Shared assessment: `src/change-intel/freshness.ts`.

**Stale threshold:** `CHANGE_INTEL_STALE_AFTER_MS = 36 hours` (daily ~13:15 UTC schedule + grace). Documented in `src/change-intel/types.ts` and `docs/change-intelligence.md`. Staleness alone does **not** imply execution failure.

## VI-01B-D operational acceptance (2026-12-09 UTC)

**Status:** **ACCEPTED** — production Change Intelligence trust correction deployed and monitoring restored.

| Fact | Value |
| --- | --- |
| Deployed source SHA | `959247a924a1dd4939b950f633d454ab5098be43` |
| BUILD_ID | `45ctIUexbbcBVTiYBhHgG` |
| Prior production SHA | `ad5d3962a579e97f46b3f106f45677c10812760a` |
| Pre-deploy backup | `/root/backups/rih-vi-01b-d-pre-20261209T103953Z` |
| Authorized identity | `/etc/rih/change-intel-authorized-release.json` (outside checkout; root `0644`) |
| Ops scripts | `/usr/local/sbin/rih-change-intel-{prod-integrity,record-attempt,refresh}` root `0755` |
| Refresh | `systemctl start rih-change-intel-refresh.service` → `Result=success` |
| Last successful check | `2026-12-09T10:42:20.083Z` (was `2026-11-25T13:19:50.399Z`) |
| Observation | `obs-2026-12-09T10-42-20-083Z-689cd481c208` · 69 meaningful application changes |
| Timer | `rih-change-intel-refresh.timer` enabled + active (daily ~13:15 UTC) |

**Required on future deployments:** after moving `/root/registry_hub` to a new approved detached SHA, re-run `install-authorized-release-identity.sh --approved-sha <new-sha> …`. Integrity fails closed without that ops identity update.

**Carryforward notes (not resolved in VI-01B-D / VI-02):**

- Disk utilization was ~94% / ~6 GiB free during deploy — monitor before large builds or backups.
- Systemd unit still references `file:///root/registry_hub/deploy/PRODUCTION_GIT.md`, which is absent from the tree (pre-existing documentation gap).

## Installation (production — separate authorization)

Performed in **VI-01B-D**. Retained procedure for future authorized deploys:

1. Deploy application revision to `/root/registry_hub` as a clean detached checkout at the approved SHA.
2. Install scripts (root-owned, mode `0755`):
   ```bash
   install -o root -g root -m 0755 deploy/change-intel/rih-change-intel-prod-integrity /usr/local/sbin/rih-change-intel-prod-integrity
   install -o root -g root -m 0755 deploy/change-intel/rih-change-intel-record-attempt /usr/local/sbin/rih-change-intel-record-attempt
   install -o root -g root -m 0755 deploy/change-intel/rih-change-intel-refresh /usr/local/sbin/rih-change-intel-refresh
   ```
   Keep `/etc/rih/change-intel-authorized-release.json` root-owned (`0644`) outside the checkout.
3. Install authorized identity for **that** approved SHA:
   ```bash
   deploy/change-intel/install-authorized-release-identity.sh \
     --approved-sha <40-char-sha> \
     --repo /root/registry_hub \
     --procedure <deploy-ticket-id>
   ```
4. Confirm integrity passes in place (read-only check):
   ```bash
   /usr/local/sbin/rih-change-intel-prod-integrity
   ```
5. Only with separate authorization: allow the existing timer to run, or trigger one refresh; verify `/changes` freshness and `monitoring-status.json`.

Do **not** treat step 3 as optional: without the ops identity file, integrity fails closed.

### Future deployment update

On each authorized production deploy:

1. Move `/root/registry_hub` to the new approved detached SHA (clean tree).
2. Re-run `install-authorized-release-identity.sh --approved-sha <new-sha> …`.
3. Restart/reload the app process as usual.
4. Integrity continues to work without editing the integrity script.

## Rollback

1. Restore previous `/usr/local/sbin/rih-change-intel-prod-integrity` and `rih-change-intel-refresh` from ops backup, **or** reinstall prior git revision of those scripts.
2. Restore the previous `/etc/rih/change-intel-authorized-release.json` (or reinstall identity for the rolled-back SHA).
3. Leave `.data/change-intel/latest-feed.json` / observations untouched unless a separate data rollback is authorized.
4. Optional: remove or retain `monitoring-status.json` (UI remains safe if absent → unknown/overdue from feed age).

## Isolated verification

```bash
bash scripts/test-change-intel-integrity.sh
npm test -- src/change-intel/freshness.test.ts src/change-intel/monitoring-status.test.ts
```

These tests never install into `/usr/local/sbin` or write production runtime state.
