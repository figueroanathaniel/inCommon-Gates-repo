"""Maintain one recovery issue for failing main checks and conflicted pulls."""
import argparse
import json
import os
import subprocess
import time
from pathlib import Path

REPO = os.environ["GITHUB_REPOSITORY"]
MAIN = os.environ.get("DEFAULT_BRANCH", "main")
URL = "https://github.com/" + REPO
MARKER = "<!-- academy-ci-recovery-v1 -->"
TITLE = "Academy checks and pull requests needing attention"
FAILURES = {"failure", "timed_out", "action_required", "startup_failure"}


def api(path, method=None, **data):
    command = ["gh", "api", f"repos/{REPO}/{path}"]
    if method:
        command += ["-X", method]
    for key, value in data.items():
        command += ["-f", f"{key}={value}"]
    return json.loads(subprocess.check_output(command))


def pages(path):
    sep = "&" if "?" in path else "?"
    page = 1
    while True:
        items = api(f"{path}{sep}per_page=100&page={page}")
        yield from items
        if len(items) < 100:
            return
        page += 1


def report():
    findings = []
    pending = False
    sha = api("commits/" + MAIN)["sha"]
    history = api(f"actions/runs?event=push&branch={MAIN}&per_page=50")["workflow_runs"]
    runs = [run for run in history if run["path"] == ".github/workflows/gates.yml"]
    latest = next((run for run in runs if run["head_sha"] == sha), None)
    if latest and latest["conclusion"] in FAILURES:
        findings.append(f"Repair the [failed checks]({latest['html_url']}) for `{sha[:8]}`.")
        jobs = api(f"actions/runs/{latest['id']}/attempts/{latest['run_attempt']}/jobs?per_page=100")["jobs"]
        findings.extend(f"  - [{job['name']}]({job['html_url']})" for job in jobs if job["conclusion"] in FAILURES)
    elif not latest or latest["conclusion"] != "success":
        pending = True
    rollout = api(f"actions/workflows/incommon-rollout-readiness.yml/runs?branch={MAIN}&per_page=1")["workflow_runs"]
    if rollout:
        run = rollout[0]
        if run["status"] != "completed":
            pending = True
        else:
            jobs = api(f"actions/runs/{run['id']}/attempts/{run['run_attempt']}/jobs")["jobs"]
            results = {job["name"]: job["conclusion"] for job in jobs}
            if results.get("access") == "failure" or results.get("integration") == "skipped":
                findings.append(f"Restore private host read access and rerun the [live integration check]({run['html_url']}).")
            elif run["conclusion"] in FAILURES:
                findings.append(f"Review and rerun the [failed host integration check]({run['html_url']}).")
            elif run["conclusion"] != "success":
                pending = True
    for pull in pages("pulls?state=open"):
        number = pull["number"]
        detail = api(f"pulls/{number}")
        for delay in (1, 3, 5):
            if detail["mergeable"] is not None:
                break
            time.sleep(delay)
            detail = api(f"pulls/{number}")
        if detail["state"] != "open":
            continue
        if detail["mergeable"] is False:
            findings.append(f"Resolve merge conflicts in [pull request #{number}]({URL}/pull/{number}).")
        elif detail["mergeable"] is None:
            pending = True
    completed = [run for run in runs if run["conclusion"] == "success" or run["conclusion"] in FAILURES][:10]
    failures = sum(run["conclusion"] in FAILURES for run in completed)
    trend = f"{failures} of the last {len(completed)} completed Gates runs on `{MAIN}` failed."
    return findings, pending, trend


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--apply", action="store_true")
    apply = parser.parse_args().apply
    findings, pending, trend = report()
    body = MARKER + "\n\n" + "\n".join("- " + item if not item.startswith("  ") else item for item in findings)
    body += "\n\n" + trend
    if pending:
        body += "\n\nSome checks or merge results are still pending."
    print(body)
    if os.getenv("GITHUB_STEP_SUMMARY"):
        Path(os.environ["GITHUB_STEP_SUMMARY"]).write_text(body)
    if not apply:
        return
    issue = next((item for item in pages("issues?state=open")
                  if "pull_request" not in item and item["user"]["login"] == "github-actions[bot]"
                  and (item["body"] or "").startswith(MARKER)), None)
    if findings:
        if not issue:
            api("issues", "POST", title=TITLE, body=body)
        elif issue["body"] != body:
            api(f"issues/{issue['number']}", "PATCH", body=body)
    elif issue and not pending:
        api(f"issues/{issue['number']}", "PATCH", state="closed", state_reason="completed",
            body=body + "\n\nThe monitored checks have recovered and the open pulls have no known conflicts.")


if __name__ == "__main__":
    main()
