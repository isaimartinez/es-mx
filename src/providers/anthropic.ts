import Anthropic from "@anthropic-ai/sdk";
import type { Generated, Provider } from "./types.ts";

export type AnthropicOptions = {
  model: string;
  /** Thinking counts too, so a low limit can leave no room for the reply. The default is 16,000. */
  maxTokens?: number;
  /** How much the model works on each reply. Without it, the default of the model. */
  effort?: "low" | "medium" | "high" | "xhigh" | "max";
  /** For other keys, timeouts or platforms. The default reads ANTHROPIC_API_KEY and waits 60 seconds per try. */
  client?: Pick<Anthropic, "messages">;
};

const stopOf = (reason: Anthropic.StopReason | null): Generated["stop"] => {
  if (reason === "max_tokens" || reason === "model_context_window_exceeded") return "cut";
  return reason === "refusal" ? "refused" : "complete";
};

export function anthropic({
  model,
  maxTokens = 16_000,
  effort,
  client = new Anthropic({ timeout: 60_000 }),
}: AnthropicOptions): Provider {
  return {
    generate: async ({ system, messages }) => {
      const { content, stop_reason, usage } = await client.messages.create({
        model,
        max_tokens: maxTokens,
        system,
        messages: messages.map(({ role, content }) => ({ role, content })),
        ...(effort === undefined ? {} : { output_config: { effort } }),
      });
      return {
        // The first block can be thinking, so blocks are read by type and never by position.
        text: content.map((block) => (block.type === "text" ? block.text : "")).join(""),
        stop: stopOf(stop_reason),
        tokens: {
          input: usage.input_tokens + (usage.cache_creation_input_tokens ?? 0) + (usage.cache_read_input_tokens ?? 0),
          output: usage.output_tokens,
        },
      };
    },
  };
}
