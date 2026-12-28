# Orbit evidence map

Paths are relative to apps/anthropic unless stated otherwise. The journal follows the implementation through ea7281f on December 28, 2026. I use Git dates for milestones and experiment dates for measurements. Original sketches are plans. Design lessons and causal hypotheses are retrospective interpretations.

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

## 5 · Future work

The proposed architecture and evaluation design draw on the failure cases, earlier planning documents, REPORT.md sections E and F and my session retrospective. The 16k calibration figure is offline only. No V3 implementation or measured V3 result is claimed.
