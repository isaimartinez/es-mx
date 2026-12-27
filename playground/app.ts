// The page. It reads the text, asks the library, and draws the marks under the words. Nothing here
// sends or saves anything, and the policy in index.html makes the browser refuse to.
import type { Register, Span } from "../src/index.ts";
import { fromWall, toWall } from "./clock.ts";
import { examples, type Label, type Language, labels, type Mode, results } from "./text.ts";
import { checkView, exampleAfter, type Note, sizeOf, understandView, type View } from "./view.ts";

function find<T extends HTMLElement>(id: string, type: new () => T): T {
  const element = document.getElementById(id);
  if (!(element instanceof type)) throw new Error(`#${id} is missing in index.html`);
  return element;
}

const field = find("field", HTMLDivElement);
const marks = find("marks", HTMLDivElement);
const copy = find("copy", HTMLDivElement);
const input = find("text", HTMLTextAreaElement);
const nowInput = find("now", HTMLInputElement);
const register = find("register", HTMLFieldSetElement);
const registerHint = find("register-hint", HTMLParagraphElement);
const when = find("when", HTMLDivElement);
const sheet = find("sheet", HTMLDivElement);
const summary = find("summary", HTMLHeadingElement);
const detail = find("detail", HTMLParagraphElement);
const list = find("notes", HTMLOListElement);
const more = find("more", HTMLParagraphElement);
const bar = find("bar", HTMLDivElement);
const position = find("position", HTMLElement);
const currentText = find("current", HTMLParagraphElement);
const clear = find("clear", HTMLButtonElement);
const exampleList = find("examples", HTMLUListElement);
const tabs = [find("tab-check", HTMLButtonElement), find("tab-understand", HTMLButtonElement)] as const;
const languageButtons = [...document.querySelectorAll<HTMLButtonElement>("[data-language]")];

/** A list with thousands of notes is slow to draw and nobody reads it. The bar goes through all of them. */
const NOTES_IN_LIST = 100;
/** Up to here, the library takes a few milliseconds. With a longer text, it waits until the person stops typing. */
const FAST = 3000;
const PAUSE = 250;

const texts: Record<Mode, string> = { check: examples.check[0], understand: examples.understand[0] };
let mode: Mode = "check";
let language: Language = new URLSearchParams(location.search).get("lang") === "en" ? "en" : "es";
let now = new Date();
let view: View = { title: "", notes: [] };
/** The text that `view` is about. While the person types a long one, it is not the one in the field. */
let seen = "";
/** The note that the person is looking at, or -1. */
let current = -1;
let timer: ReturnType<typeof setTimeout> | undefined;

const chosenRegister = () => (register.querySelector<HTMLInputElement>("input:checked")?.value ?? "auto") as Register;

const scrollTo = (element: Element | null, block: ScrollLogicalPosition) => {
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  element?.scrollIntoView({ block, behavior: calm ? "auto" : "smooth" });
};

const setText = (element: HTMLElement, text: string | undefined) => {
  // A live region is read again when it is written again, even with the same words.
  if (element.textContent !== (text ?? "")) element.textContent = text ?? "";
};

function lineOf({ text, label, spanish }: Note["lines"][number]): HTMLParagraphElement {
  const line = document.createElement("p");
  if (label !== undefined) line.append(`${label} `);
  if (spanish && language === "en") {
    const quote = document.createElement("span");
    quote.lang = "es-MX";
    quote.className = "quote";
    quote.textContent = text;
    line.append(quote);
  } else line.append(text);
  if (label !== undefined) line.className = "question";
  return line;
}

function drawNotes() {
  const items = view.notes.slice(0, NOTES_IN_LIST).map((note, i) => {
    const item = document.createElement("li");
    const fragment = document.createElement("button");
    fragment.type = "button";
    fragment.className = "fragment";
    const purpose = document.createElement("span");
    purpose.className = "only-read";
    purpose.textContent = `${labels[language].goTo} `;
    const words = document.createElement("span");
    words.className = `under ${note.mark}`;
    words.lang = "es-MX";
    words.textContent = input.value.slice(note.span.start, note.span.end);
    fragment.append(purpose, words);
    fragment.addEventListener("click", () => select(i, true));
    const kind = document.createElement("p");
    kind.className = "kind";
    kind.textContent = note.kind;
    item.append(fragment, ...note.lines.map(lineOf), kind);
    return item;
  });
  list.replaceChildren(...items);
  more.hidden = view.notes.length <= NOTES_IN_LIST;
  setText(more, more.hidden ? "" : results[language].firstOnly(NOTES_IN_LIST, view.notes.length));
}

type Box = { left: number; right: number; top: number; bottom: number };

/** One box per line that the words take. It goes word by word, so the space where a line breaks is left out. */
function boxesOf({ start, end }: Span, words: Text): Box[] {
  const range = document.createRange();
  const boxes: Box[] = [];
  for (const { index, 0: word } of words.data.slice(start, end).matchAll(/\S+/g)) {
    range.setStart(words, start + index);
    range.setEnd(words, start + index + word.length);
    for (const { left, right, top, bottom } of range.getClientRects()) {
      const last = boxes.at(-1);
      if (last && Math.abs(last.top - top) < 1) last.right = right;
      else boxes.push({ left, right, top, bottom });
    }
  }
  return boxes;
}

function drawMarks() {
  const words = copy.firstChild;
  // The marks of another text would be under the wrong words.
  if (!(words instanceof Text) || seen !== input.value) return marks.replaceChildren();
  const origin = field.getBoundingClientRect();
  // First it reads every position and then it writes. One by one, the browser would lay the page out each time.
  const drawn = view.notes.flatMap((note, i) => boxesOf(note.span, words).map((box) => ({ note, i, box })));
  marks.replaceChildren(
    ...drawn.map(({ note, i, box }) => {
      const mark = document.createElement("div");
      mark.className = `mark ${note.mark}`;
      mark.dataset.note = String(i);
      mark.style.left = `${box.left - origin.left}px`;
      mark.style.top = `${box.top - origin.top}px`;
      mark.style.width = `${box.right - box.left}px`;
      mark.style.height = `${box.bottom - box.top}px`;
      return mark;
    }),
  );
  showCurrent();
}

function showCurrent() {
  for (const mark of marks.children)
    mark.classList.toggle("current", mark instanceof HTMLElement && Number(mark.dataset.note) === current);
  for (const [i, item] of [...list.children].entries()) item.classList.toggle("current", i === current);
  const note = view.notes[current];
  bar.hidden = field.dataset.size !== "long" || !note;
  if (!note) return;
  setText(position, results[language].position[mode](current + 1, view.notes.length));
  setText(currentText, note.lines[0]?.text);
}

function select(i: number, scroll = false) {
  current = i;
  showCurrent();
  if (scroll) scrollTo(marks.querySelector(".current"), "center");
}

function update() {
  clearTimeout(timer);
  const text = input.value;
  view = mode === "check" ? checkView(text, chosenRegister(), language) : understandView(text, now, language);
  seen = text;
  field.dataset.size = sizeOf(text);
  // With a long text the bar is there from the start, so there is always one note that it shows.
  current = sizeOf(text) === "long" ? Math.min(Math.max(current, 0), view.notes.length - 1) : -1;
  setText(summary, view.title);
  setText(detail, view.detail);
  detail.hidden = view.detail === undefined;
  clear.hidden = text === "";
  drawNotes();
  drawMarks();
}

function typed() {
  texts[mode] = input.value;
  // The copy gives the field its height, so it cannot wait. The last line needs something in it to count.
  copy.textContent = `${input.value}\u200b`;
  clearTimeout(timer);
  if (input.value.length > FAST) {
    drawMarks();
    timer = setTimeout(update, PAUSE);
  } else update();
}

function write(text: string) {
  input.value = text;
  current = -1;
  typed();
}

function drawPage() {
  const say = labels[language];
  document.documentElement.lang = language === "es" ? "es-MX" : "en";
  for (const element of document.querySelectorAll<HTMLElement>("[data-text]"))
    element.textContent = say[element.dataset.text as Label];
  for (const element of document.querySelectorAll<HTMLElement>("[data-label]"))
    element.setAttribute("aria-label", say[element.dataset.label as Label]);
  for (const button of languageButtons)
    button.setAttribute("aria-pressed", String(button.dataset.language === language));

  const checking = mode === "check";
  find("title", HTMLHeadingElement).textContent = checking ? say.checkTitle : say.understandTitle;
  input.placeholder = checking ? say.checkPlaceholder : say.understandPlaceholder;
  input.setAttribute("aria-label", checking ? say.checkField : say.understandField);
  register.hidden = !checking;
  when.hidden = checking;
  registerHint.hidden = chosenRegister() !== "auto";
  for (const tab of tabs) {
    const chosen = tab.dataset.mode === mode;
    tab.setAttribute("aria-selected", String(chosen));
    tab.tabIndex = chosen ? 0 : -1;
    if (chosen) sheet.setAttribute("aria-labelledby", tab.id);
  }
  exampleList.replaceChildren(
    ...examples[mode].slice(1).map((example) => {
      const item = document.createElement("li");
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = example;
      button.addEventListener("click", () => {
        write(example);
        scrollTo(sheet, "nearest");
      });
      item.append(button);
      return item;
    }),
  );
}

function open(next: Mode) {
  mode = next;
  drawPage();
  write(texts[mode]);
}

for (const [i, tab] of tabs.entries()) {
  tab.addEventListener("click", () => open(tab.dataset.mode as Mode));
  tab.addEventListener("keydown", (event) => {
    if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
    event.preventDefault();
    const other = event.key === "Home" ? tabs[0] : event.key === "End" ? tabs[1] : tabs[i === 0 ? 1 : 0];
    other.focus();
    other.click();
  });
}

for (const button of languageButtons)
  button.addEventListener("click", () => {
    language = button.dataset.language as Language;
    // Only the language goes in the address, so that it can be shared. The text never does.
    history.replaceState(null, "", language === "en" ? "?lang=en" : location.pathname);
    drawPage();
    update();
  });

register.addEventListener("change", () => {
  registerHint.hidden = chosenRegister() !== "auto";
  update();
});

const useNow = () => {
  now = new Date();
  nowInput.value = toWall(now);
};
nowInput.addEventListener("input", () => {
  // Half a date is not a date yet. The last one that was right stays.
  if (!nowInput.validity.valid) return;
  now = fromWall(nowInput.value);
  update();
});
nowInput.addEventListener("blur", () => {
  if (!nowInput.validity.valid) nowInput.value = toWall(now);
});
find("use-now", HTMLButtonElement).addEventListener("click", () => {
  useNow();
  update();
});

input.addEventListener("input", typed);
for (const event of ["click", "keyup"])
  input.addEventListener(event, () => {
    const caret = input.selectionStart;
    if (caret !== input.selectionEnd) return;
    const i = view.notes.findIndex(({ span }) => span.start <= caret && caret <= span.end);
    if (i >= 0 && i !== current) select(i);
  });
find("other-example", HTMLButtonElement).addEventListener("click", () =>
  write(exampleAfter(examples[mode], input.value)),
);
clear.addEventListener("click", () => {
  write("");
  input.focus();
});
const step = (by: number) => select((current + by + view.notes.length) % view.notes.length, true);
find("previous", HTMLButtonElement).addEventListener("click", () => step(-1));
find("next", HTMLButtonElement).addEventListener("click", () => step(1));

// The words move when the width changes and when the typeface arrives.
new ResizeObserver(drawMarks).observe(copy);
document.fonts.addEventListener("loadingdone", drawMarks);

useNow();
open("check");
