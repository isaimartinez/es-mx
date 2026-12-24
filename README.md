# es-mx

A Mexican Spanish layer on top of any language model.

**Status: in progress.** Only the checks work, and nothing is published on npm yet. The plan is in [`docs/STATUS.md`](docs/STATUS.md).

It will do three things:

1. **Before:** build the instructions, with the register, the tone and the formats used in Mexico.
2. **During:** understand what people in Mexico write, such as "¿tiene algo pa'l jueves en la tarde?"
3. **After:** check the reply, and repair it or ask for another one before anyone reads it.

The checks catch patterns, not meaning. A reply that passes can still be wrong. The 18 rules, with what they miss, are in [`docs/rules.md`](docs/rules.md).

## Try the checks

With Node 24, from a clone of this repository:

```bash
npm install
npm run build
npx es-mx check "Vale, os confirmo la cita."
npx es-mx check --file reply.txt --register usted
```

From code:

```ts
import { createLayer } from "es-mx";

const layer = createLayer({ register: "usted" });
layer.check("Le ofrezco el jueves a las 11:15.", { facts: { openings: ["2027-03-11T10:00"] } });
// [{ rule: "ungrounded-number", severity: "warning", span: { start: 27, end: 32 }, message }]
```

## License

[MIT](LICENSE)
