import type { NovaConfig } from "../config.js";

/**
 * Hugging Face connector — run inference on models and search/inspect the Hub.
 *
 * Enabled by setting HUGGINGFACE_TOKEN (an access token from huggingface.co →
 * Settings → Access Tokens). The token is sent as a Bearer token to both the
 * Inference API (api-inference.huggingface.co) and the Hub API
 * (huggingface.co/api).
 *
 * Actions:
 *   - infer:  run text generation on a model: { action, model, inputs, parameters? }
 *   - search: search models or datasets:      { action, query, kind?, limit? }
 *   - info:   fetch a model's metadata:       { action, model }
 */
export async function huggingfaceApi(
  config: NovaConfig,
  action: string,
  args: Record<string, unknown>,
): Promise<string> {
  if (!config.huggingfaceToken) {
    return "ERROR: huggingface tool is not configured — set HUGGINGFACE_TOKEN (Hugging Face access token) to enable it.";
  }
  const str = (v: unknown, fallback = ""): string =>
    typeof v === "string" ? v : v == null ? fallback : JSON.stringify(v);
  const headers: Record<string, string> = {
    Authorization: `Bearer ${config.huggingfaceToken}`,
  };

  try {
    if (action === "infer") {
      const model = str(args.model).trim();
      const inputs = str(args.inputs).trim();
      if (!model || !inputs) return "ERROR: infer requires both `model` and `inputs`.";
      const parameters = (args.parameters ?? {}) as Record<string, unknown>;
      const res = await fetch(`https://api-inference.huggingface.co/models/${model}`, {
        method: "POST",
        headers: { ...headers, "Content-Type": "application/json" },
        body: JSON.stringify({ inputs, parameters }),
        signal: AbortSignal.timeout(config.toolTimeoutMs),
      });
      if (res.status === 503) {
        return `ERROR: model ${model} is loading on Hugging Face (cold start) — try again in a few seconds.`;
      }
      const text = await res.text();
      if (!res.ok) {
        return `ERROR: Hugging Face inference error ${res.status}: ${text.slice(0, 300)}`;
      }
      let parsed: unknown;
      try {
        parsed = JSON.parse(text);
      } catch {
        return text.slice(0, config.maxToolOutputChars);
      }
      const out = JSON.stringify(parsed, null, 2);
      return out.length > config.maxToolOutputChars
        ? `${out.slice(0, config.maxToolOutputChars)}\n… (truncated ${out.length - config.maxToolOutputChars} chars)`
        : out;
    }

    if (action === "search") {
      const query = str(args.query).trim();
      if (!query) return "ERROR: search requires `query`.";
      const kind = str(args.kind, "models") === "datasets" ? "datasets" : "models";
      const limit = Math.min(Math.max(Number(args.limit ?? 10) || 10, 1), 50);
      const res = await fetch(
        `https://huggingface.co/api/${kind}?search=${encodeURIComponent(query)}&limit=${limit}&sort=downloads&direction=-1`,
        { headers, signal: AbortSignal.timeout(30_000) },
      );
      const text = await res.text();
      if (!res.ok) {
        return `ERROR: Hugging Face Hub error ${res.status}: ${text.slice(0, 300)}`;
      }
      const rows = JSON.parse(text) as Record<string, unknown>[];
      const slim = rows.map((r) => ({
        id: r.id,
        pipeline_tag: r.pipeline_tag ?? null,
        downloads: r.downloads ?? 0,
        likes: r.likes ?? 0,
        lastModified: r.lastModified ?? null,
      }));
      const out = JSON.stringify(slim, null, 2);
      return out.length > config.maxToolOutputChars
        ? `${out.slice(0, config.maxToolOutputChars)}\n… (truncated ${out.length - config.maxToolOutputChars} chars)`
        : out;
    }

    if (action === "info") {
      const model = str(args.model).trim();
      if (!model) return "ERROR: info requires `model`.";
      const res = await fetch(`https://huggingface.co/api/models/${model}`, {
        headers,
        signal: AbortSignal.timeout(30_000),
      });
      const text = await res.text();
      if (!res.ok) {
        return `ERROR: Hugging Face Hub error ${res.status}: ${text.slice(0, 300)}`;
      }
      const d = JSON.parse(text) as Record<string, unknown>;
      const slim = {
        id: d.id,
        pipeline_tag: d.pipeline_tag ?? null,
        library_name: d.library_name ?? null,
        downloads: d.downloads ?? 0,
        likes: d.likes ?? 0,
        license: d.license ?? null,
        tags: Array.isArray(d.tags) ? d.tags.slice(0, 12) : [],
        lastModified: d.lastModified ?? null,
      };
      const out = JSON.stringify(slim, null, 2);
      return out.length > config.maxToolOutputChars
        ? `${out.slice(0, config.maxToolOutputChars)}\n… (truncated ${out.length - config.maxToolOutputChars} chars)`
        : out;
    }

    return `ERROR: unknown huggingface action "${action}" — use infer, search, or info.`;
  } catch (err) {
    return `ERROR: ${(err as Error).message}`;
  }
}
