// Drives the Chrome that is already on the computer, over its DevTools protocol. It is this file or a
// dependency with its own browser, and package.json goes in the npm package.
import { spawn } from "node:child_process";
import { existsSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const PLACES = [
  process.env.CHROME_PATH,
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/usr/bin/google-chrome",
  "/usr/bin/google-chrome-stable",
  "/usr/bin/chromium",
];

type Answer = { result?: unknown; error?: { message: string } };
type Event = { method: string; params: Record<string, unknown>; sessionId?: string };
type Size = { width: number; height: number };

export type Page = {
  /** Runs in the page and gives back its value. */
  run: <T>(code: string) => Promise<T>;
  /** Presses one key, as a person would. */
  press: (key: string, code: string, keyCode: number) => Promise<void>;
  /** Types in what has the focus. */
  type: (text: string) => Promise<void>;
  screenshot: () => Promise<Buffer>;
  /** Everything that the page asked for, and everything that it complained about. */
  requests: string[];
  problems: string[];
  close: () => Promise<void>;
};

export async function launch() {
  const path = PLACES.find((place) => place && existsSync(place));
  if (!path) throw new Error("These tests need Google Chrome. Set CHROME_PATH if it is somewhere else.");
  const profile = mkdtempSync(join(tmpdir(), "es-mx-chrome-"));
  const chrome = spawn(
    path,
    ["--headless=new", "--no-first-run", "--remote-debugging-port=0", `--user-data-dir=${profile}`, "about:blank"],
    { stdio: ["ignore", "ignore", "pipe"] },
  );
  const address = await new Promise<string>((resolve, reject) => {
    let said = "";
    chrome.stderr.on("data", (data) => {
      said += data;
      const found = /ws:\/\/\S+/.exec(said);
      if (found) resolve(found[0]);
    });
    chrome.on("exit", () => reject(new Error(`Chrome did not start:\n${said}`)));
  });
  const socket = new WebSocket(address);
  await new Promise((resolve, reject) => {
    socket.onopen = resolve;
    socket.onerror = reject;
  });

  let last = 0;
  const waiting = new Map<number, (answer: Answer) => void>();
  const listeners = new Set<(event: Event) => void>();
  socket.onmessage = ({ data }) => {
    const message = JSON.parse(String(data)) as { id?: number } & Answer & Event;
    if (message.id === undefined) for (const listener of listeners) listener(message);
    else waiting.get(message.id)?.(message);
  };
  const send = <T>(method: string, params: object = {}, sessionId?: string) =>
    new Promise<T>((resolve, reject) => {
      const id = ++last;
      waiting.set(id, ({ result, error }) => {
        waiting.delete(id);
        if (error) reject(new Error(`${method}: ${error.message}`));
        else resolve(result as T);
      });
      socket.send(JSON.stringify({ id, method, params, sessionId }));
    });

  async function open(url: string, { width, height }: Size): Promise<Page> {
    const { browserContextId } = await send<{ browserContextId: string }>("Target.createBrowserContext");
    const target = { url: "about:blank", browserContextId };
    const { targetId } = await send<{ targetId: string }>("Target.createTarget", target);
    const attached = { targetId, flatten: true };
    const { sessionId } = await send<{ sessionId: string }>("Target.attachToTarget", attached);
    const ask = <T>(method: string, params?: object) => send<T>(method, params, sessionId);

    const requests: string[] = [];
    const problems: string[] = [];
    let loaded = () => {};
    const load = new Promise<void>((resolve) => {
      loaded = resolve;
    });
    const listener = ({ method, params, sessionId: from }: Event) => {
      if (from !== sessionId) return;
      if (method === "Page.loadEventFired") loaded();
      if (method === "Network.requestWillBeSent") requests.push((params.request as { url: string }).url);
      if (method === "Runtime.exceptionThrown") problems.push(JSON.stringify(params.exceptionDetails));
      if (method === "Log.entryAdded") problems.push((params.entry as { text: string }).text);
    };
    listeners.add(listener);
    for (const domain of ["Page", "Runtime", "Network", "Log"]) await ask(`${domain}.enable`);
    const screen = { width, height, deviceScaleFactor: 2, mobile: width < 600 };
    await ask("Emulation.setDeviceMetricsOverride", screen);
    // Without this, only the window in front has the focus, and there are several at once.
    await ask("Emulation.setFocusEmulationEnabled", { enabled: true });
    await ask("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });
    await ask("Page.navigate", { url });
    await load;

    const run = async <T>(expression: string) => {
      type Evaluated = { result: { value: T }; exceptionDetails?: { exception?: { description?: string } } };
      const options = { expression, awaitPromise: true, returnByValue: true, userGesture: true };
      const { result, exceptionDetails } = await ask<Evaluated>("Runtime.evaluate", options);
      if (exceptionDetails) throw new Error(exceptionDetails.exception?.description ?? expression);
      return result.value;
    };
    await run(
      "document.fonts.ready.then(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))))",
    );

    return {
      run,
      requests,
      problems,
      press: async (key, code, windowsVirtualKeyCode) => {
        const text = key === "Enter" ? "\r" : key === " " ? " " : undefined;
        await ask("Input.dispatchKeyEvent", { type: "keyDown", key, code, windowsVirtualKeyCode, text });
        await ask("Input.dispatchKeyEvent", { type: "keyUp", key, code, windowsVirtualKeyCode });
      },
      type: async (text) => {
        await ask("Input.insertText", { text });
      },
      screenshot: async () => {
        const shot = await ask<{ data: string }>("Page.captureScreenshot", { format: "png" });
        return Buffer.from(shot.data, "base64");
      },
      close: async () => {
        listeners.delete(listener);
        await send("Target.disposeBrowserContext", { browserContextId });
      },
    };
  }

  const close = async () => {
    const exited = new Promise((resolve) => chrome.once("exit", resolve));
    await send("Browser.close").catch(() => {});
    await exited;
    socket.close();
    rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
  };
  return { open, close };
}
