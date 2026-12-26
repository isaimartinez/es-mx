// For what is run as a user would run it, such as the example and the README: the package is the source and
// not the last build, and nothing reaches the network. Used with `node --import`.
// @ts-expect-error: the types are those of Node 20, and this only runs with the tests, on Node 24.
import { registerHooks } from "node:module";

/** @typedef {(specifier: string, context: object) => object} Next */

registerHooks({
  /** @param {string} specifier @param {object} context @param {Next} next */
  resolve: (specifier, context, next) => {
    const [, path] = /^@isaimartinez\/es-mx(\/.+)?$/.exec(specifier) ?? [];
    if (path === undefined && specifier !== "@isaimartinez/es-mx") return next(specifier, context);
    return next(new URL(`../src${path ?? "/index"}.ts`, import.meta.url).href, context);
  },
});

const claude = {
  ...{ id: "msg_test", type: "message", role: "assistant", model: "none", stop_reason: "end_turn" },
  ...{ content: [{ type: "text", text: "Con gusto." }], usage: { input_tokens: 1, output_tokens: 1 } },
};
const other = { choices: [{ message: { content: "Con gusto." }, finish_reason: "stop" }] };

/** @param {string | URL | Request} url */
globalThis.fetch = async (url) => {
  const answer = new URL(url instanceof Request ? url.url : url).hostname === "api.anthropic.com" ? claude : other;
  return new Response(JSON.stringify(answer), { headers: { "content-type": "application/json" } });
};
