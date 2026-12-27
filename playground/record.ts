// Records the GIF at the top of the README: someone types the first sentence of the first example of
// each mode, all fictional, and the marks appear. It needs Google Chrome and ffmpeg.
//
//   node playground/record.ts docs/playground.gif
import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { build } from "./build.ts";
import { serve } from "./serve.ts";
import { launch } from "./tests/chrome.ts";
import { examples } from "./text.ts";

/** Big enough for the two scenes to fit without moving the page. */
const SIZE = { width: 1200, height: 800 };
const WIDTH = 960;
/** A Tuesday. With the real date, each recording would say something else. */
const NOW = "2027-03-09T10:00";
const SCENES = ["check", "understand"] as const;

const out = process.argv[2];
if (!out) throw new Error("Say where to save it, as in: node playground/record.ts docs/playground.gif");

build();
const [site, chrome] = await Promise.all([serve(), launch()]);
const folder = mkdtempSync(join(tmpdir(), "es-mx-gif-"));
try {
  const page = await chrome.open(`${site.url}?lang=en`, SIZE);
  const frames: string[] = [];
  const frame = async (seconds: number) => {
    const file = `${String(frames.length / 2).padStart(4, "0")}.png`;
    writeFileSync(join(folder, file), await page.screenshot());
    frames.push(`file '${file}'`, `duration ${seconds}`);
  };
  await page.run(`(() => { const s = new CSSStyleSheet(); s.replaceSync('::-webkit-scrollbar { display: none }');
    document.adoptedStyleSheets = [s]; })()`);
  await page.run(`(() => { const n = document.querySelector('#now'); n.value = '${NOW}';
    n.dispatchEvent(new Event('input')); })()`);
  for (const mode of SCENES) {
    await page.run(
      `(() => { document.querySelector('#tab-${mode}').click(); document.querySelector('#clear').click(); })()`,
    );
    await frame(0.8);
    for (const letter of examples[mode][0].replace(/(?<=\.) .*/, "")) {
      await page.type(letter);
      await frame(letter === " " ? 0.09 : 0.06);
    }
    await frame(4.5);
    const fits = "scrollY === 0 && document.querySelector('#notes').getBoundingClientRect().bottom <= innerHeight";
    if (!(await page.run<boolean>(fits))) throw new Error(`"${mode}" does not fit in the picture. Make SIZE bigger.`);
  }
  if (page.problems.length > 0) throw new Error(page.problems.join("\n"));
  // The last frame goes twice, because ffmpeg ignores how long the last one takes.
  writeFileSync(join(folder, "frames.txt"), [...frames, frames.at(-2)].join("\n"));
  const colors = "split[a][b];[a]palettegen=max_colors=64:stats_mode=full[p];[b][p]paletteuse=dither=none";
  const input = ["-f", "concat", "-i", join(folder, "frames.txt")];
  const filter = `scale=${WIDTH}:-1:flags=lanczos,${colors}`;
  execFileSync("ffmpeg", ["-v", "error", "-y", ...input, "-vf", filter, "-fps_mode", "vfr", "-loop", "0", out], {
    stdio: "inherit",
  });
} finally {
  site.close();
  await chrome.close();
  rmSync(folder, { recursive: true, force: true });
}
