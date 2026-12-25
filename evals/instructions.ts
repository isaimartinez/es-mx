// Which instructions a run had, so that the replies of two versions of them are never mixed.
import { createHash } from "node:crypto";
import { instructions, repair } from "../src/data/replies.ts";
import { buildInstructions } from "../src/reply/instructions.ts";

export type Instructions = {
  /** It goes in the name of the files. */
  name: string;
  /** Of the texts, so that a change in them without a new name is seen. */
  sha256: string;
};

/**
 * The name of the ones in `src/data/replies.ts`. Change it when they change, and the next run starts again.
 * "quoted-examples" are the ones of phase 4: they had pieces of a reply between «», and the model copied them.
 */
const NAME = "described-rules";

/** The functions count by their code, so a new format of the file gives another one too. */
export const fingerprintOf = (texts: { instructions: object; repair: object }) =>
  createHash("sha256")
    .update(JSON.stringify(texts, (_, value: unknown) => (typeof value === "function" ? String(value) : value)))
    .update(String(buildInstructions))
    .digest("hex");

export const currentInstructions = (): Instructions => ({
  name: NAME,
  sha256: fingerprintOf({ instructions, repair }),
});
