# Academy GitHub workflows

The Academy workflows started from all eight workflows on the host's default branch, `staging`, at [d95cd08](https://github.com/figueroanathaniel/inCommon-repo/commit/d95cd08370045be4919a5efd4b79115f5e66c04c). The Academy builds with Vite, keeps its release files in Actions artifacts, and runs its data checks against a disposable PostgreSQL service.

| Parent workflow file | Academy responsibility |
| --- | --- |
| `gates.yml` | Check every pull request, merge queue entry and push to `main`. The final **Academy gates** check requires every contributing job to pass. This is the check name to select in a branch ruleset. |
| `calculator-accuracy.yml` | Run the calendar anchors, Master Reading, Almanac and untimed fixtures. Also runs daily. |
| `calculator-regressions.yml` | Run the complete Vitest suite and keep the machine-readable results for 14 days. |
| `commons-definition-audit.yml` | Sweep the reading banks, language rules, and 400 seeded Almanac charts plus extremes and the Master Reading. |
| `auto-build-bundle.yml` | Type-check and produce a 30-day artifact named for the tested revision. It contains the `bazi/` bundle, contracts, migrations, revision, and checksums. |
| `placement-loading.yml` | Load the built rooms at 390px and 1440px, open the mobile menu, follow a deep link, and verify that signed-out stamp access returns 401 on the preview server. |
| `incommon-rollout-readiness.yml` | Read the host at a resolved commit, check the published mount and assets, list pending migrations, and compare the upstream workflow references. Exercise the Current grid and ledger when available. |
| `commons-review-edge.yml` | The host builds and tests its Commons worker. The Academy records the reviewed workflow revision in its upstream inventory. |
| `cleanup-merged-branches.yml` | Produce a weekly inventory of merged topic branches and exclude branches with open pulls. A maintainer can review the list before deleting a branch. |

**Tracking and correction.** The triage workflow updates one recovery issue for failed default-branch gates, missing or failing live host coverage, or conflicted pull requests. It links the failures, records the recent failure count, and closes the issue after recovery. A pending result keeps the issue open. GitHub Actions runs ordinary PR checks on the merge candidate. The metadata-only triage job reads automation code from `main` so it can report conflicts even when GitHub cannot build a merge candidate. The bug and integration issue forms and pull request template record reproduction steps, evidence, related revisions, ownership and application order. Dependabot proposes weekly npm and Actions updates as reviewable pulls.

**Lint.** The ESLint baseline records the 18 existing findings by file, rule and count. CI fails on new findings and obsolete suppressions. When fixing an existing finding, prune its entry with `npm run lint -- --prune-suppressions --suppressions-location .github/eslint-baseline.json`. Workflow syntax and shell steps are checked by actionlint.

## Integration with the host or a parallel repository

- For a loose dependency, reference the Academy commit and successful Gates run in the linked pull or issue. For vendoring, download its `academy-handoff-<sha>` artifact, run `sha256sum -c SHA256SUMS` inside the extracted directory, and compare `ACADEMY_REVISION` to the intended commit. Artifacts from PRs refer to GitHub's tested merge commit. Copying into the host and applying a migration are separate reviewed host changes.
- For paired development, run **inCommon rollout readiness** on Academy `main` with a host branch or commit and an optional `current_ref`. A supplied Current ref must contain both the grid and ledger. Set the optional repository variable `INCOMMON_CURRENT_REF` to follow a parallel feature branch on the weekly check. Content reads are limited to the named inCommon host. The job reports revisions and pending migration names, and keeps private host source out of artifacts.
- The Academy's GitHub token ordinarily cannot read the private host. Supply a fine-grained, host-only contents-read credential as `INCOMMON_HOST_READ_TOKEN` for Academy-initiated runs. Explicit runs fail if access is unavailable. Weekly runs record the missing coverage in the summary and skip the live job.
- A partner with dispatch access can send `repository_dispatch` to the Academy with event type `incommon-host-updated` and optional `client_payload.host_ref` and `client_payload.current_ref`. A private host can instead call the reusable workflow in its own token context as shown below. Replace both Academy placeholders with the same reviewed commit. A caller outside the host needs to pass the named host-read secret for the private check.

```yaml
jobs:
  academy-compatibility:
    permissions:
      contents: read
    uses: figueroanathaniel/inCommon-Gates-repo/.github/workflows/incommon-rollout-readiness.yml@ACADEMY_COMMIT_SHA
    with:
      academy_ref: ACADEMY_COMMIT_SHA
      host_ref: ${{ github.sha }}
```

**Upstream changes.** The host check compares the Git blob IDs in `.github/upstream-workflows.json` against the live host tree. Review additions, removals and edits in the parent, adapt the corresponding Academy workflows, and update the reference revision and reviewed blob IDs together. An outstanding migration is reported as a handoff item. Broken host routes, consumer assertions or unreviewed workflow drift fail the run.

The private host's `academy-compatibility.yml` is the downstream caller. Its review pins both the reusable workflow and the Academy source to the same immutable commit. With `verify_vendor: true`, the host checks the complete contents of both copies of `bazi/` against a fresh build. The browser module at `/bazi/current-signals.js` exports `signalsForCurrentBirth(birth, year)` for the member Current.
