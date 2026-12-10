import { afterEach, beforeAll, describe, expect, it } from "vitest";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { AiError, setParseOverrideForTests } from "./client";
import { abstractLease, narrateComparison } from "./services";
import { LeaseAbstractSchema, FinancialNarrativeSchema } from "./schemas";
import { signUp } from "@/lib/dal/accounts";
import { recentAiRuns } from "@/lib/dal/audit";
import type { Ctx } from "@/lib/auth/roles";

let ctx: Ctx;
const narrative = { headline: "A wins", narrative: ["p1"], key_takeaways: ["t"], caveats: ["c"] };

beforeAll(async () => {
  process.env.PGLITE_DIR = "memory://";
  process.env.ANTHROPIC_API_KEY ??= "test-key-not-used";
  const { org, user } = await signUp({ orgName: "AI Co", name: "Ann", email: "ann@ai.test", password: "long-enough-pw" });
  ctx = { orgId: org.id, userId: user.id, role: "admin" };
});

afterEach(() => setParseOverrideForTests(null));

describe("runStructured", () => {
  it("sends the model, effort, fallbacks, schema and PDF document block", async () => {
    let seen: Record<string, unknown> = {};
    setParseOverrideForTests(async (params) => {
      seen = params;
      return { stop_reason: "end_turn", parsed_output: null, model: "claude-opus-5-5", usage: { input_tokens: 1, output_tokens: 1 } };
    });
    await expect(abstractLease(ctx, Buffer.from("%PDF-1.4"), "lease.pdf")).rejects.toBeInstanceOf(AiError);
    expect(seen.model).toBe("claude-opus-5-5");
    expect(seen.fallbacks).toBe("default");
    expect(seen.betas).toEqual(["server-side-fallback-2026-07-01"]);
    const oc = seen.output_config as { effort: string; format: { type: string } };
    expect(oc.effort).toBe("high");
    expect(oc.format.type).toBe("json_schema");
    const content = (seen.messages as { content: { type: string; source?: { media_type: string } }[] }[])[0].content;
    expect(content[0].type).toBe("document");
    expect(content[0].source?.media_type).toBe("application/pdf");
    expect(seen).not.toHaveProperty("temperature");
    expect(seen).not.toHaveProperty("thinking");
  });

  it("returns validated output and logs the run", async () => {
    setParseOverrideForTests(async () => ({
      stop_reason: "end_turn",
      parsed_output: narrative,
      model: "claude-opus-5-5",
      usage: { input_tokens: 120, output_tokens: 80 },
    }));
    expect(await narrateComparison(ctx, {})).toEqual(narrative);
    const runs = await recentAiRuns(ctx);
    expect(runs[0]).toMatchObject({ service: "financial-narrative", status: "ok", inputTokens: 120, outputTokens: 80 });
  });

  it("maps refusals and truncation to friendly errors", async () => {
    setParseOverrideForTests(async () => ({ stop_reason: "refusal", model: "m", usage: { input_tokens: 1, output_tokens: 0 } }));
    await expect(narrateComparison(ctx, {})).rejects.toMatchObject({ kind: "refused" });
    setParseOverrideForTests(async () => ({ stop_reason: "max_tokens", model: "m", usage: { input_tokens: 1, output_tokens: 0 } }));
    await expect(narrateComparison(ctx, {})).rejects.toMatchObject({ kind: "truncated" });
    expect((await recentAiRuns(ctx))[0].status).toBe("error");
  });

  it("wraps transport errors", async () => {
    setParseOverrideForTests(async () => {
      throw new Error("boom");
    });
    await expect(narrateComparison(ctx, {})).rejects.toMatchObject({ kind: "api" });
  });
});

describe("output schemas", () => {
  it("compile to strict JSON schemas", () => {
    for (const schema of [LeaseAbstractSchema, FinancialNarrativeSchema]) {
      const fmt = betaZodOutputFormat(schema) as unknown as { schema: { additionalProperties?: boolean; type: string } };
      expect(fmt.schema.type).toBe("object");
      expect(fmt.schema.additionalProperties).toBe(false);
    }
  });
});
