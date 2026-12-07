const VERSION = "flux-v14";
const CACHE_PG = VERSION;

const SHELL = [
  "./",
  "./index.html",
  "./manifest.json",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/icon-rounded-192.png",
  "./icons/icon-rounded-512.png",
  "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.js"
];

self.addEventListener("install", e => {
  e.waitUntil(
    caches
      .open(VERSION)
      .then(c =>
        Promise.all(
          SHELL.map(u =>
            fetch(u, { cache: "reload" })
              .then(r => {
                if (r && (r.ok || r.type === "opaque")) return c.put(u, r);
              })
              .catch(() => null)
          )
        )
      )
      .then(async () => {
        const c = await caches.open(VERSION);
        const p = await c.match("./index.html");
        if (p) await guardaArquivos(await p.text(), c).catch(() => null);
      })
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", e => {
  const pre = self.registration.navigationPreload
    ? self.registration.navigationPreload.enable().catch(() => null)
    : null;

  e.waitUntil(
    Promise.all([
      pre,
      caches
        .keys()
        .then(ks => Promise.all(ks.filter(k => k.startsWith("flux-") && k !== VERSION).map(k => caches.delete(k))))
    ]).then(() => self.clients.claim())
  );
});

const PAGINA = "./index.html",
  VERSAO_KEY = "./__versao";

const SERVIDA = new Map();

async function idDe(texto) {
  const b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(texto));

  return [...new Uint8Array(b)]
    .slice(0, 8)
    .map(x => x.toString(16).padStart(2, "0"))
    .join("");
}

async function versaoGuardada(c) {
  const v = await c.match(VERSAO_KEY);
  if (v) return v.text();

  const p =
    (await c.match(PAGINA, { ignoreSearch: true, ignoreVary: true })) ||
    (await c.match("./", { ignoreSearch: true, ignoreVary: true }));

  if (!p) return null;
  const id = await idDe(await p.text());
  await c.put(VERSAO_KEY, new Response(id));
  return id;
}

async function guardaArquivos(texto, c) {
  const usados = [...texto.matchAll(/(?:href|src)="((?:style\.css|app\.js)\?v=[^"]+)"/g)].map(m => m[1]);

  for (const u of usados) {
    const url = new URL(u, self.registration.scope).href;
    if (await c.match(url)) continue;
    const r = await fetch(url, { cache: "reload" });
    if (!r.ok) throw new Error("arquivo indisponível");
    await c.put(url, r);
  }
}

async function buscaPagina(req, pre) {
  let r = null;

  if (pre) {
    try {
      r = await pre;
    } catch {}
  }

  if (!r) r = await fetch(req || PAGINA, { cache: "no-cache" });
  if (!r || !r.ok) throw new Error("página indisponível");

  const texto = await r.clone().text(),
    id = await idDe(texto),
    c = await caches.open(CACHE_PG);

  if (id !== (await versaoGuardada(c))) {
    await guardaArquivos(texto, c);
    await c.put(PAGINA, new Response(texto, { headers: { "Content-Type": "text/html; charset=utf-8" } }));
    await c.put(VERSAO_KEY, new Response(id));
  }

  return { r, id };
}

function abrePagina(e, pre) {
  const net = buscaPagina(e.request, pre);
  e.waitUntil(net.catch(() => null));

  e.respondWith(
    (async () => {
      const c = await caches.open(CACHE_PG);
      const id = await versaoGuardada(c);
      const saved =
        (await c.match(PAGINA, { ignoreSearch: true, ignoreVary: true })) ||
        (await c.match("./", { ignoreSearch: true, ignoreVary: true }));
      if (saved) {
        if (e.resultingClientId) SERVIDA.set(e.resultingClientId, id);
        return saved;
      }
      const x = await net;
      if (e.resultingClientId) SERVIDA.set(e.resultingClientId, x.id);
      return x.r;
    })()
  );
}

self.addEventListener("message", e => {
  const d = e.data || {},
    src = e.source;

  if (d.tipo !== "versao" || !src) return;

  e.waitUntil(
    (async () => {
      const c = await caches.open(CACHE_PG);
      const minha = SERVIDA.get(src.id) || null,
        guardada = await versaoGuardada(c);
      let nova = null;
      try {
        nova = (await buscaPagina()).id;
      } catch {}
      src.postMessage({ tipo: "versao", minha, guardada, nova });
    })()
  );
});

self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.hostname.endsWith("supabase.co")) return;

  if (url.origin === location.origin && url.pathname.endsWith("/manifest.json")) {
    e.respondWith(
      fetch(req, { cache: "no-cache" })
        .then(r => {
          if (r && r.ok) {
            const cp = r.clone();
            caches.open(VERSION).then(c => c.put("./manifest.json", cp));
          }
          return r;
        })
        .catch(() => caches.open(VERSION).then(c => c.match("./manifest.json")))
    );
    return;
  }

  if (req.mode === "navigate" && new URL(req.url).pathname.endsWith("/confirmado.html")) return;

  if (req.mode === "navigate") {
    abrePagina(e, e.preloadResponse);
    return;
  }

  const isAsset =
    url.origin === location.origin ||
    url.hostname === "cdn.jsdelivr.net" ||
    url.hostname.endsWith("fonts.googleapis.com") ||
    url.hostname.endsWith("fonts.gstatic.com");

  if (!isAsset) return;

  e.respondWith(
    caches.match(req, { ignoreVary: true }).then(hit => {
      const net = fetch(req)
        .then(r => {
          if (r && (r.ok || r.type === "opaque")) {
            const cp = r.clone();
            caches.open(VERSION).then(c => c.put(req, cp));
          }
          return r;
        })
        .catch(() => hit);
      if (hit) {
        e.waitUntil(net.catch(() => null));
        return hit;
      }
      return net;
    })
  );
});
