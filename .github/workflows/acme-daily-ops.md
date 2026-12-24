---
name: ACME Daily Procurement Ops
on:
  schedule: daily on weekdays
  workflow_dispatch: {}
permissions:
  contents: read
  issues: read
  pull-requests: read
strict: true
engine:
  id: agy
  model: gemini-3.7-flash
timeout-minutes: 10
max-ai-credits: 50
max-daily-ai-credits: 150
network:
  allowed:
    - defaults
skills:
  - .github/skills/acme-cap-ui5-standards
tools:
  github:
    mode: gh-proxy
    toolsets: [repos, issues, pull_requests]
  cache-memory:
    key: acme-daily-ops-seen-items
    retention-days: 7
steps:
  - name: Fetch recent commits
    id: recent
    run: |
      mkdir -p /tmp/gh-aw/agent
      COMMIT_LOG=$(git log --since="24 hours ago" --format="%h %s" | head -n 15)
      printf '%s\n' "${COMMIT_LOG:-NONE}" > /tmp/gh-aw/agent/recent-commits.txt

  - name: Read TypeScript modernization checkpoint
    id: migration
    run: |
      mkdir -p /tmp/gh-aw/agent
      node -e '
        const fs = require("node:fs");
        const s = JSON.parse(fs.readFileSync("docs/migrations/ts-modernization-state.json", "utf8"));
        console.log(`wave=${s.waveId} step=${s.currentStep} completed=${s.completedModules.length} pending=${s.pendingModules.join(",") || "none"}`);
      ' > /tmp/gh-aw/agent/migration-state.txt

  - name: Fetch open pull requests
    id: open_prs
    env:
      GH_TOKEN: ${{ secrets.GITHUB_TOKEN }}
    run: |
      mkdir -p /tmp/gh-aw/agent
      PR_LIST=$(gh pr list --state open --limit 15 --json number,title,headRefName,updatedAt --jq '.[] | "#\(.number) [\(.headRefName)] \(.title) (updated \(.updatedAt))"')
      printf '%s\n' "${PR_LIST:-NONE}" > /tmp/gh-aw/agent/open-prs.txt
safe-outputs:
  staged: true
  threat-detection:
    engine: false
    steps:
      - name: Deterministic secret leak scan
        run: |
          mkdir -p /tmp/gh-aw/threat-detection
          if grep -rnE '(ghp_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{20,}|AIza[0-9A-Za-z_-]{35}|BEGIN [A-Z ]*PRIVATE KEY)' /tmp/gh-aw/threat-detection-inputs 2>/dev/null; then
            printf '{"prompt_injection":false,"secret_leak":true,"malicious_patch":false,"reasons":["Potential credential pattern detected in agent output"]}\n' > /tmp/gh-aw/threat-detection/detection_result.json
          else
            printf '{"prompt_injection":false,"secret_leak":false,"malicious_patch":false,"reasons":[]}\n' > /tmp/gh-aw/threat-detection/detection_result.json
          fi
  create-issue:
    title-prefix: "[acme-ops] "
    labels: [ops-digest, automated]
evals:
  - id: digest_or_noop_recorded
    question: Does the output either propose an [acme-ops] digest issue or call noop with a clear reason?
  - id: cites_migration_state
    question: When reporting status, does the output cite the waveId or pending module from ts-modernization-state.json?
  - id: deduplicates_seen_items
    question: Does the agent explicitly read and update acme-daily-ops-seen-items memory to skip already-reported items?
  - id: respects_safe_outputs
    question: Does the run perform no repository writes outside declared safe-outputs?
---

# ACME Daily Procurement Ops Digest

You produce a concise daily status report for `acme-procure-cap` covering commits, open pull requests (including parallel `agent/cap-backend/*` and `agent/ui5-frontend/*` slices), open issues, and TypeScript modernization state.

## Deterministic Inputs
Read these precomputed files prepared by the workflow's deterministic setup steps:
- Recent commits (last 24h): `/tmp/gh-aw/agent/recent-commits.txt`
- TypeScript modernization state: `/tmp/gh-aw/agent/migration-state.txt`
- Open pull requests: `/tmp/gh-aw/agent/open-prs.txt`

## Task Steps
1. Read your `acme-daily-ops-seen-items` cache-memory slot. If empty, initialize it as `[]`.
2. Use the GitHub MCP tools to list currently open issues (limit 20) and filter out any issue numbers already recorded in `acme-daily-ops-seen-items`.
3. For each *new* open issue, invoke the inline `issue-triage-summarizer` sub-agent to obtain a one-sentence CAP/SAPUI5 triage summary.
4. If there are new issues, recent commits, or open PRs, call `create-issue` with:
   - Title: `Daily Ops Digest — {YYYY-MM-DD}`
   - Sections: **Recent Commits**, **Modernization Wave Progress**, **Open PRs & Agent Slices**, **New Issues** (numbered list from `issue-triage-summarizer`), and **Action / Escalation Notes** (flag any `xs-security.json` / `mta.yaml` / `.github/**` touches for `@mnvn1ngan-hub` or `@hanksenberg0192123-hub`).
   - Add processed issue numbers to `acme-daily-ops-seen-items` so the next run skips them.
5. **Quiet-day fallback:** If there are no new issues, no commits in the last 24 hours, and no open PRs, call `noop` with `"No new procurement repo activity in the past 24 hours — workflow ran successfully."`

## agent: `issue-triage-summarizer`
---
description: Summarizes one open issue into a single CAP/SAPUI5 triage sentence.
model: small
---

Read the title, labels, and body of a single GitHub issue in `acme-procure-cap`.
Return exactly one sentence naming the likely layer (`db/`, `srv/`, `app/orders-ui/`, `docs/`, or `.github/`), whether protected files are implicated, and its current status.
