// Builds the page and serves it on this computer only.
//
//   node playground/serve.ts [port]
import { createReadStream, statSync } from "node:fs";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";
import { build, SITE } from "./build.ts";

const TYPES: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".ttf": "font/ttf",
  ".txt": "text/plain; charset=utf-8",
};

/** `folder` is where the page is, as in "/es-mx/" on GitHub Pages. Outside of it there is nothing. */
export async function serve(port = 0, folder = "/") {
  const server = createServer((request, response) => {
    const asked = new URL(request.url ?? "/", "http://localhost").pathname;
    const pathname = asked.startsWith(folder) ? asked.slice(folder.length - 1) : "";
    // `normalize` takes out every "..", so nothing outside of site/ can be asked for.
    const path = join(SITE, normalize(pathname === "/" ? "/index.html" : pathname));
    if (!statSync(path, { throwIfNoEntry: false })?.isFile()) {
      response.writeHead(404).end();
      return;
    }
    response.writeHead(200, { "content-type": TYPES[extname(path)] ?? "application/octet-stream" });
    createReadStream(path).pipe(response);
  });
  await new Promise<void>((resolve) => server.listen(port, "127.0.0.1", resolve));
  return { url: `http://127.0.0.1:${(server.address() as AddressInfo).port}${folder}`, close: () => server.close() };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  build();
  console.log(`The page is at ${(await serve(Number(process.argv[2] ?? 4173))).url}`);
}
