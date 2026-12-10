/**
 * Claude integration layer.
 *
 * Every AI feature is a named service (lease-abstract, deal-update, …) that goes
 * through `runStructured`, which:
 *   - calls the Messages API with structured outputs, so results are schema-validated JSON
 *   - opts into server-side refusal fallbacks
 *   - maps refusals, truncation and API errors to user-facing messages
 *   - records model, tokens, latency and outcome in `ai_runs` for audit
 *
 * Swapping models is a config change (NEXUS_AI_MODEL); no UI code changes.
 */
import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import type { z } from "zod";
import type { Ctx } from "@/lib/auth/roles";
import { recordAiRun } from "@/lib/dal/audit";
import { fakeParse } from "./fakes";

export const AI_MODEL = process.env.NEXUS_AI_MODEL || "claude-opus-5-5";

export type Effort = "low" | "medium" | "high" | "xhigh" | "max";

export function aiFakeMode(): boolean {
  return process.env.NEXUS_AI_FAKE === "1";
}

/** True when the server holds Anthropic credentials (or test mode is on). */
export function aiConfigured(): boolean {
  const e = process.env;
  return Boolean(
    aiFakeMode() ||
      e.ANTHROPIC_API_KEY ||
      e.ANTHROPIC_AUTH_TOKEN ||
      e.ANTHROPIC_PROFILE ||
      e.ANTHROPIC_FEDERATION_RULE_ID,
  );
}

export class AiError extends Error {
  constructor(
    message: string,
    readonly kind: "not_configured" | "refused" | "truncated" | "invalid" | "api",
  ) {
    super(message);
    this.name = "AiError";
  }
}

type ParseFn = (params: Record<string, unknown>) => Promise<{
  stop_reason: string | null;
  parsed_output?: unknown;
  model: string;
  usage: { input_tokens: number; output_tokens: number };
}>;

let client: Anthropic | null = null;
let override: ParseFn | null = null;

/** Tests: route calls to a stub instead of the API. */
export function setParseOverrideForTests(fn: ParseFn | null) {
  override = fn;
}

function parseFn(service: string): ParseFn {
  if (override) return override;
  if (aiFakeMode()) return (params) => fakeParse(service, params);
  client ??= new Anthropic({ timeout: 10 * 60 * 1000, maxRetries: 2 });
  const c = client;
  return (params) =>
    c.beta.messages.parse(params as unknown as Parameters<typeof c.beta.messages.parse>[0]) as ReturnType<ParseFn>;
}

export interface StructuredRequest<S extends z.ZodType> {
  ctx: Ctx;
  service: string;
  system: string;
  content: Anthropic.Beta.BetaContentBlockParam[];
  schema: S;
  effort: Effort;
  maxTokens?: number;
}

export async function runStructured<S extends z.ZodType>(req: StructuredRequest<S>): Promise<z.infer<S>> {
  if (!aiConfigured()) {
    throw new AiError(
      "AI is not configured on this server. Set ANTHROPIC_API_KEY and restart to enable Claude features.",
      "not_configured",
    );
  }
  const started = Date.now();
  const log = (status: "ok" | "error" | "refused", extra: { model?: string; usage?: { input_tokens: number; output_tokens: number }; error?: string }) =>
    recordAiRun(req.ctx, {
      service: req.service,
      model: extra.model ?? AI_MODEL,
      status,
      inputTokens: extra.usage?.input_tokens,
      outputTokens: extra.usage?.output_tokens,
      durationMs: Date.now() - started,
      error: extra.error,
    }).catch(() => undefined);

  let response: Awaited<ReturnType<ParseFn>>;
  try {
    response = await parseFn(req.service)({
      model: AI_MODEL,
      max_tokens: req.maxTokens ?? 16000,
      // Opt into server-side fallbacks so a policy decline on the primary model
      // is retried on the server-defined fallback chain within the same call.
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      output_config: { effort: req.effort, format: betaZodOutputFormat(req.schema) },
      system: req.system,
      messages: [{ role: "user", content: req.content }],
    });
  } catch (err) {
    const message = describeApiError(err);
    await log("error", { error: message });
    throw new AiError(message, "api");
  }

  if (response.stop_reason === "refusal") {
    await log("refused", { model: response.model, usage: response.usage });
    throw new AiError("Claude declined to process this request. Review the input and try again.", "refused");
  }
  if (response.stop_reason === "max_tokens") {
    await log("error", { model: response.model, usage: response.usage, error: "max_tokens" });
    throw new AiError("The response was too long and was cut off. Try a shorter document or fewer items.", "truncated");
  }
  const parsed = req.schema.safeParse(response.parsed_output);
  if (!parsed.success) {
    await log("error", { model: response.model, usage: response.usage, error: "invalid_output" });
    throw new AiError("Claude returned output that didn't match the expected format. Please retry.", "invalid");
  }
  await log("ok", { model: response.model, usage: response.usage });
  return parsed.data;
}

function describeApiError(err: unknown): string {
  if (err instanceof Anthropic.AuthenticationError) return "The Anthropic API key was rejected. Check ANTHROPIC_API_KEY.";
  if (err instanceof Anthropic.PermissionDeniedError) return "This API key doesn't have access to the configured model.";
  if (err instanceof Anthropic.RateLimitError) return "Claude is rate-limited right now. Wait a minute and retry.";
  if (err instanceof Anthropic.BadRequestError) return `Claude rejected the request: ${err.message}`;
  if (err instanceof Anthropic.APIConnectionError) return "Couldn't reach the Anthropic API. Check network access.";
  if (err instanceof Anthropic.APIError) return `Anthropic API error (${err.status ?? "unknown"}). Please retry.`;
  return "Unexpected error calling Claude.";
}
