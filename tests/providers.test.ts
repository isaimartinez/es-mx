// The transport is mocked: these tests see the request that each provider sends, and nothing reaches the network.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { type TestContext, test } from "node:test";
import Anthropic from "@anthropic-ai/sdk";
import { type AnthropicOptions, anthropic } from "../src/providers/anthropic.ts";
import { openaiCompatible } from "../src/providers/openai-compatible.ts";
import type { GenerateRequest } from "../src/providers/types.ts";

type Sent = { url: string; method: string | undefined; headers: Headers; body: unknown; signal: unknown };

/** A `fetch` that keeps each request and always answers the same. */
function transport(answer: unknown, status = 200) {
  const sent: Sent[] = [];
  const fake = async (url: string | URL | Request, init: RequestInit = {}) => {
    const { method, headers, body, signal } = init;
    sent.push({ url: String(url), method, headers: new Headers(headers), body: JSON.parse(String(body)), signal });
    const text = typeof answer === "string" ? answer : JSON.stringify(answer);
    return new Response(text, { status, headers: { "content-type": "application/json" } });
  };
  return { sent, fetch: fake };
}

const request: GenerateRequest = {
  system: "Responde en español de México.",
  messages: [
    { role: "user", content: "Hola" },
    { role: "assistant", content: "Buenas tardes." },
    { role: "user", content: "¿Hay lugar el jueves?" },
  ],
};

const claudeSays = (changes: object = {}) => ({
  id: "msg_test",
  type: "message",
  role: "assistant",
  model: "claude-haiku-5-5",
  content: [{ type: "text", text: "Sí hay lugar." }],
  stop_reason: "end_turn",
  usage: { input_tokens: 40, cache_creation_input_tokens: null, cache_read_input_tokens: null, output_tokens: 9 },
  ...changes,
});

function claude(answer: unknown, { status, ...options }: Partial<AnthropicOptions> & { status?: number } = {}) {
  const { sent, fetch } = transport(answer, status);
  const client = new Anthropic({ apiKey: "test-key", baseURL: "https://anthropic.test", maxRetries: 0, fetch });
  return { sent, provider: anthropic({ model: "claude-haiku-5-5", client, ...options }) };
}

test("anthropic sends the instructions apart from the conversation", async () => {
  const { sent, provider } = claude(claudeSays());
  await provider.generate(request);
  assert.equal(sent.length, 1);
  assert.equal(sent[0]?.url, "https://anthropic.test/v1/messages");
  assert.equal(sent[0]?.method?.toUpperCase(), "POST");
  assert.equal(sent[0]?.headers.get("authorization"), "Bearer test-key");
  assert.deepEqual(sent[0]?.body, {
    model: "claude-haiku-5-5",
    max_tokens: 16_000,
    system: request.system,
    messages: request.messages,
  });
});

test("anthropic sends the limit and the effort when they are given", async () => {
  const { sent, provider } = claude(claudeSays(), { maxTokens: 2000, effort: "low" });
  await provider.generate(request);
  const { max_tokens, output_config } = (sent[0]?.body ?? {}) as Record<string, unknown>;
  assert.deepEqual({ max_tokens, output_config }, { max_tokens: 2000, output_config: { effort: "low" } });
});

test("anthropic reads the text and not the thinking, and adds the cached tokens", async () => {
  const { provider } = claude(
    claudeSays({
      content: [
        { type: "thinking", thinking: "", signature: "x" },
        { type: "text", text: "Sí hay " },
        { type: "text", text: "lugar." },
      ],
      usage: { input_tokens: 40, cache_creation_input_tokens: 5, cache_read_input_tokens: 300, output_tokens: 9 },
    }),
  );
  assert.deepEqual(await provider.generate(request), {
    text: "Sí hay lugar.",
    stop: "complete",
    tokens: { input: 345, output: 9 },
  });
});

test("anthropic says why the model stopped", async () => {
  const cases = {
    end_turn: "complete",
    stop_sequence: "complete",
    max_tokens: "cut",
    model_context_window_exceeded: "cut",
    refusal: "refused",
  };
  for (const [stop_reason, expected] of Object.entries(cases)) {
    const { stop } = await claude(claudeSays({ stop_reason })).provider.generate(request);
    assert.equal(stop, expected, stop_reason);
  }
  const { text } = await claude(claudeSays({ content: [] })).provider.generate(request);
  assert.equal(text, "");
});

test("anthropic throws the error of the SDK as it is", async () => {
  const { provider } = claude(
    { type: "error", error: { type: "authentication_error", message: "no" } },
    { status: 401 },
  );
  await assert.rejects(provider.generate(request), Anthropic.AuthenticationError);
});

test("the default client of anthropic reads the key from the environment, and waits 60 seconds", async (t) => {
  const { sent, fetch } = transport(claudeSays());
  t.mock.method(globalThis, "fetch", fetch);
  const before = process.env.ANTHROPIC_API_KEY;
  t.after(() => {
    if (before === undefined) delete process.env.ANTHROPIC_API_KEY;
    else process.env.ANTHROPIC_API_KEY = before;
  });
  process.env.ANTHROPIC_API_KEY = "key-of-the-environment";
  await anthropic({ model: "claude-haiku-5-5" }).generate(request);
  assert.equal(sent[0]?.headers.get("authorization"), "Bearer key-of-the-environment");
  assert.equal(sent[0]?.headers.get("x-stainless-timeout"), "60");
});

const serverSays = (choice: object = {}, usage: unknown = { prompt_tokens: 40, completion_tokens: 9 }) => ({
  choices: [{ index: 0, message: { role: "assistant", content: "Sí hay lugar." }, finish_reason: "stop", ...choice }],
  usage,
});

function server(t: TestContext, answer: unknown, status?: number) {
  const { sent, fetch } = transport(answer, status);
  t.mock.method(globalThis, "fetch", fetch);
  return sent;
}

const local = { baseURL: "http://localhost:11434/v1", model: "qwen3:4b" };

test("openaiCompatible sends the instructions as the first message, and no key if there is none", async (t) => {
  const sent = server(t, serverSays());
  assert.deepEqual(await openaiCompatible(local).generate(request), {
    text: "Sí hay lugar.",
    stop: "complete",
    tokens: { input: 40, output: 9 },
  });
  assert.equal(sent.length, 1);
  assert.equal(sent[0]?.url, "http://localhost:11434/v1/chat/completions");
  assert.equal(sent[0]?.method, "POST");
  assert.equal(sent[0]?.headers.get("content-type"), "application/json");
  assert.equal(sent[0]?.headers.get("authorization"), null);
  assert.deepEqual(sent[0]?.body, {
    model: "qwen3:4b",
    messages: [{ role: "system", content: request.system }, ...request.messages],
  });
});

test("openaiCompatible sends the key and the rest of the body, which cannot change the conversation", async (t) => {
  const sent = server(t, serverSays());
  const body = { max_tokens: 500, reasoning_effort: "none", messages: [], model: "other" };
  await openaiCompatible({ ...local, baseURL: "https://models.test/v1/", apiKey: "test-key", body }).generate(request);
  assert.equal(sent[0]?.url, "https://models.test/v1/chat/completions");
  assert.equal(sent[0]?.headers.get("authorization"), "Bearer test-key");
  assert.deepEqual(sent[0]?.body, {
    max_tokens: 500,
    reasoning_effort: "none",
    model: "qwen3:4b",
    messages: [{ role: "system", content: request.system }, ...request.messages],
  });
});

test("openaiCompatible reads a reply that was cut, refused or empty", async (t) => {
  const cases: [choice: object, text: string, stop: string][] = [
    [{ finish_reason: "length" }, "Sí hay lugar.", "cut"],
    [{ finish_reason: "content_filter" }, "Sí hay lugar.", "refused"],
    [{ message: { content: null, refusal: "No puedo ayudar." } }, "No puedo ayudar.", "refused"],
    [{ message: { content: null } }, "", "complete"],
    [{ finish_reason: null }, "Sí hay lugar.", "complete"],
  ];
  for (const [choice, text, stop] of cases) {
    server(t, serverSays(choice));
    const generated = await openaiCompatible(local).generate(request);
    assert.deepEqual([generated.text, generated.stop], [text, stop]);
    t.mock.restoreAll();
  }
});

test("openaiCompatible gives null, and not zero, when the server does not count tokens", async (t) => {
  for (const usage of [undefined, null, {}, { completion_tokens: 9 }]) {
    server(t, { ...serverSays(), usage });
    assert.equal((await openaiCompatible(local).generate(request)).tokens, null);
    t.mock.restoreAll();
  }
});

test("openaiCompatible throws on an error, and on an answer with no message", async (t) => {
  server(t, "model not found", 404);
  await assert.rejects(openaiCompatible(local).generate(request), /answered 404: model not found/);
  t.mock.restoreAll();
  for (const answer of [{}, { choices: [] }, { choices: [{}] }]) {
    server(t, answer);
    await assert.rejects(openaiCompatible(local).generate(request), /no message/);
    t.mock.restoreAll();
  }
});

test("openaiCompatible gives up after timeoutMs", async (t) => {
  t.mock.method(globalThis, "fetch", (_: string, { signal }: { signal: AbortSignal }) => {
    return new Promise((_resolve, reject) => {
      // Without a signal this would wait forever, so the test also has a limit.
      const limit = setTimeout(() => reject(new Error("no timeout")), 2000);
      signal.addEventListener("abort", () => {
        clearTimeout(limit);
        reject(signal.reason);
      });
    });
  });
  await assert.rejects(openaiCompatible({ ...local, timeoutMs: 20 }).generate(request), { name: "TimeoutError" });
});

test("only the provider of Anthropic loads its SDK", () => {
  const load = (path: string) =>
    spawnSync(
      process.execPath,
      [
        "--input-type=module",
        "--eval",
        `import { registerHooks } from "node:module";
        registerHooks({ resolve(name, context, next) {
          if (name.startsWith("@anthropic-ai/")) throw new Error("the SDK was loaded");
          return next(name, context);
        } });
        await import(${JSON.stringify(new URL(path, import.meta.url).href)});`,
      ],
      { encoding: "utf8" },
    );
  assert.equal(load("../src/index.ts").status, 0);
  assert.equal(load("../src/providers/openai-compatible.ts").status, 0);
  assert.match(load("../src/providers/anthropic.ts").stderr, /the SDK was loaded/);
});
