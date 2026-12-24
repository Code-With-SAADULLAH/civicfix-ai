import { createServer, type Server } from "node:http";
import { afterAll, beforeAll, expect, it } from "vitest";
import { CATEGORIES } from "@/lib/catalog";

/**
 * Exercises the real Anthropic SDK against a local stand-in server. This proves the request
 * we build and how we handle answers; it does not measure the quality of the live model.
 */
let server: Server;
let reply: { status: number; body: unknown };
let seen: { path?: string; beta?: string; body?: Record<string, never> } = {};

const message = (value: unknown, stop_reason = "end_turn") => ({
  id: "msg_1", type: "message", role: "assistant", model: "claude-opus-5-6", stop_reason,
  content: [{ type: "text", text: JSON.stringify(value) }],
  usage: { input_tokens: 1, output_tokens: 1 },
});
const answer = {
  category_id: "drainage", priority: "critical", confidence: 1.4, title: "کھلا مین ہول",
  summary_en: "An uncovered manhole beside a market.", reasoning: "The photo shows an open manhole.",
  language: "ur", image_matches_text: true,
};

beforeAll(async () => {
  server = createServer((req, res) => {
    let raw = "";
    req.on("data", (d) => (raw += d)).on("end", () => {
      seen = { path: req.url, beta: String(req.headers["anthropic-beta"]), body: JSON.parse(raw) };
      res.writeHead(reply.status, { "content-type": "application/json" }).end(JSON.stringify(reply.body));
    });
  });
  await new Promise<void>((r) => server.listen(0, "127.0.0.1", r));
  process.env.ANTHROPIC_BASE_URL = `http://127.0.0.1:${(server.address() as { port: number }).port}`;
  process.env.ANTHROPIC_API_KEY = "test-key";
});
afterAll(() => void server.close());

it("sends the photo and text, and maps the structured answer", async () => {
  reply = { status: 200, body: message(answer) };
  const { analyzeComplaint } = await import("@/lib/ai");
  const image = { bytes: Buffer.from("fake"), type: "image/jpeg" as const };
  const { analysis, degraded } = await analyzeComplaint("بازار میں کھلا مین ہول ہے", image, CATEGORIES);

  expect(degraded).toBe(false);
  expect(analysis).toMatchObject({
    source: "claude", categoryId: "drainage", priority: "critical", confidence: 1, imageAnalyzed: true, imageMatchesText: true,
  });
  expect(seen.path).toMatch(/^\/v1\/messages/);
  expect(seen.beta).toContain("server-side-fallback-2026-07-01");
  const body = JSON.stringify(seen.body);
  expect(seen.body).toMatchObject({ model: "claude-opus-5-6", fallbacks: "default", output_config: { effort: "low" } });
  expect(body).toContain(image.bytes.toString("base64"));
  expect(body).toContain("کھلا مین ہول");
  expect(body).toContain('"encroachment"');
});

it.each([
  ["an API error", 400, { type: "error", error: { type: "invalid_request_error", message: "bad" } }],
  ["a refusal", 200, message({}, "refusal")],
  ["output that misses the schema", 200, message({ category_id: "spaceships" }, "schema_enforcement_failed")],
])("falls back to the built-in rules after %s", async (_name, status, body) => {
  reply = { status, body };
  const { analyzeComplaint } = await import("@/lib/ai");
  const { analysis, degraded } = await analyzeComplaint("Garbage everywhere", null, CATEGORIES);
  expect(degraded).toBe(true);
  expect(analysis).toMatchObject({ source: "rules", categoryId: "waste" });
});
