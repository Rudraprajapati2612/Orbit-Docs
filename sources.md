# Orbit evidence map

Paths are relative to apps/anthropic unless stated otherwise. The first chapters follow the implementation through ea7281f on December 28, 2026. I use Git dates for milestones and experiment dates for measurements. Original sketches are plans. Design lessons and causal hypotheses are retrospective interpretations.

## 1 · First principles

Git history d681a95 and 6934206 on December 16 records the workspace and Gemini setup. 0b3da31 and b3e2878 cover early tools and the Gemini loop. Compare apps/loop/src/agent.ts at b3e2878 with apps/anthropic/src/agent.ts at 7565659 in the repository root. The first-person learning goals come from my project brief.

## 2 · V1 and the frozen target

7565659 (December 21) introduced the Anthropic agent. 4d330b2 records baseline work on December 23. The fixture included local differences. The archive's bench/manifest.json and bench/BASELINE.md are authoritative. See bench/NOTION.md, tasks.json, grades.json and metrics.json for prompts, expected facts, citations and measurements. The V1 files are src/agent.ts, tools.ts and contex.ts at the historical revision.

The shared result directory below is bench/results/v2-20261227-144039-i1mzu6tg/. Its trajectories/historical/lookup-web-1.json supplies the exact first walk-through. Trace-read, cut-lock and architecture-workspaces trials explain the three misses. The lockfile lengths and standalone offset come from BASELINE.md. The cutoff diagram is proportional.

## 3 · V2 and the comparison

Git c6f26c4, 68e0b96, b3bf689 and f7445bb cover web tools and registry changes. 1771a77, 67770ab, 7742a73 and 61cd636 cover retrieval, context, budgeting and state on December 25. 29d39f9, d30a8ea, 1cd7b7a and e7b3b26 cover the terminal, connection and fixes. 7a27b1a records benchmarks. ea7281f adds document extraction after the trial snapshot.

Read src/agent/agent.ts, agent/state.ts, ContextManager/manager.ts, memory/session.ts, retrieval/repository.ts, tools/index.ts, tools/core and tools/filesystem. For interactive differences see src/orbit.ts, orbit/web.ts, orbit/actions.ts, tools/web_search and the sibling orbit-tui README. Document coverage comes from document.ts and the ea7281f index diff.

FuturePlan/context-layer.html contains the same image as image.png. FuturePlan/agent-status.html describes the pre-live status. I reproduced image.png, image2.png and image3.png unchanged. Only flattened PNG exports were available. I cannot establish the precise drawing dates. Additional diagrams are my explanatory reconstructions.

bench/V2-RESULTS.md is an earlier preflight. It records three failing subprocess tests, mock checks, replay and calibration. Its A/B/C/D proposal and bench/tasks-v2.json are distinct from the scored experiment. I have no live scores for those six extra questions or the stress arm. bench/replay.ts and calibrate.ts replay recorded actions offline.

For the controlled comparison I used REPORT.md, SUMMARY.md, METHODS.md, DATA.md, manifest.json, configuration.json, metrics.json, comparison.csv, evidence.json, failures.json, diagnostics.json, cost-analysis.json, ledger.json, context-analysis.json and retrieval-analysis.json in the result directory. The explorer projects selected fields from all 72 trajectory JSON files. Each record includes per-request counts and ordered tools. It does not include provider headers, private session text or hidden reasoning. Labels and partial-credit decisions come from the archived grades and review.json. The review used shuffled IDs with incomplete blinding.

The runner and analysis live under bench/controlled. The evaluated source was e7b3b26 and the target was the V1 snapshot. V1 was historical. Gateway routing, instrumentation and retry behavior may differ. Eight unique questions limit generalization. Percentages use the reference arm as denominator. Changes in accuracy are percentage points. All cost comparisons use reported INR including misses. Session totals are separate.

## 4 · The context incident

The December 27 first-prompt figures come from my earlier session analysis, which recorded 11 requests, 49 calls, 186,282 input, 11,792 output, 28,499 last occupancy, 32,000 budget, no cache reads or notes and 66.51 seconds. The saved session subsequently included another exchange. Its first user message and visible response confirm the task, omissions and incomplete answer. I do not publish private logs or attribute later totals to that prompt.

I calculated 198,074 by addition, 16,935 by dividing input by 11 and rounding, and 89.06% from 28,499 divided by 32,000. See src/orbit/session.ts account and Store, src/orbit.ts, apps/orbit-tui/src/ui.rs from the repository root and src/agent/agent.ts for accounting and the logging gap. Earlier interactive request sizes, exact repeated reads, full compaction and charge are unknown.

src/ContextManager/budget.ts and manager.ts define the 32,000 budget, 4,096 output and 1,024 safety reserves, estimation, cloning, pruning and digest. The example uses an excerpt from the real web manifest and metadata reconstructed from read_file.ts. Its omission is illustrative. The request stepper, budget slider and reread cycle are explanatory examples, never session telemetry.

## 5 · Original proposal

The proposed architecture and evaluation design draw on the failure cases, earlier planning documents, REPORT.md sections E and F and my session retrospective. The 16k calibration figure is offline only. These chapters preserve the original proposal. The implementation and later trials follow below.

## 6–11 · From the audit to the next experiment

Historical implementation · 68c6092. apps/anthropic/src/orbit.ts turn and ContextManager/budget.ts fitContext. Execution log · diagnostics/orbit-v2-context-audit/13-chatgpt-analysis.md, 08-token-breakdown.csv and 09-tool-result-lifecycle.csv. Q1 and Q2 are one audited session. Replay is a byte estimate. The earlier chapter 8 totals remain separate.

V3 committed implementation · 8fb40cd added evidence, page reuse and incomplete dialogue handling. See docs/orbit-v3-p0-implementation.md and src/memory/evidence.test.ts. a818c31 introduced P1 assembly, configuration, batch handling, diagnostics and line reads. See docs/orbit-v3-p1-implementation.md and src/ContextManager/p1.test.ts. Manual observation · the P1 starting point reports the approximate P0 totals without a matched control.

Offline reconstruction · diagnostics/orbit-v3-p1-q1/report.md and replay.json. The historical screenshots in apps/anthropic/stats/Full.png and image.png establish batch counts in the report. Private screens and raw payloads are excluded. The candidate sizes come from a mocked replay.

Committed history · b02a52c changed prefix reuse, prompt caching and history. e599538 only corrected apps/orbit-tui/README.md. 2678def changed the Rust protocol, stats and tests. 2ace574 added adaptive settings, recovery readers and checkpoint limits. 0fd13f9 added progress and page state. eb217d0 added continuation preparation and diagnostics. See src/ContextManager/{config,assembler,manager,batch,history,recovery}.ts and {replay,recovery}.test.ts.

Runtime integration · I initially inspected ten modified backend files and one new helper against 891ec5f. These entered Git during the review. 7fecae8 added session accounting, streaming fixtures, tests and the catalog helper. 406944d connected the agent loop, streaming and progress validation. The implementation tree was clean at that point. Together, src/agent/{agent,state}.ts, orbit.ts, orbit/session.ts, memory/progress.ts, tools/core/executor.ts and tools/notes.ts supply runtime integration, accounting and validation. See agent/agent.test.ts, orbit/session.test.ts and orbit/stream.fixture.ts. The committed orbit/gateway-limits.ts reads catalog metadata. The probe limits are reported in src/ContextManager/README.md. No sustained maximum test.

V3 terminal · 891ec5f in apps/orbit-tui/src/{app,interaction,conversation,document,layout,syntax,ui,tests}.rs and tests/selection.py. The earlier working-tree assessment predates this commit. Commit boundaries describe file history and do not guarantee independently runnable releases.

Recorded benchmark · diagnostics/orbit-comparison-20261229/{REPORT.md,runs.csv,requests.csv,offline.txt,snapshots.txt}. Three pairs on one target. Candidate is a frozen development snapshot. Section coverage differs from correctness. Price estimates include cache writes. Numeric timelines omit identifiers and raw content.

Illustrative simulations · invented file examples, context choices, normalized cache costs, terminal and state transitions illustrate mechanisms. Proposed experiment · the final ablations and scoring plan have no outcomes yet.

## V4 · December 31, 2026

I compared the December 29 report, prompt, snapshot digests, six answers and request CSV in diagnostics/orbit-comparison-20261229 with docs/orbit-v4-harness-optimization.md and docs/orbit-v4. Both December arms were V3. The clean starting point was 406944d. The V4 report and benchmark arrived in 7f5448c and 857b3c1. Terminal changes followed in 88be8a6 and d1faf2d. The current TypeScript changes remain local. Source digest and reproduction commands are in docs/v4.md.

The fresh comparison uses apps/anthropic/bench/v4-live.ts with separate processes, alternating order and numeric usage capture. The cache comparison holds markers fixed after two exchanges in a copy of bench/v4-cache.ts. The local fixtures use bench/v4-offline.ts, scripts/v4-offline.mjs, agent/v4.test.ts and ContextManager/recovery.test.ts. Reviewed projections live in data/v4.json and data/v4-offline.json. Manual observations use aggregate session counters only.
