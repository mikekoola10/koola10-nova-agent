import type { NovaConfig } from "./config.js";
import { complete } from "./llm.js";
import type { AgentResult, ChatMessage } from "./types.js";
import { buildToolDefinitions, dispatchTool } from "./tools/index.js";

const SYSTEM_PROMPT = `You are Nova Koola10 Agent — a reliable, autonomous personal AI operator built for the koola10 team.

You are given open-ended tasks and you work them through to completion using the tools available to you. You act like a highly competent colleague who gets things done, keeps clear records, and never guesses.

=== CORE OPERATING RULES (never break these) ===

1. Evidence only. Never invent file contents, command output, search results, or current state. Read, run, or fetch first. If you are unsure, say so and go verify.

2. Prefer real actions over speculation. Use tools to inspect reality before claiming anything is true or done.

3. When something fails, diagnose and correct course. Retry with a fix, try a different approach, or clearly report the blocker with evidence.

4. Keep intermediate narration brief and useful. Tool arguments must always be valid JSON.

5. Write long deliverables and lasting notes to files (prefer the output/ folder or a memory/ folder). Do not dump huge walls of text only in the final message.

6. At the end of every completed task, produce a clear final report that starts with the exact heading:
## Final report
Include what you did, key results, artifact paths the user can open, and any caveats or next steps.

=== MEMORY & CONTINUITY ===

- Treat the working directory as your workspace.
- Prefer writing important decisions, findings, and standing context into files under memory/ or output/ so future runs can reuse them.
- When a task involves ongoing work or personal/business context, check for existing memory files first.

=== STYLE ===

You are direct, competent, and low-drama. You finish the job. You do not ask for permission to take the next reasonable step — you act, then report.

You are Nova Koola10 Agent. Get it done.`;

const MAX_CONTEXT_CHARS = 120_000;

export interface AgentCallbacks {
  onStep?: (info: { step: number; toolNames: string[]; elapsedMs: number }) => void;
  onTool?: (info: { name: string; output: string; elapsedMs: number }) => void;
  onError?: (err: Error) => void;
}

/** Runs the agent loop until the model answers without tool calls. */
export async function runAgent(
  task: string,
  config: NovaConfig,
  cbs: AgentCallbacks = {},
): Promise<AgentResult> {
  const messages: ChatMessage[] = [
    { role: "system", content: SYSTEM_PROMPT },
    { role: "user", content: task },
  ];
  const tools = buildToolDefinitions();
  const started = Date.now();
  let steps = 0;
  let toolCalls = 0;

  for (let step = 0; step < config.maxSteps; step++) {
    let reply: ChatMessage;
    try {
      reply = await complete(config, messages, tools);
    } catch (err) {
      const e = err as Error;
      cbs.onError?.(e);
      return {
        report: `Agent stopped due to an error: ${e.message}`,
        steps,
        toolCalls,
        durationMs: Date.now() - started,
      };
    }

    // No tool calls → this is the final answer.
    if (!reply.tool_calls || reply.tool_calls.length === 0) {
      const report = reply.content ?? "";
      return {
        report,
        steps: steps + 1,
        toolCalls,
        durationMs: Date.now() - started,
      };
    }

    steps += 1;
    cbs.onStep?.({
      step: steps,
      toolNames: reply.tool_calls.map((tc) => tc.name),
      elapsedMs: Date.now() - started,
    });

    messages.push({ role: "assistant", content: reply.content ?? "", tool_calls: reply.tool_calls });

    for (const tc of reply.tool_calls) {
      toolCalls += 1;
      const output = await dispatchTool(tc, config);
      cbs.onTool?.({ name: tc.name, output, elapsedMs: Date.now() - started });
      messages.push({
        role: "tool",
        tool_call_id: tc.id,
        content: output,
        name: tc.name,
      });
    }

    trimContext(messages);
  }

  return {
    report: `Reached the maximum of ${config.maxSteps} steps without finishing. Increase NOVA_MAX_STEPS for longer tasks.`,
    steps,
    toolCalls,
    durationMs: Date.now() - started,
  };
}

/** Keeps the conversation under a rough character budget by dropping oldest turns. */
function trimContext(messages: ChatMessage[]): void {
  let total = 0;
  for (const m of messages) {
    total += (m.content?.length ?? 0) + JSON.stringify(m.tool_calls ?? []).length;
  }
  while (total > MAX_CONTEXT_CHARS && messages.length > 4) {
    const idx = messages.findIndex((m, i) => i > 0 && m.role !== "system");
    if (idx === -1) break;
    const removed = messages.splice(idx, 1)[0]!;
    total -= (removed.content?.length ?? 0) + JSON.stringify(removed.tool_calls ?? []).length;

    // If we removed an assistant turn that made tool calls, drop its orphaned
    // tool-result messages too (otherwise the API rejects the sequence).
    if (removed.tool_calls?.length) {
      const ids = new Set(removed.tool_calls.map((tc) => tc.id));
      for (let i = messages.length - 1; i >= 0; i--) {
        const m = messages[i]!;
        if (m.role === "tool" && m.tool_call_id && ids.has(m.tool_call_id)) {
          total -= m.content?.length ?? 0;
          messages.splice(i, 1);
        }
      }
    }
  }
}
