import { useState } from "react";
const nodes = {
  user: [
    "User",
    "A question becomes a submission. Missing requirements can leave a plausible answer incomplete.",
    "rust/app.rs",
  ],
  terminal: [
    "Rust terminal",
    "Draft → submit command. Displays streamed events so I can follow long jobs. A broken child connection interrupts the view.",
    "rust/main.rs · agent.rs",
  ],
  runtime: [
    "Bun adapter",
    "Command → session and runAgent options. Separates the terminal protocol from model calls. Concurrent submissions can be rejected.",
    "orbit.ts · turn",
  ],
  loop: [
    "Agent loop",
    "Task and previous stop → next request or final text. Bounds repeated work at twenty turns. Earlier stops can be partial.",
    "agent/agent.ts · runAgent",
  ],
  manager: [
    "ContextManager",
    "Task, index and history → request context. Fits material to a limited window. Mandatory content can overflow.",
    "ContextManager/manager.ts · build",
  ],
  select: [
    "Context selection",
    "Raw messages → selected groups or suffix. Optional ranking limits distractions but can miss important details.",
    "ContextManager/assembler.ts · assemble",
  ],
  cache: [
    "Cache controls",
    "Stable system, task and eligible results → temporary markers. Reuse depends on the provider and prefix stability.",
    "ContextManager/manager.ts · assembler.ts · history.ts",
  ],
  budget: [
    "Budget allocator",
    "Estimated input and verified caps → generation allowance. Invalid ceilings fail and estimates can drift.",
    "ContextManager/config.ts · requestOutput",
  ],
  request: [
    "Request builder",
    "Context, model and limits → adapted streaming request. Rechecks size because final preparation can change the estimate.",
    "agent/agent.ts · orbit.ts",
  ],
  gateway: [
    "Model gateway",
    "Messages → response blocks, stop and usage. Generates tool requests or text. A cutoff may leave no visible text.",
    "orbit.ts · turn",
  ],
  usage: [
    "Usage telemetry",
    "Provider counters → session totals and local request rows. Explains cost and stops. Missing fields limit comparisons.",
    "orbit/session.ts · recordUsage (7fecae8)",
  ],
  tools: [
    "Tool registry",
    "Configured tools → schemas and name lookup. Keeps task readers scoped. Unknown tools cannot execute.",
    "ContextManager/manager.ts · startRun",
  ],
  execute: [
    "Tool execution",
    "Calls → validated results with matching IDs. Actions can need permission. A failed result cannot support a finding.",
    "tools/core/executor.ts · executeCall",
  ],
  evidence: [
    "Evidence store",
    "Observations → source IDs and page keys. Enables later retrieval. Modified files invalidate old evidence.",
    "memory/evidence.ts · register",
  ],
  progress: [
    "Progress",
    "Model updates → checklist snapshot. Exposes missing work if reported. Valid references can still support false claims.",
    "memory/progress.ts · progressTool",
  ],
  history: [
    "Sliding history",
    "Sent prefix and ordered results → next complete exchange. Preserves cacheable history until a reset is needed.",
    "ContextManager/history.ts · record",
  ],
  outputs: [
    "Output storage",
    "Large captured results → slices and task cursors. Avoids rerunning actions. Cursors expire with the task.",
    "ContextManager/batch.ts · shareBatch",
  ],
  reset: [
    "Checkpoint recovery",
    "Objective, open work and evidence → shorter history when space runs out. May omit detail or exhaust resets.",
    "ContextManager/history.ts · reset",
  ],
  synthesis: [
    "Synthesis",
    "Progress, repeat count or final turn → answer-only policy. Bounds exploration but can leave gaps.",
    "ContextManager/history.ts · record",
  ],
  retry: [
    "Continuation",
    "Capped text and previous request → one bounded finish attempt. Can hit the cap again.",
    "ContextManager/manager.ts · continuation, agent/agent.ts (406944d)",
  ],
};
type Node = keyof typeof nodes;
const views: Record<string, Node[]>[] = [
  {
    "Question to answer": ["user", "terminal", "runtime", "loop", "gateway"],
    "Tool round trip": ["loop", "execute"],
  },
  {
    "Prepare a request": ["manager", "select", "cache", "budget", "request"],
    "Model and accounting": ["gateway", "usage"],
    "Task tools and state": ["tools", "execute", "progress", "evidence"],
    "Fit the next delivery": ["history", "outputs", "reset"],
    "Answer paths": ["synthesis", "retry"],
  },
  {
    "01 · Submit": ["user", "terminal", "runtime", "loop"],
    "02 · Prepare and send": [
      "manager",
      "select",
      "budget",
      "request",
      "gateway",
    ],
    "03 · On tool use": ["execute", "history", "outputs"],
    "04 · Next iteration": ["loop", "manager", "gateway"],
    "05 · On normal finish": ["usage", "runtime", "terminal"],
  },
];
export function Architecture() {
  const [level, set] = useState(0),
    [node, select] = useState<Node>("user");
  const [title, body, path] = nodes[node];
  return (
    <>
      <figcaption>Interactive system map</figcaption>
      <div className="steps">
        {["Overview", "Engineering", "Request lifecycle"].map((x, i) => (
          <button
            key={x}
            aria-pressed={i === level}
            onClick={() => {
              set(i);
              select(i === 1 ? "manager" : "user");
            }}
          >
            {x}
          </button>
        ))}
      </div>
      {Object.entries(views[level]).map(([name, group]) => (
        <div className="cluster" key={name}>
          <b>{name}</b>
          <div className="steps">
            {group.map((id, i) => (
              <span key={id}>
                {i > 0 && level !== 1 ? " → " : ""}
                <button onClick={() => select(id)} aria-pressed={node === id}>
                  {nodes[id][0]}
                </button>
              </span>
            ))}
          </div>
        </div>
      ))}
      <div aria-live="polite" className="result">
        <strong>{title}</strong>
        <div>{body}</div>
        <code>
          {path.startsWith("rust/")
            ? path.replace("rust/", "apps/orbit-tui/src/")
            : "apps/anthropic/src/" + path}
        </code>
      </div>
      <small>
        {level === 1
          ? "Grouped by responsibility. Recovery and continuation are conditional."
          : "Arrows show order, with intermediate steps omitted. Tool results return to the loop. Usage is recorded per response."}
      </small>
    </>
  );
}
