/** One turn of the conversation. "system" is what the app tells the model, such as who it works for. */
export type Message = { role: "system" | "user" | "assistant"; content: string };

export type Tokens = { input: number; output: number };

export type GenerateRequest = {
  /** Everything the model should know before the conversation. */
  system: string;
  messages: readonly { role: "user" | "assistant"; content: string }[];
};

export type Generated = {
  text: string;
  /** "cut" is a text that reached a token limit, and "refused" a model that declined to answer. */
  stop: "complete" | "cut" | "refused";
  /** `null` when the provider does not say. */
  tokens: Tokens | null;
};

/** What `reply` needs from a model. Anything with this shape works. It throws if there is no answer at all. */
export type Provider = { generate: (request: GenerateRequest) => Promise<Generated> };
