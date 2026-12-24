# es-mx

A Mexican Spanish layer on top of any language model. `es-mx` is a working name.

**Status: planning.** There is no code to install yet. The plan is in [`docs/STATUS.md`](docs/STATUS.md).

It will do three things:

1. **Before:** build the instructions, with the register, the tone and the formats used in Mexico.
2. **During:** understand what people in Mexico write, such as "¿tiene algo pa'l jueves en la tarde?"
3. **After:** check the reply, and repair it or ask for another one before anyone reads it.

The checks will catch patterns, not meaning. A reply that passes can still be wrong.

## License

[MIT](LICENSE)
