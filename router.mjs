#!/usr/bin/env node
const API_URL = (process.env.XAI_BASE_URL || "https://api.x.ai/v1") + "/responses";
const MODEL = process.env.XAI_MODEL || "grok-4.7";

export function selectEffort(taskText, { latencyBudgetMs = 8000 } = {}) {
  const len = taskText.length;
  const complex = /(architect|prove|security|multi-step|refactor|race condition|deadlock)/i.test(taskText);
  if (latencyBudgetMs < 2000) return "low";
  if (complex && len > 300 && latencyBudgetMs >= 12000) return "xhigh";
  if (complex || len > 180) return "high";
  return len > 60 ? "medium" : "low";
}

export async function routeGrokRequest(systemPrefix, userTask, opts = {}) {
  const effort = opts.effort || selectEffort(userTask, opts);
  const apiKey = process.env.XAI_API_KEY || "";
  const payload = {
    model: opts.model || MODEL,
    input: [{ role: "system", content: systemPrefix }, { role: "user", content: userTask }],
    max_output_tokens: opts.maxOutputTokens || 1024,
    reasoning: { effort },
  };
  if (!apiKey || opts.dryRun) return { model: payload.model, selectedEffort: effort, dryRun: true };
  for (let attempt = 0; attempt < 3; attempt++) {
    const t0 = performance.now();
    const res = await fetch(API_URL, {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (res.status === 429 && attempt < 2) { await new Promise((r) => setTimeout(r, 500 * 2 ** attempt)); continue; }
    if (!res.ok) throw new Error(`xAI API HTTP ${res.status}`);
    const data = await res.json();
    return { model: data.model || payload.model, selectedEffort: effort, latencyMs: Math.round(performance.now() - t0), usage: data.usage || {}, output: data.output_text || data.output };
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  routeGrokRequest("You are a senior systems engineer.", process.argv[2] || "Audit async worker pool shutdown.", { dryRun: !process.env.XAI_API_KEY }).then((r) => console.log(JSON.stringify(r, null, 2)));
}
