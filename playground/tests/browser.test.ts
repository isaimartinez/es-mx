// The built page, in a real Chrome. It needs nothing from outside of this computer.
import assert from "node:assert/strict";
import { mkdirSync, writeFileSync } from "node:fs";
import { after, before, describe, test } from "node:test";
import { build } from "../build.ts";
import { serve } from "../serve.ts";
import { launch, type Page } from "./chrome.ts";

const PHONE = { width: 375, height: 812 };
const DESKTOP = { width: 1280, height: 900 };
const LONG =
  "Vale, os confirmo la cita. Puede aparcar en la entrada, y traiga sus estudios anteriores si los tiene. ".repeat(6);
const SHOTS = process.env.PLAYGROUND_SHOTS;

let site: Awaited<ReturnType<typeof serve>>;
let chrome: Awaited<ReturnType<typeof launch>>;

before(async () => {
  build();
  [site, chrome] = await Promise.all([serve(), launch()]);
});
after(async () => {
  site?.close();
  await chrome?.close();
});

const summary = (page: Page) => page.run<string>("document.querySelector('#summary').textContent");
const click = (page: Page, selector: string) => page.run(`document.querySelector(${JSON.stringify(selector)}).click()`);
const value = (page: Page) => page.run<string>("document.querySelector('#text').value");
const write = (page: Page, text: string) =>
  page.run(`(() => { const t = document.querySelector('#text'); t.value = ${JSON.stringify(text)};
    t.dispatchEvent(new Event('input', { bubbles: true })); return new Promise((r) => setTimeout(r, 400)); })()`);

/** Opens the page, runs the test and fails if the browser complained about anything. */
const inPage = (
  name: string,
  size: { width: number; height: number },
  body: (page: Page) => Promise<void>,
  query = "",
) =>
  test(name, async () => {
    const page = await chrome.open(site.url + query, size);
    try {
      await body(page);
      assert.deepEqual(page.problems, []);
      if (SHOTS) {
        mkdirSync(SHOTS, { recursive: true });
        writeFileSync(`${SHOTS}/${name.replaceAll(/\W+/g, "-")}.png`, await page.screenshot());
      }
    } finally {
      await page.close();
    }
  });

/** Where the marks are, and where the same words are in the textarea, read from the page itself. */
const MARKS = `(() => {
  const area = document.querySelector('#text');
  const copy = document.querySelector('#copy');
  const box = (e) => { const { left, top, width, height } = e.getBoundingClientRect(); return [left, top, width, height].map(Math.round); };
  return {
    sameBox: JSON.stringify(box(area)) === JSON.stringify(box(copy)),
    hidden: area.scrollHeight - area.clientHeight,
    marks: [...document.querySelectorAll('.mark')].map((m) => ({ note: Number(m.dataset.note), box: box(m) })),
    // Whatever moves the words of one has to move the words of the other.
    different: [...getComputedStyle(area)]
      .filter((name) => /^(font|padding|border-.*width|text-(?!decoration|emphasis)|white|word|letter|line|tab|hyphen|direction|writing|overflow-wrap|box-sizing)/.test(name))
      .filter((name) => getComputedStyle(area).getPropertyValue(name) !== getComputedStyle(copy).getPropertyValue(name)),
    // Where "31 de" ends on the phone, without the space after it.
    dateEnds: (() => { const at = copy.firstChild.data.indexOf('31 de') + 5; const r = document.createRange(); r.setStart(copy.firstChild, at - 1); r.setEnd(copy.firstChild, at); return Math.round(r.getBoundingClientRect().right); })(),
    image: getComputedStyle(document.querySelector('.mark'), '::after').backgroundImage.slice(0, 20),
  };
})()`;
type Marks = {
  different: string[];
  dateEnds: number;
  sameBox: boolean;
  hidden: number;
  marks: { note: number; box: number[] }[];
  image: string;
};

// Several pages at once, each with its own storage. One after the other they take most of a minute.
describe("the page", { concurrency: 6 }, () => {
  for (const [name, size] of [
    ["phone", PHONE],
    ["desktop", DESKTOP],
  ] as const) {
    inPage(`${name}: it opens with an example already marked`, size, async (page) => {
      assert.equal(await summary(page), "3 errores y 1 aviso");
      assert.equal(await page.run("document.querySelectorAll('#notes li').length"), 4);
      const { sameBox, different, dateEnds, hidden, marks, image } = await page.run<Marks>(MARKS);
      assert.deepEqual(different, []);
      assert.ok(sameBox, "the copy and the textarea are not in the same place");
      assert.ok(hidden <= 0, `${hidden}px of the text cannot be seen`);
      assert.deepEqual([...new Set(marks.map(({ note }) => note))], [0, 1, 2, 3]);
      // On the phone the date breaks after "31 de", and the space that is left there has no mark.
      const date = marks.filter(({ note }) => note === 2).map(({ box: [left = 0, , width = 0] }) => left + width);
      assert.equal(date.length, size === PHONE ? 2 : 1);
      if (size === PHONE) assert.ok(Math.abs((date[0] ?? 0) - dateEnds) <= 1, `${date[0]} is not ${dateEnds}`);
      assert.ok(marks.every(({ box: [, , width = 0] }) => width > 10));
      assert.match(image, /^url\("data:image\/svg/);
    });

    for (const [state, text] of [
      ["short", "Vale, os confirmo la cita."],
      ["long", LONG],
    ] as const)
      for (const mode of ["check", "understand"])
        inPage(`${name}: nothing is wider than the screen, ${mode} ${state}`, size, async (page) => {
          // On Linux and Windows the scrollbar of a computer takes some of the width, and on a Mac it does not.
          if (size === DESKTOP)
            await page.run(`(() => { const s = new CSSStyleSheet(); s.replaceSync('::-webkit-scrollbar { width: 15px }');
              document.adoptedStyleSheets = [s]; })()`);
          await click(page, `#tab-${mode}`);
          await write(page, text);
          const wide = await page.run<string[]>(
            `[...document.querySelectorAll('body *')].filter((e) => !e.closest('.only-read') && e.getBoundingClientRect().right > document.documentElement.clientWidth + 0.5).map((e) => e.outerHTML.slice(0, 80))`,
          );
          assert.deepEqual(wide, []);
          const { scrollWidth, clientWidth } = await page.run<{ scrollWidth: number; clientWidth: number }>(
            "(({ scrollWidth, clientWidth }) => ({ scrollWidth, clientWidth }))(document.documentElement)",
          );
          assert.equal(clientWidth, size === DESKTOP ? size.width - 15 : size.width);
          assert.equal(scrollWidth, clientWidth);
        });
  }

  inPage("everything that can be touched is big enough", PHONE, async (page) => {
    for (const mode of ["check", "understand"]) {
      await click(page, `#tab-${mode}`);
      const small = await page.run<string[]>(
        `[...document.querySelectorAll('button, input:not([type=radio]), .choices label, footer a')].filter((e) => e.offsetParent && e.getBoundingClientRect().height < 44).map((e) => e.outerHTML.slice(0, 80))`,
      );
      assert.deepEqual(small, []);
    }
  });

  inPage("nothing is asked for outside of the page, or kept", PHONE, async (page) => {
    await write(page, "Vale, esto es privado.");
    await click(page, "#tab-understand");
    await click(page, "[data-language=en]");
    assert.deepEqual(
      page.requests.filter((url) => !url.startsWith(site.url) && !url.startsWith("data:")),
      [],
    );
    assert.deepEqual(
      page.requests.filter((url) => /privado|Vale/.test(url)),
      [],
    );
    const kept = "JSON.stringify([localStorage.length, sessionStorage.length, document.cookie, location.search])";
    assert.equal(await page.run(kept), '[0,0,"","?lang=en"]');
  });

  test("it works inside a folder, as on GitHub Pages", async () => {
    const inFolder = await serve(0, "/es-mx/");
    const page = await chrome.open(`${inFolder.url}?lang=en`, PHONE);
    try {
      assert.equal(await summary(page), "3 errors and 1 warning");
      assert.equal(await page.run("[...document.fonts].filter(({ status }) => status === 'loaded').length"), 2);
      await click(page, "[data-language=es]");
      assert.equal(await page.run("location.pathname + location.search"), "/es-mx/");
      assert.deepEqual(
        page.requests.filter((url) => !url.startsWith(inFolder.url) && !url.startsWith("data:")),
        [],
      );
      assert.deepEqual(page.problems, []);
    } finally {
      await page.close();
      inFolder.close();
    }
  });

  test("the browser refuses to send anything", async () => {
    const page = await chrome.open(site.url, PHONE);
    try {
      assert.equal(await page.run("fetch('/').then(() => 'sent', () => 'refused')"), "refused");
    } finally {
      await page.close();
    }
  });

  inPage("empty", PHONE, async (page) => {
    await click(page, "#clear");
    assert.equal(await summary(page), "Todavía no hay texto");
    assert.equal(await page.run("document.activeElement.id"), "text");
    assert.equal(await page.run("document.querySelectorAll('.mark').length"), 0);
    assert.equal(await page.run("getComputedStyle(document.querySelector('#clear')).display"), "none");
  });

  inPage("no findings", PHONE, async (page) => {
    await write(page, "Su cita quedó lista para el jueves. Puede pagar con tarjeta.");
    assert.equal(await summary(page), "Sin hallazgos");
    assert.match(await page.run("document.querySelector('#detail').textContent"), /no dice que el texto esté bien/);
  });

  inPage("only warnings", PHONE, async (page) => {
    await write(page, "Puede aparcar en la entrada y abrir el enlace en su ordenador.");
    assert.equal(await summary(page), "2 avisos, ningún error");
    assert.equal(await page.run("document.querySelectorAll('.mark.error').length"), 0);
  });

  inPage("a long text has a bar that goes through the findings", PHONE, async (page) => {
    assert.equal(await page.run("document.querySelector('#bar').hidden"), true);
    await write(page, LONG);
    const position = () => page.run<string>("document.querySelector('#position').textContent");
    assert.equal(await position(), "Hallazgo 1 de 18");
    await click(page, "#previous");
    assert.equal(await position(), "Hallazgo 18 de 18");
    const inView = `(() => { const { top, bottom } = document.querySelector('.mark.current').getBoundingClientRect(); return top >= 0 && bottom <= document.querySelector('#bar').getBoundingClientRect().top; })()`;
    assert.equal(await page.run(inView), true, "the bar covers the finding, or it is out of the screen");
    await click(page, "#next");
    assert.equal(await position(), "Hallazgo 1 de 18");
    assert.equal((await page.run<Marks>(MARKS)).hidden <= 0, true);
  });

  inPage("while a very long text waits, there are no marks under the wrong words", DESKTOP, async (page) => {
    const count = "document.querySelectorAll('.mark').length";
    const now = (text: string) =>
      page.run<number>(`(() => { const t = document.querySelector('#text'); t.value = ${JSON.stringify(text)};
      t.dispatchEvent(new Event('input', { bubbles: true })); return ${count}; })()`);
    const longer = "Vale, os confirmo la cita. ".repeat(120);
    assert.equal(await now(longer), 0);
    await page.run("new Promise((r) => setTimeout(r, 600))");
    assert.ok((await page.run<number>(count)) >= 240);
    assert.equal(await now(`Buenas tardes. ${longer}`), 0);
    await page.run("new Promise((r) => setTimeout(r, 600))");
    assert.ok((await page.run<number>(count)) >= 240);
  });

  inPage("a text with too many findings lists the first ones", DESKTOP, async (page) => {
    await write(page, "Vale, os confirmo la cita. ".repeat(80));
    assert.equal(await summary(page), "160 errores");
    assert.equal(await page.run("document.querySelectorAll('#notes li').length"), 100);
    assert.match(await page.run("document.querySelector('#more').textContent"), /los primeros 100 de 160/);
    assert.equal(
      await page.run("new Set([...document.querySelectorAll('.mark')].map((m) => m.dataset.note)).size"),
      160,
    );
  });

  inPage("what is typed is text, never part of the page", PHONE, async (page) => {
    await write(page, "Vale, <img src=x onerror=alert(1)> os confirmo.");
    assert.equal(await page.run("document.querySelectorAll('main img').length"), 0);
    assert.equal(await summary(page), "2 errores");
  });

  inPage("the register changes the findings", PHONE, async (page) => {
    await write(page, "Te esperamos el jueves.");
    assert.equal(await summary(page), "Sin hallazgos");
    await click(page, "input[value=usted]");
    assert.equal(await summary(page), "1 error");
    assert.equal(await page.run("document.querySelector('#register-hint').hidden"), true);
  });

  inPage("understand reads from the date that it shows", DESKTOP, async (page) => {
    await click(page, "#tab-understand");
    const now = await page.run<string>("document.querySelector('#now').value");
    const inMexico = new Date(Date.now() - 6 * 3_600_000).toISOString().slice(0, 13);
    assert.equal(now.slice(0, 13), inMexico);
    await write(page, "¿tiene algo pa'l jueves en la tarde?");
    const setDate = (date: string) =>
      page.run(
        `(() => { const n = document.querySelector('#now'); n.value = '${date}'; n.dispatchEvent(new Event('input')); })()`,
      );
    const reading = () => page.run<string>("document.querySelector('#notes li p').textContent");
    await setDate("2027-03-09T10:00");
    assert.equal(await reading(), "Jueves 11 de marzo de 2027, de 12:00 a 19:00");
    await setDate("2027-03-16T10:00");
    assert.equal(await reading(), "Jueves 18 de marzo de 2027, de 12:00 a 19:00");
    // Half a date changes nothing, and the last one comes back.
    await setDate("");
    assert.equal(await reading(), "Jueves 18 de marzo de 2027, de 12:00 a 19:00");
    await page.run("document.querySelector('#now').dispatchEvent(new Event('blur'))");
    assert.equal(await page.run("document.querySelector('#now').value"), "2027-03-16T10:00");
    await setDate("2027-03-09T10:00");
  });

  inPage("each mode keeps its text", PHONE, async (page) => {
    await write(page, "Os espero.");
    await click(page, "#tab-understand");
    assert.match(await value(page), /500 varos$/);
    await click(page, "#tab-check");
    assert.equal(await value(page), "Os espero.");
  });

  inPage("the examples can be touched", PHONE, async (page) => {
    await click(page, "#examples li:nth-child(2) button");
    assert.equal(await value(page), "Su cita es el 31 de febrero.");
    assert.equal(await summary(page), "1 error");
    await click(page, "#other-example");
    assert.equal(await value(page), "Su cita quedó lista, te esperamos el jueves.");
  });

  inPage(
    "English, and what stays in Spanish says so",
    PHONE,
    async (page) => {
      assert.equal(await page.run("document.documentElement.lang"), "en");
      assert.equal(await summary(page), "3 errors and 1 warning");
      assert.equal(await page.run("document.querySelector('#notes li .quote').lang"), "es-MX");
      const left = await page.run<string[]>(
        `[...document.querySelectorAll('body *')].filter((e) => !e.closest('[lang^=es], noscript') && e.children.length === 0 && /[áéíóúñ¿¡«]/.test(e.textContent)).map((e) => e.textContent)`,
      );
      // The labels of the two registers are the Spanish words, and the hint explains them.
      assert.deepEqual(left, [
        "Tú",
        "Automatic only checks that the reply does not mix tú (informal) and usted (formal).",
      ]);
    },
    "?lang=en",
  );

  inPage("the keyboard reaches everything, and it can be seen where it is", DESKTOP, async (page) => {
    const visited: string[] = [];
    for (let i = 0; i < 30; i++) {
      await page.press("Tab", "Tab", 9);
      const here = await page.run<{ name: string; outline: boolean } | null>(`(() => {
      const e = document.activeElement;
      if (!e || e === document.body) return null;
      const shown = e.id === 'text' ? e.closest('.sheet') : e.type === 'radio' ? e.nextElementSibling : e;
      const style = getComputedStyle(shown);
      return { name: e.id || e.dataset.language || e.value || e.className || e.textContent, outline: style.outlineStyle === 'solid' && parseFloat(style.outlineWidth) >= 3 };
    })()`);
      if (!here) break;
      assert.ok(here.outline, `the focus on ${here.name} cannot be seen`);
      visited.push(here.name);
    }
    assert.deepEqual(visited, [
      "es",
      "en",
      "tab-check",
      "auto",
      "text",
      "other-example",
      "clear",
      ...Array(4).fill("fragment"),
      "Vale, os confirmo la cita.",
      "Su cita es el 31 de febrero.",
      "Su cita quedó lista, te esperamos el jueves.",
      "Código en GitHub",
      "Todas las reglas",
    ]);
  });

  inPage("the keyboard works the tabs, the register and the text", DESKTOP, async (page) => {
    await page.run("document.querySelector('#tab-check').focus()");
    await page.press("ArrowRight", "ArrowRight", 39);
    assert.equal(await page.run("document.activeElement.id"), "tab-understand");
    assert.equal(await page.run("document.querySelector('#when').hidden"), false);
    await page.press("ArrowLeft", "ArrowLeft", 37);
    await page.press("Tab", "Tab", 9);
    await page.press("ArrowRight", "ArrowRight", 39);
    assert.equal(await page.run("document.querySelector('input:checked').value"), "tu");
    await page.press("Tab", "Tab", 9);
    await page.run("document.activeElement.select()");
    await page.type("Os espero mañana.");
    assert.equal(await summary(page), "1 error");
    await page.press("Tab", "Tab", 9);
    await page.press("Enter", "Enter", 13);
    assert.equal(await value(page), "Vale, os confirmo la cita para el 31 de febrero. Puede aparcar en la entrada.");
  });

  inPage("a note shows its words in the text, and the words show their note", DESKTOP, async (page) => {
    await click(page, "#notes li:nth-child(3) .fragment");
    const current = "[...document.querySelectorAll('.current')].map((e) => e.dataset.note ?? e.tagName).join()";
    assert.equal(await page.run(current), "2,LI");
    await page.run("(() => { const t = document.querySelector('#text'); t.setSelectionRange(7, 7); t.click(); })()");
    assert.equal(await page.run(current), "1,LI");
    assert.equal(await page.run("document.querySelector('#bar').hidden"), true, "a short text has no bar");
  });
});
