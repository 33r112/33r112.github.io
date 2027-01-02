/* Keeps the site's pictures, styles and scripts in the visitor's browser.
   GitHub only lets browsers hold files for 10 minutes, so without this
   every later visit has to ask about each picture again before showing it.

   Pages themselves are never kept here: they always come from the
   network, so new writing shows up straight away.

   - /_astro/, /styles/ and /scripts/ have an address that changes whenever
     the file does, so a kept copy is always the right one.
   - /img/ names stay the same, so the kept copy is shown at once and a
     fresh one is fetched quietly for next time. */
const STORE = "thread33-v1";
const MAX_FILES = 800;

self.addEventListener("install", () => self.skipWaiting());

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      for (const name of await caches.keys()) {
        if (name !== STORE) await caches.delete(name);
      }
      await self.clients.claim();
    })()
  );
});

async function fetchAndKeep(store, request, options) {
  const response = await fetch(request, options);
  if (response.status === 200) {
    // a full disk must not stop the file from being shown
    await store.put(request, response.clone()).catch(() => {});
  }
  return response;
}

// drops the oldest files once old versions have piled up
async function trim(store) {
  const keys = await store.keys();
  await Promise.all(keys.slice(0, Math.max(0, keys.length - MAX_FILES)).map((key) => store.delete(key)));
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== self.location.origin) return;

  const versioned =
    url.pathname.startsWith("/_astro/") ||
    (/^\/(styles|scripts)\//.test(url.pathname) && url.searchParams.has("v"));
  const picture = url.pathname.startsWith("/img/");
  if (!versioned && !picture) return;

  const opened = caches.open(STORE);
  const kept = opened.then((store) => store.match(request));

  event.respondWith(
    (async () => (await kept) || fetchAndKeep(await opened, request))().catch(() => fetch(request))
  );
  if (picture) {
    event.waitUntil(
      (async () => {
        if (await kept) await fetchAndKeep(await opened, request.url, { cache: "no-cache" });
      })().catch(() => {})
    );
  }
});

// the page hands over what it had already loaded before this was running
self.addEventListener("message", (event) => {
  if (!Array.isArray(event.data?.keep)) return;
  event.waitUntil(
    (async () => {
      const store = await caches.open(STORE);
      const queue = event.data.keep.filter((address) => new URL(address).origin === self.location.origin);
      // a few at a time, in the order given, so the page's own loading isn't crowded out
      const worker = async () => {
        for (let address; (address = queue.shift()); ) {
          if (!(await store.match(address))) await fetchAndKeep(store, address).catch(() => {});
        }
      };
      await Promise.all([worker(), worker(), worker(), worker()]);
      await trim(store);
    })()
  );
});
