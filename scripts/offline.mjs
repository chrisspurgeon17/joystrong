import { URL } from "node:url";
import { createHash } from "node:crypto";
import { readdir, readFile, writeFile } from "node:fs/promises";
const dist = new URL("../dist/", import.meta.url);
const assets = (await readdir(new URL("assets/", dist)))
  .sort()
  .map((name) => "assets/" + name);
const installAssets = (
  await readdir(new URL("public/", new URL("../", import.meta.url)))
).sort();
const files = ["index.html", ...assets, ...installAssets];
const version = createHash("sha256");
for (const file of files) version.update(await readFile(new URL(file, dist)));
const source = `
const PREFIX = "joystrong-shell:" + self.registration.scope + ":";
const CACHE = PREFIX + "${version.digest("hex").slice(0, 20)}";
const FILES = ${JSON.stringify(files)}.map(path => new URL(path, self.registration.scope).href);
self.addEventListener("install", event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(FILES)));
});
self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(key => key.startsWith(PREFIX) && key !== CACHE).map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});
self.addEventListener("fetch", event => {
  if (event.request.method !== "GET") return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin || !url.href.startsWith(self.registration.scope)) return;
  const root = new URL(self.registration.scope);
  const isShell = event.request.mode === "navigate" && (url.pathname === root.pathname || url.pathname === root.pathname + "index.html");
  if (!isShell && !FILES.includes(url.href)) return;
  // The precache request and a CORS module load can carry different Origin headers.
  // Each precached URL points to one immutable, same-origin build asset.
  const key = isShell ? FILES[0] : url.href;
  event.respondWith(caches.open(CACHE).then(cache => cache.match(key, { ignoreVary: true })).then(hit => hit || fetch(event.request)));
});
`;
await writeFile(new URL("sw.js", dist), source);
