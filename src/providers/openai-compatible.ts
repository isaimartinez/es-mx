import type { Generated, Provider } from "./types.ts";

export type OpenAICompatibleOptions = {
  /** With its version, as in "http://localhost:11434/v1". */
  baseURL: string;
  model: string;
  /** Local servers do not need one. */
  apiKey?: string;
  /** For the whole call. The default is 60 seconds, and there are no retries. */
  timeoutMs?: number;
  /** Anything else for the body of the request. Servers do not agree on names, such as the one of the token limit. */
  body?: Readonly<Record<string, unknown>>;
};

/** What is read from the answer. Every part can be missing, because each server fills in its own. */
type Completion = {
  choices?: { message?: { content?: string | null; refusal?: string | null }; finish_reason?: string | null }[];
  usage?: { prompt_tokens?: number; completion_tokens?: number } | null;
};

function read({ choices, usage }: Completion): Generated {
  const choice = choices?.[0];
  if (!choice?.message) throw new Error("The server answered with no message");
  const { content, refusal } = choice.message;
  const input = usage?.prompt_tokens;
  const output = usage?.completion_tokens;
  const refused = Boolean(refusal) || choice.finish_reason === "content_filter";
  return {
    text: content || refusal || "",
    stop: refused ? "refused" : choice.finish_reason === "length" ? "cut" : "complete",
    tokens: input === undefined || output === undefined ? null : { input, output },
  };
}

/** For any server with the chat completions of OpenAI, such as Ollama, LM Studio or vLLM. */
export function openaiCompatible({
  baseURL,
  model,
  apiKey,
  timeoutMs = 60_000,
  body = {},
}: OpenAICompatibleOptions): Provider {
  const url = `${baseURL.replace(/\/+$/, "")}/chat/completions`;
  return {
    generate: async ({ system, messages }) => {
      const response = await fetch(url, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          ...(apiKey === undefined ? {} : { authorization: `Bearer ${apiKey}` }),
        },
        body: JSON.stringify({ ...body, model, messages: [{ role: "system", content: system }, ...messages] }),
        signal: AbortSignal.timeout(timeoutMs),
      });
      if (!response.ok)
        throw new Error(`The server answered ${response.status}: ${(await response.text()).slice(0, 300)}`);
      return read((await response.json()) as Completion);
    },
  };
}
