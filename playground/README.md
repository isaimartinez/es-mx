# Playground

A page to try the library without installing it. It is online at [isaimartinez.github.io/es-mx](https://isaimartinez.github.io/es-mx/), and it has two modes, `check` and `understand`, and everything runs in the browser.

It uses the code of this repository and not the package on npm, which can be older.

## Run it

You need Node 24, because it runs TypeScript directly, and `npm ci` once.

```bash
node playground/serve.ts
```

It builds the page in `site/`, which is not in git, and serves it at `http://127.0.0.1:4173/`. With `?lang=en` it opens in English.

## Test it

```bash
node --test 'playground/tests/**/*.test.ts'
```

The tests of the page need Google Chrome. If it is not in the usual place, set `CHROME_PATH`. With `PLAYGROUND_SHOTS=some/folder`, each one leaves a screenshot there.

## Publish it

The job `pages` of [`ci.yml`](../.github/workflows/ci.yml) publishes `site/` on GitHub Pages after each merge to `main`, and only if every other job passes. That page can be ahead of the package on npm, and it says so.

## Record the GIF of the README

It needs [ffmpeg](https://ffmpeg.org) too. Record it again when the page changes how it looks:

```bash
node playground/record.ts docs/playground.gif
```

## Files

| File | What |
| --- | --- |
| `text.ts` | Every text that people read, in both languages, and the examples |
| `view.ts` | What the page says about a text, without the DOM |
| `clock.ts` | The reference date, in the time of Mexico City |
| `app.ts` | The page: it draws the marks, the notes and the bar |
| `index.html`, `styles.css` | The page has no texts of its own: `data-text` says which one goes where |
| `build.ts`, `serve.ts` | Build the page and serve it on this computer |
| `record.ts` | Records the GIF of the README, with the first examples of `text.ts` |
| `fonts/` | [Andada Pro](https://github.com/huertatipografica/Andada) and [Asap](https://github.com/Omnibus-Type/Asap), from [google/fonts](https://github.com/google/fonts) on 2026-12-26, unchanged, each with its OFL license |

## What it does not do

- **It does not check for invented facts.** The `ungrounded-*` rules need the real ones, and the page has no place to give them.
- **It does not call a model,** so there is no `reply`.
- With more than 3,000 characters it waits until you stop typing. The time that the library takes grows faster than the text: in Node, on the Mac where it was built, 10,000 characters took about 40 ms and 51,000 took 880 ms.
