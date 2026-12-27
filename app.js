"use strict";

const CFM_MARCA = {
  ok: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  bad: '<path d="M7 7l10 10M17 7L7 17"/>',
  ia: '<path d="M10 14a4.5 4.5 0 0 0 6.4 0l2.8-2.8a4.5 4.5 0 0 0-6.4-6.4l-1 1"/><path d="M14 10a4.5 4.5 0 0 0-6.4 0l-2.8 2.8a4.5 4.5 0 0 0 6.4 6.4l1-1"/>'
};

function cfmTela({ titulo, texto, marca = "ok", botoes = [["entrar"]] }) {
  const tela = document.createElement("div");
  tela.className = marca === "bad" ? "cfm cfm-bad" : "cfm";
  tela.style.setProperty("--cfm-acc", "#8a3fd9");
  tela.innerHTML = `<div class="cfm-ic"><img src="icons/icon-rounded-192.png" alt="FLUX"><span class="cfm-ok"><svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round">${CFM_MARCA[marca]}</svg></span></div><h1>${titulo}</h1><p>${texto}</p><div class="cfm-btns">${botoes.map(([t], i) => `<button type="button" class="${i ? "cfm-sec" : ""}" data-i="${i}">${t}</button>`).join("")}</div>`;
  tela.addEventListener("click", async e => {
    const b = e.target.closest("[data-i]");
    if (!b || tela.classList.contains("busy")) return;
    const fn = botoes[+b.dataset.i][1];
    if (!fn) return tela.remove();
    tela.classList.add("busy");
    if ((await fn()) !== false) tela.remove();
    else tela.classList.remove("busy");
  });
  document.body.appendChild(tela);
  return tela;
}

(function () {
  const q = new URLSearchParams(location.search);
  if (!q.has("confirmado")) return;
  const h = new URLSearchParams(location.hash.slice(1));
  const erro = h.get("error_description") || q.get("error_description");
  history.replaceState(null, "", location.pathname);

  cfmTela(
    erro
      ? { titulo: "esse link não vale mais", texto: "ele já foi usado ou passou de uma hora. tente entrar: se ainda faltar confirmar, mandamos outro e-mail.", marca: "bad" }
      : h.has("message")
        ? { titulo: "falta só um passo", texto: "agora toque no botão do e-mail que mandamos para o seu outro endereço." }
        : { titulo: "e-mail confirmado", texto: "tudo certo! agora é só entrar com seu e-mail e senha." }
  );
})();

const CONFIRMAR = (() => {
  const q = new URLSearchParams(location.search),
    token_hash = q.get("confirmar");
  return token_hash && { token_hash, app: q.has("app") };
})();

const NO_APP = () => matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;

const DESTINO = () => location.origin + location.pathname + "?confirmado" + (NO_APP() ? "&app=1" : "");

async function confirmaLink(auth) {
  if (!CONFIRMAR) return;
  let erro;
  try {
    erro = (await auth.verifyOtp({ token_hash: CONFIRMAR.token_hash, type: "signup" })).error;
  } catch (e) {
    erro = e;
  }
  if (erro) {
    console.warn(erro);
    if (navigator.onLine === false || /fetch|network/i.test(String(erro.message)))
      return cfmTela({ titulo: "sem internet", texto: "conecte e toque de novo no botão do e-mail.", marca: "bad", botoes: [["entendi"]] });
    const { data } = await auth.getSession();
    if (!data.session) {
      history.replaceState(null, "", location.pathname);
      return cfmTela({ titulo: "esse link não vale mais", texto: "ele já foi usado ou passou de uma hora. tente entrar: se ainda faltar confirmar, mandamos outro e-mail.", marca: "bad" });
    }
  }
  history.replaceState(null, "", location.pathname);
  if (!CONFIRMAR.app || NO_APP()) {
    const tela = cfmTela({ titulo: "e-mail confirmado", texto: "tudo certo! sua conta está pronta.", botoes: [["continuar"]] });
    setTimeout(() => tela.remove(), 2500);
    return;
  }
  const iphone = /iphone|ipad|ipod/i.test(navigator.userAgent) || (/macintosh/i.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
  cfmTela({
    titulo: "e-mail confirmado",
    texto: "agora é só voltar para o app FLUX. sua conta abre sozinha.",
    botoes: [
      ...(iphone
        ? [
            [
              "abrir o app",
              () => {
                location.href = "webapp://" + location.host + location.pathname;
                return false;
              }
            ]
          ]
        : []),
      ["continuar no navegador"]
    ]
  });
}

const IA_KEY = "flux.ia";

(function () {
  const a = new URLSearchParams(location.search).get("authorization_id");
  if (!a) return;
  try {
    sessionStorage.setItem(IA_KEY, a);
  } catch {}
  history.replaceState(null, "", location.pathname.replace(/\/{2,}/g, "/"));
})();

const LOGO_D =
  "M12063 19057 c-29 -18 -110 -71 -180 -119 -172 -116 -396 -266 -540 -361 -65 -43 -219 -147 -343 -232 -124 -85 -243 -165 -265 -176 -22 -12 -53 -33 -70 -46 -16 -14 -77 -56 -135 -94 -123 -82 -176 -118 -285 -194 -44 -30 -109 -74 -145 -98 -36 -23 -179 -118 -319 -212 -139 -93 -309 -207 -377 -251 -68 -45 -139 -96 -158 -112 -19 -17 -45 -33 -58 -37 -13 -4 -39 -19 -58 -34 -19 -14 -53 -37 -76 -51 -23 -14 -88 -56 -143 -95 -56 -38 -136 -93 -179 -122 -120 -80 -140 -96 -152 -122 -7 -16 -10 -510 -10 -1704 0 -1555 -1 -1682 -16 -1699 -27 -29 -76 -23 -123 15 -22 17 -62 47 -88 65 -27 18 -89 61 -140 97 -50 36 -95 65 -99 65 -4 0 -18 10 -31 22 -13 12 -43 34 -67 48 -24 14 -61 37 -82 51 -22 15 -118 79 -214 142 -96 64 -200 134 -230 156 -30 23 -71 49 -91 60 -19 11 -41 27 -49 36 -7 9 -27 23 -44 32 -17 9 -74 45 -128 80 -113 74 -112 74 -174 27 -27 -21 -67 -49 -91 -63 -23 -14 -59 -38 -80 -52 -21 -14 -104 -71 -186 -125 -81 -54 -225 -152 -320 -217 -94 -65 -191 -130 -215 -145 -24 -15 -82 -53 -130 -85 -48 -32 -121 -80 -162 -107 -41 -27 -85 -56 -96 -64 -66 -46 -339 -229 -539 -362 -126 -84 -246 -164 -265 -179 -34 -25 -105 -73 -215 -145 -29 -19 -127 -84 -217 -144 -90 -61 -242 -162 -338 -227 -96 -64 -217 -145 -267 -180 -51 -35 -117 -80 -146 -99 -119 -78 -194 -130 -210 -148 -16 -18 -17 -165 -17 -2201 -1 -2383 3 -2237 -57 -2263 -15 -7 -46 -24 -68 -39 -22 -14 -83 -53 -135 -85 -221 -136 -555 -365 -675 -463 -27 -23 -67 -53 -88 -68 -21 -16 -62 -48 -91 -73 -29 -25 -110 -94 -182 -155 -155 -131 -479 -454 -587 -585 -43 -52 -95 -115 -116 -140 -34 -41 -91 -119 -166 -225 -27 -38 -88 -131 -156 -235 -37 -57 -189 -360 -215 -430 -97 -252 -135 -379 -181 -600 -80 -387 -61 -864 47 -1205 16 -49 32 -108 36 -130 8 -47 51 -166 65 -180 17 -17 26 12 32 98 14 190 127 495 272 737 25 41 55 93 66 115 12 22 44 66 70 98 27 32 49 62 49 67 0 10 85 124 138 186 23 27 57 68 75 91 109 142 633 685 710 736 24 16 74 58 152 127 27 25 75 66 105 90 30 25 87 72 125 105 64 56 195 158 249 195 12 8 89 67 172 131 125 97 314 231 494 349 20 14 122 82 226 151 104 69 200 132 214 139 14 7 61 36 105 65 44 29 111 70 149 91 38 22 101 58 140 81 39 24 89 52 112 63 22 10 51 28 65 38 13 10 65 40 114 66 99 53 126 68 325 178 141 77 804 408 995 496 61 28 191 87 290 132 99 45 194 90 210 100 17 10 53 26 80 35 28 9 86 34 130 54 44 21 107 49 140 64 33 14 101 44 150 66 50 22 158 67 240 100 83 34 179 74 215 90 87 39 394 163 500 201 46 17 96 38 110 45 14 8 50 23 80 34 30 10 98 36 150 56 100 39 221 84 305 114 73 26 353 130 405 151 25 10 68 26 95 35 62 21 208 72 340 120 55 19 161 56 235 80 74 25 252 84 395 132 289 97 358 119 525 170 63 19 144 45 180 58 36 13 79 27 95 30 30 7 78 21 395 119 96 29 202 61 235 69 195 51 254 68 285 81 19 8 60 20 90 25 30 6 91 22 135 36 44 14 114 34 155 44 41 11 122 33 180 49 230 65 344 95 540 143 219 54 361 90 450 116 50 15 165 42 390 92 47 11 132 31 190 45 271 67 553 131 615 141 22 4 81 17 130 30 50 13 115 26 145 29 30 4 84 16 120 26 36 11 101 26 145 35 44 9 150 29 235 46 85 17 205 41 265 54 61 13 187 38 280 55 94 17 222 42 285 55 63 13 183 36 265 51 83 15 184 33 225 41 41 7 149 27 240 43 262 46 575 103 880 160 58 11 135 25 172 30 37 6 111 19 165 29 54 11 134 25 178 31 44 6 125 20 180 31 55 12 138 27 185 34 47 7 207 34 355 60 149 26 311 53 360 60 50 7 212 34 360 60 149 26 311 51 362 56 96 10 143 22 143 38 0 14 -122 39 -250 51 -63 6 -187 19 -275 30 -615 76 -1709 88 -2585 29 -80 -5 -212 -14 -295 -19 -82 -6 -157 -13 -165 -15 -8 -2 -113 -12 -233 -20 -120 -9 -242 -20 -270 -26 -66 -12 -367 -43 -429 -43 -35 -1 -53 5 -68 19 -20 21 -20 21 -20 2778 l0 2757 -37 40 c-20 23 -50 47 -67 54 -17 7 -88 53 -159 102 -70 49 -153 106 -185 126 -31 20 -102 69 -157 107 -55 39 -116 80 -135 91 -37 21 -128 81 -250 165 -77 52 -128 87 -176 119 -16 10 -53 35 -82 55 -29 20 -74 50 -101 66 -63 39 -404 268 -439 295 -15 11 -76 53 -136 93 -324 214 -387 257 -449 304 -23 18 -46 33 -52 33 -5 0 -29 15 -52 33 -39 30 -74 53 -133 87 -15 8 -53 34 -86 58 -32 23 -115 80 -184 126 -69 45 -174 116 -233 157 -60 41 -123 83 -141 94 -17 11 -47 32 -66 46 -19 14 -62 43 -95 63 -33 21 -75 48 -94 62 -43 31 -64 29 -128 -9z m148 -1747 c19 -5 53 -25 75 -43 21 -18 66 -50 99 -71 33 -20 79 -51 102 -69 52 -39 130 -93 292 -200 197 -130 204 -135 241 -157 19 -12 60 -39 90 -61 30 -22 93 -65 140 -96 47 -31 109 -73 138 -92 28 -20 70 -47 91 -61 21 -14 71 -47 110 -75 39 -27 109 -75 155 -105 142 -94 240 -159 265 -177 13 -10 52 -36 87 -58 54 -34 245 -161 339 -225 17 -11 59 -39 95 -63 60 -39 66 -46 77 -92 10 -39 12 -545 10 -2359 -2 -2309 -2 -2309 -28 -2328 -17 -13 -53 -23 -100 -28 -41 -5 -87 -13 -104 -19 -16 -5 -68 -15 -115 -21 -47 -6 -123 -19 -170 -30 -47 -10 -116 -23 -155 -29 -90 -14 -421 -76 -545 -101 -52 -11 -126 -24 -165 -30 -38 -7 -90 -18 -115 -25 -25 -8 -76 -19 -115 -25 -38 -7 -106 -20 -150 -30 -44 -11 -114 -26 -155 -34 -41 -9 -131 -29 -200 -44 -69 -16 -146 -32 -173 -35 -26 -4 -61 -13 -77 -22 -41 -21 -92 -19 -118 5 -22 21 -22 21 -23 3388 -1 1852 0 3374 1 3382 5 39 35 48 101 30z m-5057 -4869 c25 -22 82 -64 128 -95 46 -30 156 -104 244 -163 89 -59 180 -119 203 -133 23 -14 71 -46 106 -73 58 -43 101 -71 188 -125 16 -9 64 -42 107 -72 43 -30 91 -63 107 -72 86 -51 289 -198 307 -222 21 -27 21 -34 24 -984 1 -526 0 -967 -3 -978 -8 -33 -46 -53 -194 -100 -238 -76 -946 -319 -1048 -359 -34 -14 -70 -25 -81 -25 -11 0 -46 -13 -77 -30 -69 -36 -79 -37 -110 -5 -25 24 -25 24 -25 1723 0 1699 0 1699 21 1726 28 36 50 33 103 -13z";

const LOGO_G =
  "M15530 9714 c-68 -13 -138 -28 -155 -33 -16 -6 -52 -13 -80 -16 -27 -4 -111 -20 -185 -35 -74 -16 -169 -36 -210 -44 -210 -41 -276 -58 -293 -75 -17 -17 -18 -173 -20 -3688 -2 -3594 -2 -3671 -21 -3692 -30 -33 -2372 -33 -2402 0 -19 21 -19 92 -21 3361 -2 2270 -6 3345 -13 3358 -17 31 -56 35 -114 12 -28 -12 -64 -24 -81 -27 -16 -4 -55 -15 -85 -25 -30 -10 -131 -41 -225 -69 -234 -70 -330 -99 -400 -123 -33 -11 -89 -28 -125 -38 -36 -10 -146 -46 -245 -80 -99 -35 -227 -78 -285 -96 -58 -17 -170 -55 -250 -84 -80 -29 -179 -63 -220 -77 -41 -14 -109 -38 -150 -53 -41 -15 -127 -44 -190 -65 -63 -20 -128 -43 -145 -51 -16 -8 -55 -22 -85 -33 -71 -25 -256 -92 -345 -126 -38 -15 -92 -35 -120 -45 -27 -10 -111 -42 -185 -70 -74 -28 -153 -57 -175 -65 -76 -25 -154 -64 -165 -84 -7 -14 -10 -848 -10 -2768 0 -2579 -1 -2749 -17 -2760 -30 -23 -1394 -18 -1422 4 -22 18 -22 18 -22 2437 0 1718 -3 2424 -11 2433 -17 21 -76 15 -116 -12 -20 -14 -42 -25 -49 -25 -12 0 -230 -100 -273 -126 -14 -8 -45 -24 -70 -35 -83 -38 -375 -179 -400 -194 -14 -8 -106 -56 -205 -106 -99 -49 -238 -121 -310 -160 -71 -38 -157 -83 -190 -99 -33 -17 -105 -57 -160 -89 -55 -32 -145 -84 -199 -115 -54 -31 -111 -66 -126 -76 -16 -11 -31 -20 -35 -20 -19 0 -676 -410 -820 -511 -38 -27 -108 -75 -155 -107 -90 -61 -223 -156 -305 -220 -27 -22 -69 -51 -91 -65 -93 -58 -84 67 -84 -1173 0 -668 -4 -1102 -10 -1118 -17 -47 -37 -47 -140 -4 -52 22 -117 49 -145 60 -54 21 -86 40 -226 131 -154 102 -381 358 -440 499 -94 223 -119 308 -119 402 0 91 -62 118 -112 48 -14 -20 -55 -69 -90 -109 -124 -142 -147 -170 -211 -269 -36 -54 -80 -119 -98 -144 -38 -52 -120 -216 -139 -275 -7 -22 -23 -65 -35 -95 -74 -179 -94 -503 -41 -684 33 -113 96 -255 134 -303 162 -201 186 -226 327 -332 146 -109 154 -115 385 -236 195 -102 413 -192 575 -236 39 -10 95 -27 125 -38 30 -11 134 -38 230 -60 96 -23 211 -50 255 -61 44 -11 117 -24 162 -30 46 -5 109 -16 140 -24 32 -8 101 -19 153 -25 135 -16 247 -31 305 -41 28 -5 136 -16 240 -25 105 -9 251 -22 325 -30 74 -8 293 -21 485 -30 193 -8 456 -20 585 -26 166 -9 1611 -13 4919 -16 4398 -4 4685 -3 4702 13 19 17 19 125 19 4453 0 3999 -2 4439 -16 4459 -18 26 -24 26 -184 -4z";

const logoSVG = (size, label) =>
  `<svg class="logo-svg" width="${size}" height="${size}" viewBox="-140 -114 2200 2200" ${label ? 'role="img" aria-label="FLUX"' : 'aria-hidden="true"'}><g transform="translate(0,1980) scale(0.1,-0.1)"><path fill="var(--logo-b)" d="${LOGO_G}"/><path fill="var(--logo-a)" d="${LOGO_D}"/></g></svg>`;

let SPLASH_T = setTimeout(() => hideSplash(), 12000);

const SPLASH_MIN = (() => {
  try {
    if (sessionStorage.getItem("app.upd")) {
      sessionStorage.removeItem("app.upd");
      return 0;
    }
  } catch {}

  return 2000;
})();

let SPLASH_WAIT = false;

function hideSplash() {
  const falta = SPLASH_MIN - performance.now();

  if (falta > 0) {
    if (!SPLASH_WAIT) {
      SPLASH_WAIT = true;
      setTimeout(() => {
        SPLASH_WAIT = false;
        hideSplash();
      }, falta);
    }
    return;
  }

  clearTimeout(SPLASH_T);
  const el = document.getElementById("splash");
  if (!el || el.classList.contains("hide")) return;
  el.classList.add("hide");
  setTimeout(() => el.remove(), 500);
}

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

const MV = (() => {
  const OUT = "cubic-bezier(.22,1,.36,1)",
    IO = "ease-in-out",
    POP = "cubic-bezier(.34,1.36,.64,1)",
    calm = matchMedia("(prefers-reduced-motion: reduce)"),
    live = new WeakMap(),
    ready = () => !calm.matches && !document.hidden && !!Element.prototype.animate,
    all = (host, sel) => (host && sel ? [...host.querySelectorAll(sel)].filter(e => !e.closest(".mv-g")) : []);
  const an = (el, frames, ms, ease = OUT, o) => {
    if (!el || !ready()) return null;
    const a = el.animate(frames, { duration: ms, easing: ease, fill: "backwards", ...o });
    (live.get(el) || live.set(el, new Set()).get(el)).add(a);
    a.onfinish = a.oncancel = () => live.get(el)?.delete(a);
    return a;
  };
  const stop = el => [...(live.get(el) || [])].forEach(a => a.cancel());
  const snap = el => {
    const r = el.getBoundingClientRect();
    if (r.top > innerHeight + 300 || r.bottom < -300)
      return { el, x: r.left, y: r.top, w: r.width, h: r.height, html: "", txt: el.textContent, o: 1 };
    const c = getComputedStyle(el);
    return {
      el,
      x: r.left,
      y: r.top,
      w: r.width,
      h: r.height,
      html: el.innerHTML,
      txt: el.textContent,
      font: c.font,
      color: c.color,
      o: live.get(el)?.size ? +c.opacity : 1
    };
  };
  const ghost = (host, s, frames, ms, ease = IO) => {
    if (!host || !ready() || !s.w) return;
    const g = s.el.cloneNode(false);
    g.innerHTML = s.html;
    g.removeAttribute("id");
    g.querySelectorAll("[id]").forEach(e => e.removeAttribute("id"));
    g.classList.add("mv-g");
    g.setAttribute("aria-hidden", "true");
    g.inert = true;
    Object.assign(g.style, {
      position: "absolute",
      inset: "0 auto auto 0",
      width: s.w + "px",
      height: s.h + "px",
      minWidth: 0,
      margin: 0,
      font: s.font,
      color: s.color,
      pointerEvents: "none",
      zIndex: 4,
      translate: "none",
      animation: "none",
      transition: "none",
      ...s.css
    });
    host.appendChild(g);
    const r = g.getBoundingClientRect();
    if (!s.fill) {
      g.style.left = s.x - r.left + "px";
      g.style.top = s.y - r.top + "px";
    }
    const a = g.animate(frames, { duration: ms, easing: ease, fill: "both" });
    a.onfinish = a.oncancel = () => g.remove();
  };
  const num = t => parseFloat(t.replace(/[^\d,-]/g, "").replace(",", ".")) || 0;
  const digits = (el, from, ms, up) => {
    const to = el.textContent;
    if (from === to || el.childElementCount || !ready() || !el.getClientRects().length) return;
    const y = (up ?? num(to) >= num(from)) ? 0.55 : -0.55,
      df = from.length - to.length;
    let k = 0,
      end = null,
      pre = 0;
    while (pre < to.length && to[pre] === from[pre] && !/\d/.test(to[pre])) pre++;
    el.textContent = "";
    const id = (el._mv = {});
    [...to].forEach((ch, i) => {
      const o = document.createElement("span"),
        n = document.createElement("span"),
        old = i < pre ? ch : i + df >= pre ? from[i + df] : undefined;
      o.className = "mv-d";
      n.textContent = ch;
      o.appendChild(n);
      el.appendChild(o);
      if (old === ch) return;
      const d = Math.min(k++, 5) * ms * 0.06;
      end = n.animate(
        [
          { opacity: 0, transform: `translateY(${y}em) scale(.85)` },
          { opacity: 1, transform: "none" }
        ],
        { duration: ms * 0.8, delay: d, easing: POP, fill: "backwards" }
      );
      if (old === undefined) return;
      o.dataset.g = old;
      o.animate(
        [
          { opacity: 1, transform: "none" },
          { opacity: 0, transform: `translateY(${-y}em) scale(.85)` }
        ],
        { duration: ms * 0.5, delay: d, easing: IO, fill: "both", pseudoElement: "::after" }
      );
    });
    const done = () => {
      if (el._mv === id && el.textContent === to) el.textContent = to;
    };
    end ? (end.onfinish = done) : done();
  };
  const swap = (host, s, el, ms, dx = 0) => {
    const y = dx ? 0 : 5;
    ghost(
      host,
      s,
      [
        { opacity: s.o, transform: "none", filter: "blur(0)" },
        { opacity: 0, transform: `translate(${-dx}px,${-y}px)`, filter: "blur(2px)" }
      ],
      ms
    );
    an(
      el,
      [
        { opacity: 0, transform: `translate(${dx}px,${y}px)`, filter: "blur(2px)" },
        { opacity: 1, transform: "none", filter: "blur(0)" }
      ],
      ms,
      IO,
      { delay: ms * 0.4 }
    );
  };
  const pop = (host, s, el, ms) => {
    if (s)
      ghost(
        host,
        s,
        [
          { opacity: s.o, scale: 1, filter: "blur(0)" },
          { opacity: 0, scale: 0.5, filter: "blur(2px)" }
        ],
        ms * 0.7
      );
    an(
      el,
      [
        { opacity: 0, scale: 0.5, filter: "blur(2px)" },
        { opacity: 1, scale: 1, filter: "blur(0)" }
      ],
      ms,
      IO,
      { delay: s ? ms * 0.2 : 0 }
    );
  };
  const trace = (el, ms, delay = 60) =>
    all(el, "path,polyline").forEach(p => {
      if (!ready() || !p.getTotalLength) return;
      const L = Math.ceil(p.getTotalLength()) + 1;
      p.style.strokeDasharray = L;
      const a = an(p, [{ strokeDashoffset: L }, { strokeDashoffset: 0 }], ms, OUT, { delay });
      a.onfinish = () => (p.style.strokeDasharray = "");
    });
  const glide = (from, el, ms = 250, ease = OUT) => {
    if (!from || !el) return;
    const r = el.getBoundingClientRect(),
      x = from.x - r.left,
      y = from.y - r.top;
    if (Math.abs(x) + Math.abs(y) + Math.abs(from.w - r.width) < 1) return;
    stop(el);
    an(
      el,
      [
        { translate: `${x}px ${y}px`, width: from.w + "px", height: from.h + "px" },
        { translate: "0px 0px", width: r.width + "px", height: r.height + "px" }
      ],
      ms,
      ease
    );
  };
  const lens = (from, to, ms = 250) => {
    const old = from && from.querySelector(":scope > .mv-l");
    if (!to || from === to) return;
    const s = old && snap(old),
      i = old || document.createElement("mv-l");
    i.className = "mv-l";
    i.setAttribute("aria-hidden", "true");
    to.prepend(i);
    if (s) glide(s, i, ms);
  };
  const size = (el, h0, ms) => {
    const h1 = el.offsetHeight;
    if (Math.abs(h0 - h1) < 2 || !ready()) return;
    const ov = el.style.overflow;
    el.style.overflow = "hidden";
    const a = an(el, [{ height: h0 + "px" }, { height: h1 + "px" }], ms);
    a.onfinish = a.oncancel = () => (el.style.overflow = ov);
  };
  const keyed = (host, sel, id, n) => {
    const m = new Map(),
      seen = {};
    all(host, sel)
      .slice(0, n)
      .forEach((el, i) => {
        const b = id ? id(el, i) : i,
          c = (seen[b] = (seen[b] || 0) + 1);
        m.set(c > 1 ? b + "#" + c : b, el);
      });
    return m;
  };
  const near = s => s.y < innerHeight + 200 && s.y + s.h > -200 && s.w > 0;
  const run = (host, o, change) => {
    if (!host || !ready() || !host.getClientRects().length) return change();
    const {
        ms = 250,
        step = 0,
        tms = 150,
        nms = ms,
        ims = 200,
        id,
        tid,
        up,
        first,
        dx = 0,
        enter = "translateY(8px)",
        leave = "scale(.97)"
      } = o,
      lim = o.max || 400,
      take = (sel, key) => {
        const m = keyed(host, sel, key, lim);
        m.forEach((el, k) => m.set(k, snap(el)));
        return m;
      },
      paint = el => {
        const c = getComputedStyle(el);
        return {
          backgroundColor: c.backgroundColor,
          color: c.color,
          borderColor: c.borderColor,
          boxShadow: c.boxShadow
        };
      },
      both = fn => ({ k: fn(o.k, id), t: fn(o.t, tid), n: fn(o.n, tid), i: fn(o.i, tid), w: fn(o.w, tid) }),
      tints = () => {
        const m = keyed(host, o.c, o.cid || tid, lim);
        m.forEach((el, k) => m.set(k, [el, paint(el)]));
        return m;
      },
      A = both(take),
      C = tints(),
      h0 = o.h ? host.querySelector(o.h)?.offsetHeight : 0,
      r = change(),
      box = o.box ? document.querySelector(o.box) || host : host,
      B = both((sel, key) => keyed(host, sel, key, lim));
    A.k.forEach((s, k) => s.w || A.k.delete(k));
    B.k.forEach((el, k) => el.getClientRects().length || B.k.delete(k));
    tints().forEach(([el, to], k) => {
      const from = C.get(k)?.[1];
      if (from && Object.keys(to).some(p => from[p] !== to[p])) an(el, [from, to], o.cms || 200, IO);
    });
    B.k.forEach(el => A.k.size && stop(el));
    const now = new Map();
    B.k.forEach((el, k) => {
      const q = el.getBoundingClientRect();
      now.set(k, { y: q.top, x: q.left, w: q.width, h: q.height });
    });
    const kept = [...A.k.keys()].some(k => B.k.has(k)),
      wait = A.k.size ? (kept ? ms * 0.15 : 60) : 0;
    let e = 0,
      moved = 0;
    B.k.forEach((el, k) => {
      const a = A.k.get(k),
        b = now.get(k);
      if (!near(b) && !(a && near(a))) return;
      if (!a) {
        if (A.k.size || o.fresh)
          an(
            el,
            [
              { opacity: 0, transform: enter },
              { opacity: 1, transform: "none" }
            ],
            ms,
            OUT,
            { delay: wait + Math.min(e++, 12) * step }
          );
        return;
      }
      const x = a.x - b.x,
        d = a.y - b.y,
        y = first === k ? Math.max(-innerHeight * 0.7, Math.min(innerHeight * 0.7, d)) : d;
      if (Math.abs(x) + Math.abs(y) < 1) {
        if (a.o < 0.98) an(el, [{ opacity: a.o }, { opacity: 1 }], ms * 0.6);
        return;
      }
      const far = Math.abs(y) > innerHeight,
        top = first !== undefined && first === k;
      if (moved++ > (o.moves ?? 60)) return;
      if (top) el.style.zIndex = 5;
      const m = far
        ? an(el, [{ opacity: 0 }, { opacity: 1 }], ms)
        : an(
            el,
            [
              { translate: `${x}px ${y}px`, opacity: a.o },
              { translate: "0px 0px", opacity: 1 }
            ],
            ms
          );
      if (top && m) m.onfinish = m.oncancel = () => (el.style.zIndex = "");
    });
    let gone = 0;
    A.k.forEach((s, k) => {
      if (B.k.has(k) || !near(s) || gone++ > (o.out ?? 20)) return;
      ghost(
        box,
        s,
        [
          { opacity: s.o, transform: "none" },
          { opacity: 0, transform: leave }
        ],
        kept ? Math.min(150, ms * 0.6) : 100
      );
    });
    B.t.forEach((el, k) => {
      const s = A.t.get(k);
      if (s && s.txt !== el.textContent) swap(box, s, el, tms, dx);
    });
    B.i.forEach((el, k) => {
      const s = A.i.get(k);
      if (s && s.html !== el.innerHTML) pop(box, s, el, ims);
    });
    B.n.forEach((el, k) => {
      const s = A.n.get(k);
      if (!s || s.txt === el.textContent) return;
      /\d/.test(s.txt) && /\d/.test(el.textContent) ? digits(el, s.txt, nms, up) : swap(box, s, el, tms);
    });
    B.w.forEach((el, k) => {
      const s = A.w.get(k);
      if (s) an(el, [{ width: s.w + "px" }, { width: el.getBoundingClientRect().width + "px" }], o.wms || ms);
    });
    if (o.h && h0) size(host.querySelector(o.h), h0, ms);
    return r;
  };
  const slide = (host, sel, change, ms = 250, ring) => {
    const el = host && ready() ? host.querySelector(sel) : null,
      s = el && el.getClientRects().length ? el.getBoundingClientRect() : null,
      from = s && { x: s.left, y: s.top, w: s.width, h: s.height },
      r = change(),
      to = from && host.querySelector(sel);
    if (!to || !to.getClientRects().length) return r;
    const b = to.getBoundingClientRect();
    if (Math.abs(b.left - from.x) + Math.abs(b.top - from.y) < 2) return r;
    to.classList.add("mv-still");
    const c = getComputedStyle(to),
      p = to.parentElement,
      i = document.createElement("mv-l");
    i.className = "mv-l";
    i.setAttribute("aria-hidden", "true");
    if (!ring) i.style.background = c.background;
    const bw = parseFloat(c.borderTopWidth) || 0;
    i.style.boxShadow = c.boxShadow;
    if (bw) Object.assign(i.style, { border: c.border, inset: -bw + "px" });
    to.prepend(i);
    to.classList.add("mv-on", ...(ring ? ["mv-ring"] : []));
    p.classList.add("mv-iso");
    glide(from, i, ms);
    setTimeout(() => {
      i.remove();
      to.classList.remove("mv-on", "mv-ring");
      void to.offsetWidth;
      to.classList.remove("mv-still");
      if (!p.querySelector(".mv-on")) p.classList.remove("mv-iso");
    }, ms);
    return r;
  };
  const fold = (el, open, ms = 250, x) => {
    if (!el || !ready() || !el.getClientRects().length) return Promise.resolve();
    const c = getComputedStyle(el),
      p = x
        ? ["width", "paddingLeft", "paddingRight", "marginLeft", "marginRight"]
        : ["height", "paddingTop", "paddingBottom", "marginTop", "marginBottom"],
      par = el.parentElement,
      gap = parseFloat(getComputedStyle(par)[x ? "columnGap" : "rowGap"]) || 0,
      full = { opacity: 1 },
      zero = { opacity: 0 };
    p.forEach(k => {
      full[k] = c[k];
      zero[k] = "0px";
    });
    full[p[0]] = (x ? el.offsetWidth : el.offsetHeight) + "px";
    if (gap && par.childElementCount > 1) zero[p[3]] = -gap + "px";
    Object.assign(full, { minHeight: 0, minWidth: 0 });
    Object.assign(zero, { minHeight: 0, minWidth: 0 });
    el.style.overflow = "hidden";
    el.style.boxSizing = "border-box";
    if (x) el.style.flexShrink = 0;
    const a = el.animate(open ? [zero, full] : [full, zero], {
      duration: ms,
      easing: OUT,
      fill: open ? "backwards" : "both"
    });
    return a.finished
      .catch(() => {})
      .then(() => {
        if (!open) return;
        el.style.overflow = "";
        el.style.boxSizing = "";
      });
  };
  const text = (el, to, ms = 150, dx = 0) => {
    if (!el || el.textContent === to) return;
    const s = ready() && el.getClientRects().length ? snap(el) : null;
    el.textContent = to;
    if (s) swap(el.parentElement, s, el, ms, dx);
  };
  const icon = (el, html, ms = 200) => {
    const old = el.firstElementChild,
      s = old && ready() && el.getClientRects().length ? snap(old) : null;
    el.innerHTML = html;
    if (s) pop(el, s, el.firstElementChild, ms);
  };
  const count = (el, to, ms = 200, up) => {
    if (!el) return;
    const from = el.textContent;
    el.textContent = to;
    digits(el, from, ms, up);
  };
  return {
    OUT,
    IO,
    POP,
    ready,
    an,
    stop,
    snap,
    ghost,
    digits,
    swap,
    pop,
    trace,
    glide,
    lens,
    size,
    run,
    slide,
    fold,
    text,
    icon,
    count
  };
})();

const esc = s =>
  String(s ?? "").replace(
    /[&<>"']/g,
    c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]
  );

const r2 = n => Math.round((n + Number.EPSILON) * 100) / 100;

const MONTHS = [
  "janeiro",
  "fevereiro",
  "março",
  "abril",
  "maio",
  "junho",
  "julho",
  "agosto",
  "setembro",
  "outubro",
  "novembro",
  "dezembro"
];

const MON3 = MONTHS.map(m => m.slice(0, 3));
const pctFmt = v => (Math.round(v * 100) / 100).toLocaleString("pt-BR", { maximumFractionDigits: 2 }) + "%";

const CALC_TYPES = {
  performance: ["entrada", "saida", "diario", "economia", "cartao"],
  economizado: ["economia", "entrada"],
  custo: ["saida", "diario", "cartao"],
  diarioMedio: ["diario"]
};

const CALC_PREV = { performance: true, custo: true };

const CALCS = {
  performance: { t: "performance", list: "total por mês" },
  economizado: { t: "economizado", list: "total por mês" },
  custo: { t: "custo de vida", list: "total por mês" },
  diarioMedio: { t: "diário médio", list: "média por mês" }
};

const WD = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"];
const pad = n => String(n).padStart(2, "0");
const ymd = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

const parse = s => {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y, m - 1, d);
};

const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const dim = (y, m0) => new Date(y, m0 + 1, 0).getDate();
const miOf = d => d.getFullYear() * 12 + d.getMonth();

const miY = mi => Math.floor(mi / 12),
  miM = mi => ((mi % 12) + 12) % 12;

const miFirst = mi => `${miY(mi)}-${pad(miM(mi) + 1)}-01`;
const miLast = mi => `${miY(mi)}-${pad(miM(mi) + 1)}-${pad(dim(miY(mi), miM(mi)))}`;

const addMonthsClamp = (d, n, origDay) => {
  const t = new Date(d.getFullYear(), d.getMonth() + n, 1);
  return new Date(t.getFullYear(), t.getMonth(), Math.min(origDay, dim(t.getFullYear(), t.getMonth())));
};

const HOL = {};

function easter(y) {
  const a = y % 19,
    b = Math.floor(y / 100),
    c = y % 100,
    d = Math.floor(b / 4),
    e = b % 4,
    f = Math.floor((b + 8) / 25),
    g = Math.floor((b - f + 1) / 3),
    h = (19 * a + b - d - g + 15) % 30,
    i = Math.floor(c / 4),
    k = c % 4,
    l = (32 + 2 * e + 2 * i - h - k) % 7,
    m = Math.floor((a + 11 * h + 22 * l) / 451),
    mo = Math.floor((h + l - 7 * m + 114) / 31),
    da = ((h + l - 7 * m + 114) % 31) + 1;

  return new Date(y, mo - 1, da);
}

function holidays(y) {
  if (HOL[y]) return HOL[y];

  const set = new Set(
    ["01-01", "04-21", "05-01", "09-07", "10-12", "11-02", "11-15", "11-20", "12-25"].map(x => `${y}-${x}`)
  );

  set.add(ymd(addDays(easter(y), -2)));
  return (HOL[y] = set);
}

const isBiz = d => {
  const w = d.getDay();
  return w !== 0 && w !== 6 && !holidays(d.getFullYear()).has(ymd(d));
};

const nextBiz = d => {
  while (!isBiz(d)) d = addDays(d, 1);
  return d;
};

const prevBiz = d => {
  while (!isBiz(d)) d = addDays(d, -1);
  return d;
};

const shiftBiz = (d, mode) => (mode === "biz" ? nextBiz(d) : mode === "prev" ? prevBiz(d) : d);
const WDL = ["domingo", "segunda", "terça", "quarta", "quinta", "sexta", "sábado"];
const everyWD = w => `${w === 0 || w === 6 ? "todo" : "toda"} ${WDL[w]}`;

function nthBiz(y, m0, n) {
  let c = 0,
    lastB = null;

  for (let day = 1, L = dim(y, m0); day <= L; day++) {
    const d = new Date(y, m0, day);
    if (isBiz(d)) {
      c++;
      lastB = d;
      if (c === n) return d;
    }
  }

  return lastB;
}

function monthDate(mode, y, m0, day, nth) {
  if (mode === "nth") return nthBiz(y, m0, nth || 5);
  return shiftBiz(new Date(y, m0, Math.min(day, dim(y, m0))), mode);
}

const fmt = v =>
  (Math.abs(v) < 0.005 ? 0 : v).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const brl = v => (v < -0.004 ? "- R$ " : "R$ ") + fmt(Math.abs(v));

const dBR = s => {
  const d = parse(s);
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`;
};

const dShort = s => {
  const d = parse(s);
  return `${WD[d.getDay()]}, ${d.getDate()} ${MON3[d.getMonth()]}${d.getFullYear() !== NOW.getFullYear() ? " " + d.getFullYear() : ""}`;
};

const dLong = s => {
  const d = parse(s);
  return `${WD[d.getDay()]}, ${d.getDate()} de ${MONTHS[d.getMonth()]} de ${d.getFullYear()}`;
};

const uid = p => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

function abbr(v) {
  const a = Math.abs(v),
    s = v < -0.004 ? "-" : "";

  if (a < 1000) return s + Math.round(a);
  if (a < 1e6) return s + (a / 1000).toFixed(2) + "K";
  return s + (a / 1e6).toFixed(2) + "M";
}

const lsGet = (k, def) => {
  try {
    const v = localStorage.getItem(k);
    return v == null ? def : JSON.parse(v);
  } catch {
    return def;
  }
};

const lsSet = (k, v) => {
  try {
    localStorage.setItem(k, JSON.stringify(v));
  } catch {}
};

const NOW = new Date();
const TODAY = ymd(NOW);

setInterval(() => {
  if (ymd(new Date()) !== TODAY) location.reload();
}, 60000);

const CUR = miOf(NOW);

const MIN_MI = CUR - 60,
  MAX_MI = CUR + 60;

const NEG_SMALL = 500;
const TYPE_ORDER = ["entrada", "saida", "diario", "economia", "cartao"];

const TYPES = {
  entrada: { label: "entrada", col: "entradas", btn: "adicionar entrada" },
  saida: { label: "saída", col: "saídas", btn: "adicionar saída" },
  diario: { label: "diário", col: "diários", btn: "adicionar diário" },
  economia: { label: "economia", col: "economias", btn: "adicionar economia" },
  cartao: { label: "cartão", col: "cartão", btn: "adicionar no cartão" }
};

const GLYPH = (() => {
  const st = d =>
    `<svg viewBox="0 0 48 48" aria-hidden="true"><path d="${d}" fill="none" stroke="currentColor" stroke-width="6" stroke-linecap="butt" stroke-linejoin="miter"/></svg>`;

  const fl = d =>
    `<svg viewBox="0 0 48 48" aria-hidden="true"><path d="${d}" fill="currentColor" fill-rule="evenodd"/></svg>`;

  return {
    entrada: st("M15 21V33H27M15 33L33.879 14.121"),
    saida: st("M33 27V15H21M33 15L14.121 33.879"),
    diario: fl("M14 12H22A12 12 0 0 1 22 36H14ZM20 18V30H22A6 6 0 0 0 22 18Z"),
    economia: fl("M15 12H33V17.5H21V21.25H31.5V26.75H21V30.5H33V36H15Z"),
    all: fl(
      "M27 15A3 3 0 1 1 21 15A3 3 0 1 1 27 15ZM18 24A3 3 0 1 1 12 24A3 3 0 1 1 18 24ZM36 24A3 3 0 1 1 30 24A3 3 0 1 1 36 24ZM27 33A3 3 0 1 1 21 33A3 3 0 1 1 27 33Z"
    ),
    cartao: fl("M33 12H27A12 12 0 0 0 27 36H33V30H27A6 6 0 0 1 27 18H33Z")
  };
})();

function ti(type, lg) {
  const c = "ti ti-" + type + (lg ? " lg" : "");
  const lbl = type === "prev" ? "previsão de diário" : type === "all" ? "todas" : TYPES[type].label;
  const inner = type === "prev" ? "" : GLYPH[type];
  return `<span class="${c}" role="img" aria-label="${lbl}">${inner}</span>`;
}

const REP_LABEL = {
  none: "não repete",
  monthly: "mensalmente",
  weekly: "semanalmente",
  daily: "diariamente",
  yearly: "anualmente",
  installment: "parcelado"
};

const DEFAULT_PROFILE = { nome: "", sobrenome: "", email: "" };
const S = { txs: [], tags: [], cards: [], prev: [], profile: null, checkins: {}, loaded: false, mode: "local" };

const UI = {
  tab: "saldos",
  calcOpen: new Set(),
  sideCollapsed: lsGet("ae.side", false),
  hiddenCols: lsGet("ae.cols", {}),
  bStart: CUR,
  bEnd: CUR + 11,
  hzS: CUR,
  mCol: (v => (["all", ...TYPE_ORDER].includes(v) ? v : "all"))(lsGet("flux.mcol", "all")),
  tMonth: CUR,
  signedOut: false,
  autoToday: true
};

const isMobile = () => matchMedia("(max-width: 700px)").matches;
const prof = () => ({ ...DEFAULT_PROFILE, ...(S.profile || {}) });
let backend = null;
const chains = {};

function queue(key, fn) {
  chains[key] = (chains[key] || Promise.resolve()).then(fn, fn);
  return chains[key];
}

function onErr(e) {
  console.warn(e);
  toast("não deu para salvar agora. tente de novo em instantes", true);
}

const SUPABASE_URL = "https://ccxiuaqirickchmrowrz.supabase.co";

const SUPABASE_ANON_KEY =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImNjeGl1YXFpcmlja2NobXJvd3J6Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODYxMDg2NTQsImV4cCI6MjEwMTY4NDY1NH0.TiInMdno4_yvWK-c8mg6DY7IymPaJKrtN1CwS-8dm8U";

const SB_TABLE = "previsao_state";

let SB = null,
  SB_USER = null;

async function initStore() {
  let db = null,
    uidv = null;

  try {
    if (window.claude && window.claude.use) {
      const [d, u] = await Promise.all([window.claude.use("db"), window.claude.use("user")]);
      db = d;
      uidv = u ? await u.id() : null;
    }
  } catch (e) {
    console.warn(e);
  }

  if (db && uidv) return initDb(db, uidv);
  if (SUPABASE_URL && SUPABASE_ANON_KEY && !(window.claude && window.claude.use)) return initSupabase();
  initLocal();
}

function snapshotData() {
  return { txs: S.txs, cards: S.cards, prev: S.prev, profile: S.profile, checkins: S.checkins };
}

function applyData(d) {
  d = d || {};

  Object.assign(S, {
    txs: d.txs || [],
    tags: [],
    cards: d.cards || [],
    prev: d.prev || [],
    profile: d.profile || null,
    checkins: d.checkins || {}
  });
}

function memBackend(save) {
  const K = { tx: "txs", tags: "tags", cards: "cards", prev: "prev" };

  return {
    put: async (c, id, data) => {
      const arr = S[K[c]];
      const i = arr.findIndex(x => x.id === id);
      const doc = { id, ...data };
      if (i >= 0) arr[i] = doc;
      else arr.push(doc);
      save();
      dataChanged();
    },
    del: async (c, id) => {
      S[K[c]] = S[K[c]].filter(x => x.id !== id);
      save();
      dataChanged();
    },
    putProfile: async data => {
      S.profile = data;
      save();
      dataChanged();
    },
    putCheckins: async dates => {
      S.checkins = dates;
      save();
      dataChanged();
    }
  };
}

function loadScript(src) {
  return new Promise((res, rej) => {
    const s = document.createElement("script");
    s.src = src;
    s.onload = res;
    s.onerror = rej;
    document.head.appendChild(s);
  });
}

const CACHE_KEY = "flux.cache";
const isOnline = () => navigator.onLine !== false;
let NET = { offline: !isOnline(), dirty: false, relogin: false };
const PEND_KEY = "flux.pending";
const PENDING = new Set(lsGet(PEND_KEY, []));

const markPending = id => {
  if (S.mode !== "supabase" || PENDING.has(id)) return;
  PENDING.add(id);
  lsSet(PEND_KEY, [...PENDING]);
};

const isPending = id => PENDING.has(id) && (NET.offline || NET.relogin);

function setNet(p) {
  const was = NET.offline + "|" + NET.relogin;
  Object.assign(NET, p);

  if (p.dirty === false && PENDING.size) {
    PENDING.clear();
    lsSet(PEND_KEY, []);
    if (S.loaded) render();
  }

  if (was !== NET.offline + "|" + NET.relogin) renderNet();
}

function renderNet() {
  document.body.classList.toggle("relog", !!NET.relogin && !NET.offline);
  if (S.loaded) render();
}

let OFF_T = null;

window.addEventListener("offline", () => {
  clearTimeout(OFF_T);

  OFF_T = setTimeout(() => {
    if (!isOnline()) setNet({ offline: true });
  }, 4000);
});

window.addEventListener("online", () => {
  clearTimeout(OFF_T);
  setNet({ offline: false });
});

renderNet();

const T_TX = "flux_lancamentos",
  T_CARD = "flux_cartoes",
  T_PREV = "flux_previsoes",
  T_PERF = "flux_perfil",
  T_CHK = "flux_checkins";

const OPS_KEY = "flux.ops";
const toIso = v => new Date(v || Date.now()).toISOString();
const toMs = s => (s ? Date.parse(s) : Date.now());
const TX_CORE = ["id", "type", "desc", "value", "date", "cardId", "rep", "createdAt"];

const txRow = (u, t) => {
  const regras = {};
  for (const k in t) if (!TX_CORE.includes(k)) regras[k] = t[k];

  return {
    user_id: u,
    id: t.id,
    tipo: t.type,
    descricao: t.desc || "",
    valor: r2(+t.value || 0),
    data: t.date,
    cartao_id: t.cardId || null,
    repeticao: t.rep || "none",
    regras,
    criado_em: toIso(t.createdAt)
  };
};

const txDoc = r => ({
  ...(r.regras || {}),
  id: r.id,
  type: r.tipo,
  desc: r.descricao,
  value: +r.valor,
  date: r.data,
  cardId: r.cartao_id || "",
  rep: r.repeticao,
  createdAt: toMs(r.criado_em)
});

const cardRow = (u, c) => ({
  user_id: u,
  id: c.id,
  nome: c.name || "",
  cor: c.color || null,
  criado_em: toIso(c.createdAt)
});

const cardDoc = r => ({ id: r.id, name: r.nome, color: r.cor || "", createdAt: toMs(r.criado_em) });

const prevRow = (u, p) => {
  const { id, desc, value, createdAt, ...dados } = p;
  return { user_id: u, id, descricao: desc || "", valor: r2(+value || 0), dados, criado_em: toIso(createdAt) };
};

const prevDoc = r => ({
  ...(r.dados || {}),
  id: r.id,
  desc: r.descricao,
  value: +r.valor,
  createdAt: toMs(r.criado_em)
});

const perfRow = (u, p) => {
  const { nome, sobrenome, photo, defCard, email, ...preferencias } = p || {};

  return {
    user_id: u,
    nome: nome || "",
    sobrenome: sobrenome || "",
    foto: photo || null,
    cartao_padrao: defCard || null,
    preferencias
  };
};

const perfDoc = r => ({
  ...DEFAULT_PROFILE,
  ...(r.preferencias || {}),
  nome: r.nome,
  sobrenome: r.sobrenome,
  photo: r.foto || "",
  defCard: r.cartao_padrao || ""
});

async function selectAll(table, u, key = "id") {
  const out = [];

  for (let from = 0; ; from += 1000) {
    const { data, error } = await SB.from(table)
      .select("*")
      .eq("user_id", u)
      .order(key)
      .range(from, from + 999);
    if (error) throw error;
    out.push(...data);
    if (data.length < 1000) return out;
  }
}

async function fetchAll(u) {
  const [tx, cards, prev, chk, perf] = await Promise.all([
    selectAll(T_TX, u),
    selectAll(T_CARD, u),
    selectAll(T_PREV, u),
    selectAll(T_CHK, u, "dia"),
    SB.from(T_PERF)
      .select("*")
      .eq("user_id", u)
      .maybeSingle()
      .then(r => {
        if (r.error) throw r.error;
        return r.data;
      })
  ]);

  return { tx, cards, prev, chk, perf };
}

async function initSupabase() {
  S.mode = "supabase";

  try {
    navigator.storage && navigator.storage.persist && navigator.storage.persist();
  } catch {}

  let cache = lsGet(CACHE_KEY, null);
  if (cache && !cache.uid) cache = null;
  let oldDirty = cache && cache.dirty && !cache.v ? { uid: cache.uid, data: cache.data } : null;

  let saveT = null,
    saving = false,
    SEQ = 0;

  const OPS = lsGet(OPS_KEY, {}) || {};
  const pendingN = () => Object.keys(OPS).length;
  const saveOps = () => lsSet(OPS_KEY, OPS);

  const mark = key => {
    OPS[key] = ++SEQ + Date.now();
    saveOps();
  };

  const markAll = () => {
    S.txs.forEach(x => mark("tx:" + x.id));
    S.cards.forEach(x => mark("cards:" + x.id));
    S.prev.forEach(x => mark("prev:" + x.id));
    mark("profile");
    mark("checkins");
  };

  const writeCache = () => {
    if (!SB_USER) return;
    const dirty = pendingN() > 0;
    cache = { uid: SB_USER.id, email: SB_USER.email, data: snapshotData(), dirty, v: 2 };
    lsSet(CACHE_KEY, cache);
    setNet({ dirty });
  };

  const push = async () => {
    if (!SB_USER || !SB || !isOnline() || NET.relogin) return false;
    if (!pendingN()) {
      writeCache();
      return true;
    }
    if (saving) {
      schedulePush();
      return false;
    }
    saving = true;
    const u = SB_USER.id,
      sent = { ...OPS };
    const K = { tx: "txs", cards: "cards", prev: "prev" },
      T = { tx: T_TX, cards: T_CARD, prev: T_PREV },
      ROW = { tx: txRow, cards: cardRow, prev: prevRow };
    const ups = { tx: [], cards: [], prev: [] },
      dels = { tx: [], cards: [], prev: [] };
    for (const key of Object.keys(sent)) {
      if (key === "profile" || key === "checkins") continue;
      const i = key.indexOf(":"),
        c = key.slice(0, i),
        id = key.slice(i + 1);
      if (!K[c]) continue;
      const doc = S[K[c]].find(x => x.id === id);
      if (doc) ups[c].push(ROW[c](u, doc));
      else dels[c].push(id);
    }
    let ok = true;
    const run = async q => {
      try {
        const { error } = await q;
        if (error) throw error;
      } catch (e) {
        console.warn(e);
        ok = false;
      }
    };
    for (const c of ["cards", "tx", "prev"]) {
      for (let j = 0; j < ups[c].length; j += 500)
        await run(SB.from(T[c]).upsert(ups[c].slice(j, j + 500), { onConflict: "user_id,id" }));
      if (dels[c].length) await run(SB.from(T[c]).delete().eq("user_id", u).in("id", dels[c]));
    }
    if (sent.profile && S.profile) await run(SB.from(T_PERF).upsert(perfRow(u, S.profile), { onConflict: "user_id" }));
    if (sent.checkins) {
      const days = Object.keys(S.checkins || {}).filter(d => S.checkins[d]);
      await run(
        days.length
          ? SB.from(T_CHK)
              .delete()
              .eq("user_id", u)
              .not("dia", "in", `(${days.join(",")})`)
          : SB.from(T_CHK).delete().eq("user_id", u)
      );
      if (days.length)
        await run(
          SB.from(T_CHK).upsert(
            days.map(d => ({ user_id: u, dia: d })),
            { onConflict: "user_id,dia", ignoreDuplicates: true }
          )
        );
    }
    saving = false;
    if (!ok) {
      if (isOnline()) toast("não deu para salvar agora. tente de novo em instantes", true);
      writeCache();
      return false;
    }
    for (const k of Object.keys(sent)) if (OPS[k] === sent[k]) delete OPS[k];
    saveOps();
    writeCache();
    if (pendingN()) schedulePush();
    return !pendingN();
  };

  const schedulePush = () => {
    clearTimeout(saveT);
    saveT = setTimeout(push, 600);
  };

  const changed = key => {
    if (key) mark(key);
    writeCache();
    schedulePush();
    dataChanged();
  };

  const KC = { tx: "txs", cards: "cards", prev: "prev", tags: "tags" };

  backend = {
    put: async (c, id, data) => {
      const arr = S[KC[c]];
      const i = arr.findIndex(x => x.id === id);
      const doc = { id, ...data };
      if (i >= 0) arr[i] = doc;
      else arr.push(doc);
      changed(c === "tags" ? null : c + ":" + id);
    },
    del: async (c, id) => {
      S[KC[c]] = S[KC[c]].filter(x => x.id !== id);
      changed(c === "tags" ? null : c + ":" + id);
    },
    putProfile: async data => {
      S.profile = data;
      changed("profile");
    },
    putCheckins: async dates => {
      S.checkins = dates;
      changed("checkins");
    }
  };

  backend.setPassword = async pw => {
    if (!SB || !isOnline()) throw new Error("sem internet. conecte-se para trocar a senha");
    const { error } = await SB.auth.updateUser({ password: pw });
    if (error) throw error;
  };

  backend.setEmail = async email => {
    if (!SB || !isOnline()) throw new Error("sem internet. conecte-se para trocar o e-mail");
    const { data, error } = await SB.auth.updateUser(
      { email },
      { emailRedirectTo: DESTINO() }
    );
    if (error) throw error;
    const u = data && data.user;
    if (u && String(u.email).toLowerCase() === email) {
      SB_USER = u;
      if (S.profile) S.profile.email = u.email;
      writeCache();
      return true;
    }
    return false;
  };

  backend.signOut = async () => {
    clearTimeout(saveT);
    if (pendingN() && !(await push())) {
      toast(
        NET.relogin
          ? "entre de novo para sincronizar antes de sair"
          : "sem internet. conecte-se para sair sem perder o que você adicionou",
        true
      );
      return;
    }
    lsSet(CACHE_KEY, null);
    cache = null;
    for (const k of Object.keys(OPS)) delete OPS[k];
    saveOps();
    if (SB) await SB.auth.signOut({ scope: "local" });
    else {
      SB_USER = null;
      S.loaded = false;
      applyData(null);
      showAuth("login");
    }
  };

  backend.wipeAccount = async () => {
    const u = SB_USER.id;
    for (const t of [T_TX, T_PREV, T_CARD, T_CHK, T_PERF]) {
      const { error } = await SB.from(t).delete().eq("user_id", u);
      if (error) {
        console.warn(error);
        return false;
      }
    }
    try {
      await SB.from(SB_TABLE).delete().eq("user_id", u);
    } catch {}
    for (const k of Object.keys(OPS)) delete OPS[k];
    saveOps();
    return true;
  };

  const openFromCache = () => {
    SB_USER = { id: cache.uid, email: cache.email, user_metadata: {} };
    applyData(cache.data);
    if (S.profile) S.profile.email = cache.email;
    UI.autoToday = true;
    UI.tab = "saldos";
    UI.tMonth = CUR;
    hideAuth();
    S.loaded = true;
    setNet({ dirty: pendingN() > 0 });
    dataChanged();
  };

  if (cache) openFromCache();

  try {
    await loadScript("https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.js");
  } catch {
    if (cache) {
      window.addEventListener("online", () => location.reload(), { once: true });
      return;
    }
    toast("não deu para conectar agora. verifique sua internet", true);
    initLocal();
    return;
  }

  function marcarAuth(c, m) {
    const a = c.auth,
      re = new RegExp("\\+" + m + "@", "i");
    const com = e => (typeof e === "string" && e.includes("@") && !re.test(e) ? e.trim().replace(/@([^@]*)$/, "+" + m + "@$1") : e);
    const sem = u => (u && typeof u.email === "string" ? { ...u, email: u.email.replace(re, "@") } : u);
    const ses = s => (s && s.user ? { ...s, user: sem(s.user) } : s);
    const meu = u => !u || re.test(u.email || "");
    const dat = r => (r && r.data ? { ...r, data: { ...r.data, ...(r.data.user ? { user: sem(r.data.user) } : {}), ...(r.data.session ? { session: ses(r.data.session) } : {}) } } : r);
    const f = k => a[k].bind(a);
    const entrar = f("signInWithPassword"),
      criar = f("signUp"),
      trocar = f("resetPasswordForEmail"),
      repetir = f("resend"),
      mudar = f("updateUser"),
      sessao = f("getSession"),
      usuario = f("getUser"),
      ouvir = f("onAuthStateChange");
    a.signInWithPassword = o => entrar({ ...o, email: com(o.email) }).then(dat);
    a.signUp = o => criar({ ...o, email: com(o.email) }).then(dat);
    a.resetPasswordForEmail = (e, o) => trocar(com(e), o);
    a.resend = o => repetir({ ...o, email: com(o.email) });
    a.updateUser = (o, x) => mudar(o && o.email ? { ...o, email: com(o.email) } : o, x).then(dat);
    a.getSession = async () => {
      const r = await sessao();
      const s = r && r.data && r.data.session;
      if (s && !meu(s.user)) {
        await a.signOut({ scope: "local" });
        return { data: { session: null }, error: null };
      }
      return dat(r);
    };
    a.getUser = async t => {
      const r = await usuario(t);
      return r && r.data && r.data.user && !meu(r.data.user) ? { data: { user: null }, error: null } : dat(r);
    };
    a.onAuthStateChange = cb => ouvir((ev, s) => cb(ev, s && s.user && !meu(s.user) ? null : ses(s)));
    return c;
  }

  SB = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, storageKey: "flux-auth" }
  });
  marcarAuth(SB, "flux");

  const applyServer = d => {
    applyData({
      txs: d.tx.map(txDoc),
      cards: d.cards.map(cardDoc),
      prev: d.prev.map(prevDoc),
      profile: d.perf ? perfDoc(d.perf) : null,
      checkins: Object.fromEntries(d.chk.map(r => [r.dia, true]))
    });
  };

  const load = async () => {
    if (pendingN() && cache && cache.uid === SB_USER.id) {
      applyData(cache.data);
      S.profile && (S.profile.email = SB_USER.email);
      S.loaded = true;
      dataChanged();
      if (!(await push())) return;
    }
    if (!isOnline() || NET.relogin) {
      if (!S.loaded && cache && cache.uid === SB_USER.id) openFromCache();
      return;
    }
    const u = SB_USER.id;
    let d;
    try {
      d = await fetchAll(u);
    } catch (e) {
      console.warn(e);
      if (!S.loaded) toast("não deu para carregar seus dados. tente de novo", true);
      return;
    }
    if (!d.perf && !d.tx.length && !d.cards.length && !d.prev.length && !d.chk.length) {
      let old = null;
      if (cache && cache.uid === u && cache.dirty && !cache.v) old = cache.data;
      if (!old) {
        try {
          const r = await SB.from(SB_TABLE).select("data").eq("user_id", u).maybeSingle();
          old = r.data && r.data.data;
        } catch {}
      }
      if (!old) old = lsGet("ae.data", null);
      applyData(old);
      if (!S.profile)
        S.profile = {
          ...DEFAULT_PROFILE,
          nome: SB_USER.user_metadata?.nome || "",
          sobrenome: "",
          email: SB_USER.email
        };
      S.profile.email = SB_USER.email;
      markAll();
      S.loaded = true;
      writeCache();
      dataChanged();
      await push();
      return;
    }
    if (oldDirty && oldDirty.uid === u) {
      const old = oldDirty.data || {};
      oldDirty = null;
      const junta = (srv, loc) => {
        const m = new Map(srv.map(x => [x.id, x]));
        (loc || []).forEach(x => x && x.id && m.set(x.id, x));
        return [...m.values()];
      };
      const chkOld = Object.fromEntries(Object.entries(old.checkins || {}).filter(([, v]) => v));
      applyData({
        txs: junta(d.tx.map(txDoc), old.txs),
        cards: junta(d.cards.map(cardDoc), old.cards),
        prev: junta(d.prev.map(prevDoc), old.prev),
        profile: old.profile || (d.perf ? perfDoc(d.perf) : null),
        checkins: { ...Object.fromEntries(d.chk.map(r => [r.dia, true])), ...chkOld }
      });
      if (!S.profile)
        S.profile = {
          ...DEFAULT_PROFILE,
          nome: SB_USER.user_metadata?.nome || "",
          sobrenome: "",
          email: SB_USER.email
        };
      S.profile.email = SB_USER.email;
      markAll();
      S.loaded = true;
      writeCache();
      dataChanged();
      await push();
      return;
    }
    applyServer(d);
    if (!S.profile) {
      S.profile = { ...DEFAULT_PROFILE, nome: SB_USER.user_metadata?.nome || "", sobrenome: "", email: SB_USER.email };
      mark("profile");
    }
    S.profile.email = SB_USER.email;
    S.loaded = true;
    writeCache();
    dataChanged();
    if (pendingN()) schedulePush();
  };

  let synced = false;

  const onSession = async session => {
    if (session && session.user) {
      const same = SB_USER && SB_USER.id === session.user.id;
      if (same && synced) return;
      if (!same && cache && cache.uid !== session.user.id) {
        lsSet(CACHE_KEY, null);
        cache = null;
        for (const k of Object.keys(OPS)) delete OPS[k];
        saveOps();
      }
      SB_USER = session.user;
      synced = true;
      setNet({ relogin: false });
      if (!same) {
        UI.autoToday = true;
        UI.tab = "saldos";
        UI.tMonth = CUR;
      }
      hideAuth();
      await load();
      iaPedido();
    } else {
      if (cache && !lsGet(CACHE_KEY, null)) cache = null;
      if (cache) {
        synced = false;
        if (!S.loaded || !SB_USER || SB_USER.id !== cache.uid) openFromCache();
        setNet({ relogin: isOnline() });
        tryRecover();
        return;
      }
      synced = false;
      SB_USER = null;
      S.loaded = false;
      applyData(null);
      setNet({ dirty: false, relogin: false });
      showAuth("login");
    }
  };

  let recovering = false;

  async function tryRecover() {
    if (recovering || !SB || !isOnline()) return false;
    recovering = true;
    let session = null;
    try {
      ({
        data: { session }
      } = await SB.auth.getSession());
    } catch {}
    recovering = false;
    if (session && session.user) {
      await onSession(session);
      return true;
    }
    setNet({ relogin: isOnline() && !!cache });
    return false;
  }

  window.fluxRelogin = async () => {
    if (await tryRecover()) return;
    showAuth("login", { email: cache && cache.email, back: true });
  };

  SB.auth.onAuthStateChange((ev, session) => {
    if (ev === "PASSWORD_RECOVERY") {
      SB_USER = session?.user || null;
      showAuth("newpass");
      return;
    }
    if (
      ev === "SIGNED_IN" ||
      ev === "SIGNED_OUT" ||
      ev === "INITIAL_SESSION" ||
      (ev === "TOKEN_REFRESHED" && NET.relogin)
    )
      onSession(session);
  });
  confirmaLink(SB.auth);

  window.addEventListener("online", async () => {
    if (!SB_USER) return;
    if (NET.relogin || !synced) {
      await tryRecover();
      return;
    }
    try {
      await SB.auth.getSession();
    } catch {}
    if (pendingN()) await push();
    else await load();
  });

  const refresh = async () => {
    let d;
    try {
      d = await fetchAll(SB_USER.id);
    } catch {
      return;
    }
    if (saving || pendingN() || (!d.perf && !d.tx.length)) return;
    const before = JSON.stringify(snapshotData());
    applyServer(d);
    S.profile && (S.profile.email = SB_USER.email);
    if (JSON.stringify(snapshotData()) !== before) {
      writeCache();
      dataChanged();
    }
  };

  document.addEventListener("visibilitychange", async () => {
    if (document.visibilityState !== "visible" || !SB_USER || saving || !isOnline()) return;
    if (NET.relogin || !synced) {
      await tryRecover();
      return;
    }
    if (pendingN()) {
      await push();
      return;
    }
    await refresh();
  });
}

function initDb(db, userId) {
  S.mode = "db";
  const root = db.doc(`data/users/${userId}/profile`);
  const chk = db.doc(`data/users/${userId}/checkins`);
  const colls = { txs: "tx", tags: "tags", cards: "cards", prev: "prev" };
  const waiting = new Set([...Object.keys(colls), "profile", "checkins"]);

  const done = k => {
    waiting.delete(k);
    if (!waiting.size && !S.loaded) {
      S.loaded = true;
    }
    dataChanged();
  };

  for (const [k, c] of Object.entries(colls)) {
    root.collection(c).onSnapshot(
      snap => {
        S[k] = snap.docs.map(d => ({ id: d.id, ...d.data() }));
        done(k);
      },
      e => {
        console.warn(e);
        done(k);
      }
    );
  }

  root.onSnapshot(
    s => {
      S.profile = s.exists ? { ...s.data() } : null;
      done("profile");
    },
    e => {
      console.warn(e);
      done("profile");
    }
  );

  chk.onSnapshot(
    s => {
      S.checkins = s.exists ? { ...(s.data().dates || {}) } : {};
      done("checkins");
    },
    e => {
      console.warn(e);
      done("checkins");
    }
  );

  backend = {
    put: (c, id, data) => queue(c + id, () => root.collection(c).doc(id).set(data)).catch(onErr),
    del: (c, id) => queue(c + id, () => root.collection(c).doc(id).delete()).catch(onErr),
    putProfile: data => queue("profile", () => root.set(data)).catch(onErr),
    putCheckins: dates => queue("checkins", () => chk.set({ dates })).catch(onErr)
  };
}

function initLocal() {
  S.mode = "local";
  hideAuth();
  applyData(lsGet("ae.data", null));
  backend = memBackend(() => lsSet("ae.data", snapshotData()));
  S.loaded = true;
  dataChanged();
}

const stripId = o => {
  const { id, ...rest } = o;
  return rest;
};

function tagMap() {
  const m = {};
  for (const t of S.tags) m[t.id] = t;
  return m;
}

function ignores(tx, part, tm) {
  return (tx.tags || []).some(id => tm[id] && tm[id].ignore && tm[id].ignore[part]);
}

function txRule(tx) {
  const rep = tx.rep || "none",
    m = tx.mday || "same";

  if (rep === "none" || (rep === "installment" && !tx.mday)) return "same";
  if (rep === "daily") return m === "biz" ? "biz" : "same";
  if (m === "nth") return rep === "monthly" || rep === "installment" ? "nth" : "same";
  return m === "biz" || m === "prev" ? m : "same";
}

function txBase(tx) {
  const start = parse(tx.date),
    rule = txRule(tx);

  if ((rule === "biz" || rule === "prev") && tx.rep !== "daily") {
    if (tx.bdate) return parse(tx.bdate);
    if (tx.aday)
      return new Date(
        start.getFullYear(),
        start.getMonth(),
        Math.min(tx.aday, dim(start.getFullYear(), start.getMonth()))
      );
  }

  return start;
}

const isResg = tx => tx.type === "economia" && !!tx.resg;

function expand(tx, from, to, cb) {
  if (!tx.date) return;

  const start = parse(tx.date),
    rule = txRule(tx),
    base = txBase(tx);

  const od = rule !== "same" && tx.aday && tx.rep !== "weekly" ? tx.aday : base.getDate();
  const skip = tx.skip && tx.skip.length ? new Set(tx.skip) : null;
  const rep = tx.rep || "none";

  let count =
    rep === "none"
      ? 1
      : rep === "installment"
        ? Math.max(1, tx.installments | 0)
        : tx.until === "count"
          ? Math.max(1, tx.count | 0)
          : Infinity;

  const inst = rep === "installment";
  const per = inst ? r2(Math.floor((tx.value / count) * 100) / 100) : tx.value;
  const sg = isResg(tx) ? -1 : 1;

  const emit = (d, i, b) => {
    const s = ymd(d);
    if (s > to) return false;
    if (tx.endBefore && s >= tx.endBefore) return false;
    if (s < from || (skip && skip.has(s))) return true;
    const v = inst && i === count - 1 ? r2(tx.value - per * (count - 1)) : per;
    return cb(s, sg * v, i + 1, count, ymd(b)) !== false;
  };

  if (rep === "daily" && rule === "biz") {
    let d = nextBiz(new Date(start)),
      i = 0;
    if (count === Infinity) {
      const f = parse(from);
      if (f > d) {
        d = nextBiz(f);
        i = 1;
      }
    }
    for (; i < count; i++) {
      if (!emit(d, i, d)) break;
      d = nextBiz(addDays(d, 1));
    }
    return;
  }

  let i0 = 0;

  if (count === Infinity || count > 400) {
    const f = parse(from);
    if (rep === "daily") i0 = Math.max(0, Math.round((f - base) / 864e5) - 1);
    else if (rep === "weekly") i0 = Math.max(0, Math.floor((f - base) / (864e5 * 7)) - 1);
    else if (rep === "monthly") i0 = Math.max(0, miOf(f) - miOf(base) - 1);
    else if (rep === "yearly") i0 = Math.max(0, f.getFullYear() - base.getFullYear() - 1);
  }

  for (let i = i0; i < count; i++) {
    let d, b;
    if (rep === "none") d = b = start;
    else if ((rep === "monthly" || inst) && rule !== "same") {
      const t = new Date(base.getFullYear(), base.getMonth() + i, 1);
      d = monthDate(rule, t.getFullYear(), t.getMonth(), od, tx.nth);
      b =
        rule === "nth" ? d : new Date(t.getFullYear(), t.getMonth(), Math.min(od, dim(t.getFullYear(), t.getMonth())));
    } else if (rep === "monthly" || inst) d = b = addMonthsClamp(base, i, od);
    else if (rep === "yearly") {
      b = addMonthsClamp(base, 12 * i, od);
      d = shiftBiz(b, rule);
    } else if (rep === "weekly") {
      b = addDays(base, 7 * i);
      d = shiftBiz(b, rule);
    } else d = b = addDays(base, i);
    if (!emit(d, i, b)) break;
  }
}

function occs(from, to) {
  const out = [];
  for (const tx of S.txs) expand(tx, from, to, (date, value, n, total) => out.push({ tx, date, value, n, total }));
  return out;
}

let CALC = null;

function calc() {
  if (CALC) return CALC;
  const tm = tagMap();
  const gEnd = miLast(MAX_MI);
  let gStart = miFirst(MIN_MI);
  for (const tx of S.txs) if (tx.date && tx.date < gStart) gStart = tx.date;
  const day = {};

  for (const tx of S.txs) {
    const ig = ignores(tx, "saldos", tm);
    expand(tx, gStart, gEnd, (d, v) => {
      const o = day[d] || (day[d] = { entrada: 0, saida: 0, diario: 0, economia: 0, cartao: 0, bal: 0 });
      o[tx.type] = r2(o[tx.type] + v);
      if (!ig) o.bal = r2(o.bal + (tx.type === "entrada" ? v : -v));
    });
  }

  const saldo = {};
  const pd = perDayPrev();
  let run = 0;

  for (let d = parse(gStart), end = parse(gEnd); d <= end; d = addDays(d, 1)) {
    const k = ymd(d);
    if (day[k]) run = r2(run + day[k].bal);
    if (pd && k > TODAY) run = r2(run - pd);
    saldo[k] = run;
  }

  CALC = { day, saldo, pd };
  return CALC;
}

const saldoOf = d => {
  const c = calc();
  return c.saldo[d] ?? 0;
};

const saldoCls = v => (Math.abs(v) < 0.005 ? "s-zero" : v > 0 ? "s-pos" : v > -NEG_SMALL ? "s-neg1" : "s-neg2");

function prevTotal() {
  return r2(S.prev.reduce((a, p) => a + (+p.value || 0), 0));
}

const defCardId = () => {
  if (S.cards.length === 1) return S.cards[0].id;
  const d = prof().defCard;
  return d && S.cards.some(c => c.id === d) ? d : "";
};

const prevDiv = () => {
  const n = +prof().prevDias;
  return n >= 28 && n <= 31 ? n : 30;
};

function perDayPrev() {
  return r2(prevTotal() / prevDiv());
}

function cellVal(o, t, ds) {
  const real = o ? o[t] : 0;
  const fc = t === "diario" && ds > TODAY ? perDayPrev() : 0;
  return { v: r2(real + fc), real, fc };
}

function prevDaysIn(mi) {
  const n = dim(miY(mi), miM(mi));
  if (mi < CUR) return 0;
  if (mi > CUR) return n;
  return n - NOW.getDate();
}

function monthStats(mi) {
  const tm = tagMap();
  const list = occs(miFirst(mi), miLast(mi));

  const sum = part => {
    const o = { entrada: 0, saida: 0, diario: 0, economia: 0, cartao: 0 };
    for (const x of list) if (!part || !ignores(x.tx, part, tm)) o[x.tx.type] = r2(o[x.tx.type] + x.value);
    return o;
  };

  const all = sum(null);
  const days = dim(miY(mi), miM(mi));

  const pdv = perDayPrev(),
    P = r2(pdv * prevDaysIn(mi));

  const pf = sum("performance"),
    ec = sum("economizado"),
    cv = sum("custo"),
    dm = sum("diarioMedio");

  const passed = mi < CUR ? days : mi > CUR ? 0 : NOW.getDate();

  return {
    list,
    all,
    days,
    P,
    perDay: pdv,
    passed,
    performance: r2(pf.entrada - pf.saida - pf.diario - pf.economia - pf.cartao - P),
    econPct: ec.entrada > 0 ? (ec.economia / ec.entrada) * 100 : 0,
    econVal: ec.economia,
    econBase: ec.entrada,
    custo: r2(cv.saida + cv.diario + cv.cartao + P),
    custoBase: cv.entrada,
    diarioMedio: r2(dm.diario / (passed || days)),
    diarioTot: dm.diario,
    diarioDias: passed || days
  };
}

function saveTx(id, data) {
  markPending(id);
  return backend.put("tx", id, data);
}

function delTx(id) {
  return backend.del("tx", id);
}

function toggleCheckin(d) {
  const next = { ...S.checkins };

  if (next[d]) delete next[d];
  else next[d] = true;

  S.checkins = next;
  UI.popCheck = next[d] ? d : null;
  if (!next[d])
    $$(`[data-act="check"][data-d="${d}"] .check`).forEach(c => {
      const host = c.parentElement,
        s = MV.snap(c);
      c.remove();
      requestAnimationFrame(() =>
        requestAnimationFrame(() => {
          const to = host.isConnected ? host : $$(`[data-act="check"][data-d="${d}"]`).find(x => x.getClientRects().length);
          if (to) MV.ghost(to, s, [{ opacity: 1 }, { opacity: 0 }], 200);
        })
      );
    });
  render();

  setTimeout(() => {
    UI.popCheck = null;
  }, 600);

  backend.putCheckins(next);
}

function saveProfile(patch) {
  const p = { ...prof(), ...patch };
  S.profile = p;
  backend.putProfile(p);
  dataChanged();
}

let renderQueued = false;

function dataChanged() {
  CALC = null;
  render();
}

function render() {
  if (renderQueued) return;
  renderQueued = true;

  requestAnimationFrame(() => {
    renderQueued = false;
    renderAll();
    if (typeof refreshScreens === "function") refreshScreens();
  });
}

const I = {
  saldos:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="3"/><path d="M3 10h18M9 10v10M15 10v10"/></svg>',
  totais:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/></svg>',
  menu: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 7h16M4 12h16M4 17h16"/></svg>',
  add: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 8v8M8 12h8"/></svg>',
  horizonte:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 17l5-5 4 3 8-8"/><path d="M15 7h5v5"/></svg>',
  cal: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="3" y="4.5" width="18" height="16.5" rx="3"/><path d="M8 2.5v4M16 2.5v4"/></svg>',
  left: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M15 18l-6-6 6-6"/></svg>',
  right:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18l6-6-6-6"/></svg>',
  x: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
  pencil:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/></svg>',
  trash:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6M10 11v6M14 11v6"/></svg>',
  back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M19 12H5M12 19l-7-7 7-7"/></svg>',
  eye: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7S1 12 1 12z"/><circle cx="12" cy="12" r="3"/></svg>',
  eyeOff:
    '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M17.9 17.9A10.8 10.8 0 0 1 12 19C5 19 1 12 1 12a19.6 19.6 0 0 1 5.1-5.9M9.9 5.2A10 10 0 0 1 12 5c7 0 11 7 11 7a19.7 19.7 0 0 1-2.2 3.2M1 1l22 22"/><path d="M14.1 14.1a3 3 0 1 1-4.2-4.2"/></svg>',
  chev: '<svg class="chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18l6-6-6-6"/></svg>',
  checkW:
    '<svg viewBox="0 0 10 10" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path pathLength="1" d="M1.5 5.2l2.2 2.2L8.5 2.6"/></svg>',
  user: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/></svg>',
  card: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="2" y="5" width="20" height="14" rx="3"/><path d="M2 10h20M6 15h4"/></svg>',
  gear: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>',
  out: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/></svg>'
};

function toast(msg, err) {
  if (!err) return;
  const m = modals[modals.length - 1];

  if (!m) {
    console.warn(msg);
    return;
  }

  let box = $(".form-err", m.el);

  if (!box) {
    box = document.createElement("p");
    box.className = "form-err";
    box.setAttribute("role", "alert");
    $(".modal-body, .scr-body", m.el).prepend(box);
  }

  box.textContent = msg;
  box.scrollIntoView({ block: "nearest" });
}

let popClose = null;
let popAnchor = null;

function openPopover(anchor, html, { width, onMount, align = "below" } = {}) {
  if (popClose && popAnchor === anchor) {
    closePopover();
    return null;
  }

  closePopover();
  const root = $("#pop-root");
  const el = document.createElement("div");
  el.className = "popover";
  el.innerHTML = html;
  if (width) el.style.width = width + "px";
  root.appendChild(el);
  const r = anchor.getBoundingClientRect();

  const vw = innerWidth,
    vh = innerHeight,
    m = 12;

  const w = el.offsetWidth,
    h = el.scrollHeight;

  let left, top;

  if (align === "right") {
    left = r.right + 8;
    top = r.top;
  } else {
    left = r.left;
    top = r.bottom + 6;
  }

  if (left + w > vw - m) left = Math.max(m, align === "right" ? r.left - w - 8 : r.right - w);

  const nav = $("#bottom-nav"),
    navTop = nav && nav.offsetHeight && !modals.length ? nav.getBoundingClientRect().top : vh;

  const bottom = Math.min(vh - m, navTop - 10);
  if (top + h > bottom) top = Math.max(m, bottom - h);
  el.style.left = left + "px";
  el.style.top = top + "px";
  el.style.maxHeight = bottom - top + "px";

  const off = e => {
    if (!el.contains(e.target) && !anchor.contains(e.target)) closePopover();
  };

  setTimeout(() => document.addEventListener("pointerdown", off), 0);
  popAnchor = anchor;

  popClose = () => {
    document.removeEventListener("pointerdown", off);
    el.remove();
    popClose = null;
    popAnchor = null;
  };

  onMount && onMount(el);
  return el;
}

function closePopover() {
  popClose && popClose();
}

const modals = [];

function openModal({ title, body, foot, wide, onMount, onClose, headExtra, cls }) {
  const ov = document.createElement("div");
  ov.className = "overlay" + (cls === "sheet" ? " ov-sheet" : "") + (cls === "form-modal" ? " ov-form" : "");

  ov.innerHTML = `<div class="modal ${wide ? "wide" : ""} ${cls || ""}" role="dialog" aria-modal="true" aria-label="${esc(title)}">
    <div class="modal-head"><h2>${esc(title)}</h2>${headExtra || ""}</div>
    <div class="modal-body">${body}</div>${foot ? `<div class="modal-foot">${foot}</div>` : ""}${cls === "sheet" ? `<div class="sheet-cancel"><button class="btn-link" data-close>cancelar</button></div>` : ""}</div>`;

  $("#modal-root").appendChild(ov);

  const api = {
    el: ov.firstElementChild,
    close() {
      closePopover();
      ov.remove();
      const i = modals.indexOf(api);
      if (i >= 0) modals.splice(i, 1);
      onClose && onClose();
    },
    setBody(html) {
      $(".modal-body", ov).innerHTML = html;
    }
  };

  modals.push(api);

  ov.addEventListener("pointerdown", e => {
    if (e.target === ov) api.close();
  });

  ov.querySelectorAll("[data-close]").forEach(b => (b.onclick = () => api.close()));
  onMount && onMount(api.el, api);
  const f = $("input,textarea,select", api.el);
  if (f && !f.readOnly) setTimeout(() => f.focus(), 30);
  return api;
}

function openSheet(opts) {
  return openModal({ ...opts, cls: "sheet" });
}

function confirmBox({ title, text, ok = "confirmar", danger = true }) {
  return new Promise(res => {
    let done = false;
    const m = openModal({
      title,
      body: `<p class="dialog-text">${text}</p>`,
      foot: `<button class="dbtn ${danger ? "danger" : ""}" data-ok>${esc(ok)}</button><button class="btn-link" data-no>cancelar</button>`,
      onClose: () => {
        if (!done) res(false);
      },
      cls: "cmodal"
    });
    $("[data-no]", m.el).onclick = () => m.close();
    $("[data-ok]", m.el).onclick = () => {
      done = true;
      m.close();
      res(true);
    };
  });
}

document.addEventListener("keydown", e => {
  if (e.key !== "Escape") return;
  if (popClose) return closePopover();
  if (modals.length) return modals[modals.length - 1].close();
  if (PANEL.open) closePanel();
});

const EDGE_W = 24;

function backTarget() {
  if (popClose) return { el: null, go: closePopover };

  if (modals.length) {
    const m = modals[modals.length - 1];
    return { el: m.el, go: () => m.close() };
  }

  if (QK) return { el: $(".qk-box", QK.el), go: closeQuick, early: true };

  if (PANEL.open)
    return {
      el: $("#drawer-root .drawer"),
      go: () => {
        if (PANEL.calcF) backToCalc();
        else closePanel();
      }
    };

  if (isMobile() && UI.tab === "horizonte") return { el: $("#view"), go: () => goTab("saldos") };
  return null;
}

let EDGE = null;

document.addEventListener(
  "touchstart",
  e => {
    EDGE = null;
    if (!isMobile() || e.touches.length !== 1) return;
    const t = e.touches[0];
    if (t.clientX >= EDGE_W) return;
    if (e.target.closest && e.target.closest(".hzh-chips")) return;
    const bt = backTarget();
    if (!bt) return;
    EDGE = { ...bt, x0: t.clientX, y0: t.clientY, dx: 0, axis: null, v: 0, lx: t.clientX, lt: performance.now() };
  },
  { passive: true, capture: true }
);

document.addEventListener(
  "touchmove",
  e => {
    if (!EDGE) return;

    const t = e.touches[0],
      dx = t.clientX - EDGE.x0,
      dy = t.clientY - EDGE.y0;

    if (!EDGE.axis) {
      if (Math.abs(dx) + Math.abs(dy) < 8) return;
      EDGE.axis = dx > 0 && Math.abs(dx) > Math.abs(dy) ? "x" : "y";
      if (EDGE.axis !== "x") {
        EDGE = null;
        return;
      }
      if (EDGE.el) EDGE.el.style.transition = "none";
    }

    e.preventDefault();
    e.stopPropagation();
    const now = performance.now();
    EDGE.v = (t.clientX - EDGE.lx) / Math.max(1, now - EDGE.lt);
    EDGE.lx = t.clientX;
    EDGE.lt = now;
    EDGE.dx = Math.max(0, dx);
    if (EDGE.el) EDGE.el.style.transform = `translate3d(${EDGE.dx}px,0,0)`;
  },
  { passive: false, capture: true }
);

const edgeEnd = () => {
  const E = EDGE;
  EDGE = null;
  if (!E || E.axis !== "x") return;

  const w = innerWidth,
    commit = E.dx > w * 0.33 || (E.v > 0.35 && E.dx > 30);

  const el = E.el;

  if (!el) {
    if (commit) E.go();
    return;
  }

  el.style.transition = "transform .28s cubic-bezier(.2,.85,.25,1)";
  el.style.transform = `translate3d(${commit ? w : 0}px,0,0)`;

  if (commit && E.early) {
    E.go();
    return;
  }

  setTimeout(() => {
    if (commit) E.go();
    el.style.transition = "";
    el.style.transform = "";
  }, 290);
};

document.addEventListener("touchend", edgeEnd, { capture: true });
document.addEventListener("touchcancel", edgeEnd, { capture: true });
let LAST_T = null;

function applyTheme() {
  const pref = (S.profile && S.profile.theme) || lsGet("ae.theme", null) || "dark";
  if (S.profile && S.profile.theme) lsSet("ae.theme", S.profile.theme);
  let t = pref;

  if (pref === "system") {
    const vt = document.documentElement.getAttribute("data-theme");
    t = vt === "light" || vt === "dark" ? vt : matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  }

  document.documentElement.classList.toggle("light", t === "light");
  let tc = document.querySelector('meta[name="theme-color"]');

  if (!tc) {
    tc = document.createElement("meta");
    tc.name = "theme-color";
    document.head.appendChild(tc);
  }

  tc.content = t === "light" ? "#FFFFFF" : "#000000";
  if (LAST_T && LAST_T !== t) repaintTopBar(t === "light" ? "#FFFFFF" : "#000000");
  if (LAST_T && LAST_T !== t && QK) QK.tone();
  LAST_T = t;
}

function repaintTopBar(color) {
  const top = SCREENS[SCREENS.length - 1];
  if (!top || !isMobile() || !top.el.isConnected) return;
  color = color || getComputedStyle(top.el).backgroundColor;
  if (top.tint && top.tint.dataset.c === color) return;
  $$(".top-tint").forEach(x => x.remove());
  const d = document.createElement("div");
  d.className = "top-tint" + (top.el.classList.contains("over") ? " over" : "");
  d.setAttribute("aria-hidden", "true");
  d.style.backgroundColor = d.dataset.c = color;
  document.body.appendChild(d);
  top.tint = d;
}

matchMedia("(prefers-color-scheme: dark)").addEventListener?.("change", applyTheme);

new MutationObserver(applyTheme).observe(document.documentElement, {
  attributes: true,
  attributeFilter: ["data-theme"]
});

const TITLES = { saldos: "saldos", horizonte: "horizonte", buscar: "buscar", totais: "totais", menu: "menu" };

function renderSidebar() {
  const nb = (tab, label) =>
    `<button class="nav-btn ${UI.tab === tab ? "active" : ""}" data-tab="${tab}" data-stip="${tab}" aria-label="${label}" ${UI.tab === tab ? 'aria-current="page"' : ""}>${I[tab]}<span class="t">${label}</span></button>`;

  $("#nav-main").innerHTML =
    nb("saldos", "saldos") + nb("buscar", "buscar") + nb("totais", "totais") + nb("menu", "menu");

  $("#nav-short").innerHTML =
    `<button class="nav-btn" id="btn-add" data-stip="add" aria-label="adicionar movimentação" aria-haspopup="menu">${I.add}<span class="t">adicionar</span></button>
     <button class="nav-btn" id="btn-today" data-stip="hoje" aria-label="ir para hoje, dia ${NOW.getDate()}"><span class="cal-ico">${I.cal}<b>${NOW.getDate()}</b></span><span class="t">ir para hoje</span></button>` +
    nb("horizonte", "horizonte");

  $("#sidebar").classList.toggle("collapsed", !!UI.sideCollapsed);

  if (!$("#side-ind")) {
    const d = document.createElement("span");
    d.id = "side-ind";
    d.className = "side-ind";
    d.setAttribute("aria-hidden", "true");
    $("#sidebar").prepend(d);
  }

  $("#btn-collapse").setAttribute(
    "aria-label",
    UI.sideCollapsed ? "deixar barra lateral aberta" : "recolher barra lateral"
  );

  $("#side-open").setAttribute("role", UI.sideCollapsed ? "button" : "presentation");
  $("#side-open").setAttribute("aria-label", UI.sideCollapsed ? "abrir barra lateral" : "");
}

function placePill(pill, on, box, vertical) {
  if (!pill) return;

  if (!on || !on.offsetWidth) {
    pill.classList.remove("on");
    return;
  }

  const r = on.getBoundingClientRect(),
    b = box.getBoundingClientRect();

  const to = vertical
    ? { left: r.left - b.left + box.scrollLeft, top: r.top - b.top + box.scrollTop, width: r.width, height: r.height }
    : { left: on.offsetLeft, top: on.offsetTop, width: on.offsetWidth, height: on.offsetHeight };

  const first = !pill.classList.contains("on");
  if (first) pill.style.transition = "none";
  pill.style.left = to.left + "px";
  pill.style.width = to.width + "px";

  if (vertical) {
    pill.style.top = to.top + "px";
    pill.style.height = to.height + "px";
  }

  pill.classList.add("on");

  if (first) {
    pill.getBoundingClientRect();
    pill.style.transition = "";
  }
}

function placeTabPills() {
  const nav = $("#bottom-nav"),
    side = $("#sidebar");

  if (nav && !nav.classList.contains("dragging")) placePill($(".bn-ind", nav), $(".bn.active", nav), nav, false);
  if (side) placePill($("#side-ind"), $(".nav-btn.active", side), side, true);
}

$("#sidebar").addEventListener("click", e => {
  const t = e.target.closest("[data-tab]");

  if (t) {
    goTab(t.dataset.tab);
    return;
  }

  if (e.target.closest("#btn-add")) openAddMenu(e.target.closest("#btn-add"));
  if (e.target.closest("#btn-today")) goToday();

  if (
    e.target.closest("#btn-collapse") ||
    (e.target.closest("#side-open") && UI.sideCollapsed && !$("#sidebar").classList.contains("peek"))
  )
    toggleSide();
});

let SIDE_NOPEEK = false,
  SIDE_PT = 0,
  SIDE_AT = 0;

function toggleSide() {
  const sb = $("#sidebar");

  if (sb.classList.contains("peek")) {
    sb.classList.remove("peek");
    UI.sideCollapsed = false;
  } else {
    UI.sideCollapsed = !UI.sideCollapsed;
    if (UI.sideCollapsed) SIDE_NOPEEK = sb.matches(":hover");
  }

  lsSet("ae.side", UI.sideCollapsed);
  hideSideTip();
  clearTimeout(SIDE_AT);
  sb.classList.toggle("sb-open", !UI.sideCollapsed);
  if (!UI.sideCollapsed) SIDE_AT = setTimeout(() => sb.classList.remove("sb-open"), 450);
  render();
}

$("#sidebar").addEventListener("mouseenter", () => {
  if (!UI.sideCollapsed || SIDE_NOPEEK || isMobile() || !matchMedia("(hover: hover)").matches) return;
  clearTimeout(SIDE_PT);

  SIDE_PT = setTimeout(() => {
    hideSideTip();
    $("#sidebar").classList.add("peek");
  }, 280);
});

$("#sidebar").addEventListener("mouseleave", () => {
  clearTimeout(SIDE_PT);
  SIDE_NOPEEK = false;
  $("#sidebar").classList.remove("peek");
});

const SIDE_K = (...k) => `<span class="ks">${k.map(x => `<kbd>${x}</kbd>`).join("")}</span>`;

function sideTipHtml(key, collapsed) {
  const hz = new Date(NOW.getFullYear(), NOW.getMonth() + 11, 1),
    yy = d => String(d.getFullYear()).slice(2);

  return {
    saldos: "saldos " + SIDE_K("g", "s"),
    buscar: "buscar " + SIDE_K("g", "b"),
    totais: "totais " + SIDE_K("g", "t"),
    menu: "menu " + SIDE_K("g", "m"),
    add: "adicionar " + SIDE_K("n"),
    hoje: `ir para hoje <em>${WDL[NOW.getDay()]}, ${pad(NOW.getDate())}/${pad(NOW.getMonth() + 1)}</em>`,
    horizonte: `horizonte <em>${MON3[NOW.getMonth()]}/${yy(NOW)} a ${MON3[hz.getMonth()]}/${yy(hz)}</em>`,
    abrir: "abrir barra lateral " + SIDE_K("ctrl", "\\"),
    toggle: (collapsed ? "deixar aberta " : "recolher barra lateral ") + SIDE_K("ctrl", "\\")
  }[key];
}

let SIDE_TT = 0,
  SIDE_TFOR = null;

function hideSideTip() {
  clearTimeout(SIDE_TT);
  SIDE_TFOR = null;
  $("#side-tip")?.classList.remove("on");
}

function showSideTip(el) {
  if (isMobile() || !matchMedia("(hover: hover)").matches) return;

  const sb = $("#sidebar"),
    key = el.dataset.stip,
    folded = UI.sideCollapsed && !sb.classList.contains("peek");

  if (key === "toggle" ? folded : key === "abrir" ? !folded : !folded) return;
  let tip = $("#side-tip");

  if (!tip) {
    tip = document.createElement("div");
    tip.id = "side-tip";
    tip.className = "stip";
    tip.setAttribute("role", "tooltip");
    document.body.appendChild(tip);
  }

  clearTimeout(SIDE_TT);
  SIDE_TFOR = el;

  SIDE_TT = setTimeout(
    () => {
      if (SIDE_TFOR !== el) return;
      tip.innerHTML = sideTipHtml(key, UI.sideCollapsed);
      const r = el.getBoundingClientRect();
      if (key === "toggle") {
        tip.style.left = r.left + r.width / 2 - tip.offsetWidth / 2 + "px";
        tip.style.top = r.bottom + 8 + "px";
      } else {
        tip.style.left = r.right + 10 + "px";
        tip.style.top = r.top + r.height / 2 - 15 + "px";
      }
      tip.classList.add("on");
    },
    tip.classList.contains("on") ? 0 : 220
  );
}

$("#sidebar").addEventListener("mouseover", e => {
  const el = e.target.closest("[data-stip]");
  if (el && el !== SIDE_TFOR) showSideTip(el);
});

$("#sidebar").addEventListener("mouseout", e => {
  const el = e.target.closest("[data-stip]");
  if (el && !el.contains(e.relatedTarget)) hideSideTip();
});

$("#sidebar").addEventListener("click", hideSideTip, true);
const SIDE_GO = { s: "saldos", b: "buscar", t: "totais", m: "menu", h: "horizonte" };
let SIDE_G = 0;

document.addEventListener("keydown", e => {
  if (isMobile() || e.repeat) return;

  const busy =
    modals.length ||
    popClose ||
    STK ||
    $(".qk") ||
    $("#splash:not(.hide)") ||
    [...$$(".full-screen, .mail-ov, .crop")].some(x => x.getClientRects().length);

  if (busy) return;

  if (
    e.ctrlKey &&
    !e.altKey &&
    !e.metaKey &&
    (e.code === "Backslash" || e.code === "IntlBackslash" || e.key === "\\")
  ) {
    e.preventDefault();
    toggleSide();
    return;
  }

  if (e.ctrlKey || e.metaKey || e.altKey || e.target.closest("input, textarea, select, [contenteditable]")) {
    SIDE_G = 0;
    return;
  }

  const k = e.key.toLowerCase();

  if (SIDE_G && Date.now() - SIDE_G < 1200 && SIDE_GO[k]) {
    e.preventDefault();
    SIDE_G = 0;
    if (UI.tab !== SIDE_GO[k]) goTab(SIDE_GO[k]);
    return;
  }

  SIDE_G = k === "g" ? Date.now() : 0;

  if (k === "n") {
    e.preventDefault();
    openAddMenu($("#btn-add"));
  }
});

const HZ_END = CUR + 11;
const isHz = () => UI.tab === "horizonte";

function resetBoard() {
  UI.bStart = CUR;
  UI.bEnd = CUR + 11;
  UI.hzS = CUR;
}

function goTab(tab) {
  const from = UI.tab;
  if (from === "totais" && tab !== "totais") UI.calcOpen.clear();
  UI.tab = tab;
  closePopover();
  resetBoard();
  $("#view").dataset.tab = "";
  render();

  if ((from === "saldos" && tab === "horizonte") || (from === "horizonte" && tab === "saldos")) {
    const v = $("#view");
    v.classList.remove("hz-enter", "hz-leave");
    void v.offsetWidth;
    v.classList.add(tab === "horizonte" ? "hz-enter" : "hz-leave");
    v.addEventListener("animationend", function done(e) {
      if (e.target === v) {
        v.classList.remove("hz-enter", "hz-leave");
        v.removeEventListener("animationend", done);
      }
    });
    stagger($$(tab === "horizonte" ? ".hzh-m" : isMobile() ? ".pane.cur .m-day" : ".mcard", v), 30, 14);
  } else if (from !== tab) {
    const v = $("#view");
    v.classList.remove("tab-in");
    void v.offsetWidth;
    v.classList.add("tab-in");
    v.addEventListener("animationend", function done(e) {
      if (e.target === v) {
        v.classList.remove("tab-in");
        v.removeEventListener("animationend", done);
      }
    });
  }
}

function goToday() {
  UI.tab = "saldos";
  UI.tMonth = CUR;
  resetBoard();
  $("#view").dataset.tab = "";
  renderAll();
  scrollToToday(true);
}

let GLIDE = 0;

addEventListener(
  "touchstart",
  () => {
    GLIDE++;
  },
  { passive: true, capture: true }
);

function glide(get, set, to, dur, done) {
  const from = get(),
    t0 = performance.now(),
    id = ++GLIDE;

  if (Math.abs(to - from) < 2) {
    set(to);
    done && done();
    return;
  }

  const ease = k => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);

  const step = now => {
    if (id !== GLIDE) return;
    const k = Math.min(1, (now - t0) / dur);
    set(from + (to - from) * ease(k));
    if (k < 1) requestAnimationFrame(step);
    else done && done();
  };

  requestAnimationFrame(step);
}

function scrollToToday(smooth, delay = 0) {
  const dur = 750;

  if (isMobile()) {
    const pg = $("#view .page"),
      row = $(`#view .pane.cur [data-row="${TODAY}"]`);
    if (!pg || !row) return;
    pg.scrollLeft = 0;
    const go = () => {
      const r = row.getBoundingClientRect(),
        pr = pg.getBoundingClientRect();
      if (pg.scrollHeight > pg.clientHeight + 2) {
        const top = Math.max(
          0,
          Math.min(
            pg.scrollHeight - pg.clientHeight,
            r.top - pr.top + pg.scrollTop - pg.clientHeight / 2 + r.height / 2
          )
        );
        glide(
          () => ($("#view .page") || pg).scrollTop,
          v => {
            const el = $("#view .page");
            if (el) el.scrollTop = v;
          },
          top,
          dur
        );
      } else {
        const top = Math.max(0, r.top + (window.scrollY || 0) - innerHeight / 2 + r.height / 2);
        glide(
          () => window.scrollY || 0,
          v => window.scrollTo(0, v),
          top,
          dur
        );
      }
    };
    setTimeout(() => requestAnimationFrame(() => requestAnimationFrame(go)), delay);
    return;
  }

  const row = $(`#view [data-row="${TODAY}"]`);
  if (!row) return;
  const board = $("#board");
  scrollToMonth(CUR);
  const box = row.closest(".mbox") || board;
  const top = Math.max(0, Math.min(vMax(), row.offsetTop - box.clientHeight / 2));

  setTimeout(
    () =>
      glide(
        () => VTOP,
        v => vSet(v),
        top,
        dur
      ),
    delay
  );
}

function openAddMenu() {
  openQuick({ date: TODAY });
}

let QK = null;

let TT = 0;

function qkTint(c) {
  cancelAnimationFrame(TT);
  $$(".qk-tint").forEach(x => x.remove());
  if (!c) return;
  const d = document.createElement("div");
  d.className = "qk-tint";
  d.setAttribute("aria-hidden", "true");
  d.style.backgroundColor = c;
  document.body.appendChild(d);
}

function qkColor(t) {
  const r = document.documentElement,
    h = getComputedStyle(r).getPropertyValue("--c-" + t).trim().replace("#", ""),
    base = r.classList.contains("light") ? 255 : 0;
  return (
    "#" +
    [0, 2, 4]
      .map(i => Math.round(parseInt(h.slice(i, i + 2), 16) * 0.3 + base * 0.7).toString(16).padStart(2, "0"))
      .join("")
  );
}

function topTone(t, box) {
  if (!isMobile()) return "";
  const c = qkColor(t);
  if (!box) {
    qkTint(c);
    return c;
  }
  cancelAnimationFrame(TT);
  const wait = () => {
    if (!QK) return;
    if (box.getBoundingClientRect().top <= innerHeight * 0.25) qkTint(c);
    else TT = requestAnimationFrame(wait);
  };
  TT = requestAnimationFrame(wait);
  return c;
}

function closeQuick() {
  if (!QK) return;
  const { el, onKey } = QK;
  QK = null;
  if (isMobile()) qkTint(getComputedStyle(document.documentElement).getPropertyValue("--bg").trim());
  document.removeEventListener("keydown", onKey, true);
  el.classList.remove("in");
  el.classList.add("out");
  setTimeout(() => {
    el.remove();
    if (!QK) qkTint(null);
  }, 320);
}

function lastType() {
  let b = null;
  for (const x of S.txs) if (TYPES[x.type] && (!b || (x.createdAt || 0) > (b.createdAt || 0))) b = x;
  return b ? b.type : "cartao";
}

function openQuick({ date = TODAY, type = lastType() } = {}) {
  closeStack();
  closePopover();
  closeQuick();

  let t = type,
    ip = "",
    dec = null;

  const el = document.createElement("div");
  el.className = "qk";

  const tab = k =>
    `<button class="qk-t ${k === t ? "on" : ""}" data-qt="${k}" role="tab" aria-selected="${k === t}">${ti(k)}<span>${TYPES[k].label}</span></button>`;

  el.innerHTML = `<div class="qk-scrim"></div>
    <div class="qk-box" role="dialog" aria-modal="true" aria-label="nova movimentação">
      <div class="qk-head"><button class="qk-more" data-qmore>detalhes</button><button class="qk-x" data-qclose aria-label="fechar">${I.plus}</button></div>
      <div class="qk-mid">
        <div class="qk-tabs" role="tablist" aria-label="tipo">${TYPE_ORDER.map(tab).join("")}</div>
        <div class="qk-val">
          <div class="qk-v num" aria-live="polite"></div>
          <div class="qk-ic" aria-hidden="true"></div>
          ${date !== TODAY ? `<div class="qk-d num">${bsDateTxt(date)}</div>` : ""}
        </div>
        <input class="qk-desc" data-qdesc maxlength="80" placeholder="descrição" aria-label="descrição" autocomplete="off" enterkeyhint="done">
      </div>
      <div class="qk-pad">${["1", "2", "3", "4", "5", "6", "7", "8", "9", ",", "0", "del"].map(k => `<button class="qk-k num" data-qk="${k}" aria-label="${k === "del" ? "apagar" : k}">${k === "del" ? QK_DEL : k}</button>`).join("")}</div>
      <button class="qk-go" data-qgo><span></span></button>
    </div>`;

  document.body.appendChild(el);

  const box = $(".qk-box", el),
    vEl = $(".qk-v", el),
    dEl = $(".qk-desc", el);

  const value = () => r2(parseFloat((ip || "0") + "." + (dec || "0")));

  const show = () => {
    const empty = !ip && dec === null;
    const txt = empty ? "R$ 0,00" : "R$ " + Number(ip || "0").toLocaleString("pt-BR") + (dec !== null ? "," + dec : "");
    vEl.textContent = txt;
    vEl.classList.toggle("qk-ph", empty);
    vEl.classList.toggle("qk-sm", txt.length > 12);
    $(".qk-go", el).classList.toggle("off", !(value() > 0));
  };

  const paint = first => {
    box.style.setProperty("--c", `var(--c-${t})`);
    box.style.backgroundColor = topTone(t, first ? box : null);
    MV.lens(first ? null : $(".qk-t.on", el), $(`[data-qt="${t}"]`, el));
    $$("[data-qt]", el).forEach(b => {
      const on = b.dataset.qt === t;
      b.classList.toggle("on", on);
      b.setAttribute("aria-selected", on);
    });
    const ic = $(".qk-ic", el);
    ic.innerHTML = ti(t, true);
    if (!first) {
      ic.classList.remove("pop");
      void ic.offsetWidth;
      ic.classList.add("pop");
    }
    const lbl = `lançar em ${TYPES[t].label}`;
    first ? ($(".qk-go > span", el).textContent = lbl) : MV.text($(".qk-go > span", el), lbl);
  };

  const key = k => {
    if (k === "del") {
      if (dec !== null) {
        if (dec) dec = dec.slice(0, -1);
        else dec = null;
      } else ip = ip.slice(0, -1);
    } else if (k === ",") {
      if (dec === null) dec = "";
    } else if (dec !== null) {
      if (dec.length < 2) dec += k;
    } else if (ip.length < 7) ip = (ip === "0" ? "" : ip) + k;
    show();
  };

  const shake = () => {
    vEl.classList.remove("shk");
    void vEl.offsetWidth;
    vEl.classList.add("shk");
  };

  const go = () => {
    const v = value();
    if (!(v > 0)) return shake();
    const k = { type: t, value: v, desc: dEl.value.trim(), date };
    if (t === "cartao" && !(defCardId() && cardName(defCardId()))) {
      cardSheet("", id => save({ ...k, cardId: id }));
      return;
    }
    save({ ...k, cardId: t === "cartao" ? defCardId() : "" });
  };

  const save = async k => {
    const id = uid("t");
    closeQuick();
    pxTrail(k.date, k.type);
    await saveTx(id, {
      type: k.type,
      resg: false,
      desc: k.desc || TYPES[k.type].label,
      value: k.value,
      date: k.date,
      rep: "none",
      until: "forever",
      count: 2,
      installments: 2,
      tags: [],
      cardId: k.cardId,
      skip: [],
      endBefore: null,
      mday: "same",
      nth: null,
      aday: null,
      createdAt: Date.now()
    });
    if (PANEL.open) renderPanel();
    undoPill("movimentação lançada", () => delTx(id));
  };

  el.addEventListener("click", e => {
    const b = e.target;
    const q = b.closest("[data-qt]");
    if (q) {
      t = q.dataset.qt;
      paint();
      return;
    }
    const k = b.closest("[data-qk]");
    if (k) {
      key(k.dataset.qk);
      return;
    }
    if (b.closest("[data-qgo]")) return go();
    if (b.closest("[data-qclose]") || b.closest(".qk-scrim")) return closeQuick();
    if (b.closest("[data-qmore]")) {
      const pre = { value: value(), desc: dEl.value.trim() };
      closeQuick();
      openForm({ type: t, date, pre });
    }
  });

  const onKey = e => {
    if (!QK || modals.length) return;
    if (e.target === dEl && e.key !== "Escape") {
      if (e.key === "Enter") {
        e.preventDefault();
        dEl.blur();
      }
      return;
    }
    if (e.key === "Escape") {
      e.preventDefault();
      closeQuick();
      return;
    }
    if (/^[0-9]$/.test(e.key)) {
      e.preventDefault();
      key(e.key);
    } else if (e.key === "," || e.key === ".") {
      e.preventDefault();
      key(",");
    } else if (e.key === "Backspace") {
      e.preventDefault();
      key("del");
    } else if (e.key === "Enter") {
      e.preventDefault();
      go();
    }
  };

  document.addEventListener("keydown", onKey, true);
  QK = { el, onKey, tone: () => (box.style.backgroundColor = topTone(t)) };
  paint(true);
  show();
  requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add("in")));
}

const QK_DEL =
  '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 5h10.5A1.5 1.5 0 0 1 21 6.5v11a1.5 1.5 0 0 1-1.5 1.5H9l-6-7z"/><path d="M12.5 9.5l5 5M17.5 9.5l-5 5"/></svg>';

let STK = null;

function closeStack() {
  if (!STK) return;
  const { el, anchor } = STK;
  STK = null;
  el.classList.add("out");
  anchor.classList.remove("stk-on");
  document.body.classList.remove("stk-open");
  setTimeout(() => el.remove(), 220);
}

function openTypeStack(anchor, types, onPick) {
  if (STK && STK.anchor === anchor) {
    closeStack();
    return;
  }

  closeStack();
  closePopover();
  const r = anchor.getBoundingClientRect();

  const side =
    !isMobile() && anchor.closest(".sidebar") ? "right" : r.top + r.height / 2 > innerHeight / 2 ? "up" : "down";

  const n = types.length,
    el = document.createElement("div");

  el.className = "stk stk-" + side;

  el.innerHTML = `<div class="stk-scrim"></div><div class="stk-box" role="menu" aria-label="escolha o tipo">${types
    .map(
      (t, j) =>
        `<button class="stk-i" role="menuitem" data-stk="${t}" style="--i:${side === "up" ? n - 1 - j : j}">${ti(t)}<span>${TYPES[t].label}</span></button>`
    )
    .join("")}</div>`;

  document.body.appendChild(el);

  const box = $(".stk-box", el),
    w = box.offsetWidth,
    h = box.offsetHeight,
    m = 12;

  if (side === "right") {
    box.style.left = r.right + 10 + "px";
    box.style.top = Math.max(m, Math.min(r.top, innerHeight - h - m)) + "px";
  } else {
    const end = side === "down" && r.left + r.width / 2 > innerWidth / 2;
    if (end) el.classList.add("stk-end");
    box.style.left = Math.max(m, Math.min(innerWidth - w - m, end ? r.right - w : r.left + r.width / 2 - w / 2)) + "px";
    if (side === "up") box.style.bottom = innerHeight - r.top + 12 + "px";
    else box.style.top = r.bottom + 10 + "px";
  }

  STK = { el, anchor };
  anchor.classList.add("stk-on");
  if (anchor.closest("#bottom-nav")) document.body.classList.add("stk-open");

  el.addEventListener("click", e => {
    const b = e.target.closest("[data-stk]");
    if (b) {
      closeStack();
      onPick(b.dataset.stk);
    } else if (e.target.closest(".stk-scrim")) closeStack();
  });
}

document.addEventListener("keydown", e => {
  if (e.key === "Escape" && STK) closeStack();
});

addEventListener("resize", () => closeStack());

document.addEventListener(
  "click",
  e => {
    if (STK && !e.target.closest(".stk") && !STK.anchor.contains(e.target)) closeStack();
  },
  true
);

function visibleMi() {
  const board = $("#board");
  if (!board) return UI.bStart;

  for (const c of $$(".mcard", board))
    if (c.offsetLeft + c.offsetWidth - 24 > board.scrollLeft + 10) return +c.dataset.mi;

  return UI.bStart;
}

function rangeLabel(s) {
  const e = Math.min(MAX_MI, s + 11);
  return `${MON3[miM(s)]}/${String(miY(s)).slice(2)} – ${MON3[miM(e)]}/${String(miY(e)).slice(2)}`;
}

function periodHTML() {
  if (isMobile()) {
    if (UI.tab === "menu" || UI.tab === "horizonte" || UI.tab === "buscar") return "";
    const mi = UI.tMonth;
    return `<button class="icon-btn" data-m="-1" aria-label="mês anterior" ${mi <= MIN_MI ? "disabled" : ""}>${I.left}</button>
      <span class="period-label m-label">${MON3[miM(mi)]}/${String(miY(mi)).slice(2)}</span>
      <button class="icon-btn" data-m="1" aria-label="próximo mês" ${mi >= MAX_MI ? "disabled" : ""}>${I.right}</button>`;
  }

  if (UI.tab === "horizonte") return "";

  if (UI.tab === "saldos") {
    return `<button class="icon-btn" data-scroll="-1" id="scroll-back" aria-label="mês anterior">${I.left}</button>
      <span class="period-label num" id="vis-label">${rangeLabel(CUR)}</span>
      <button class="icon-btn" data-scroll="1" aria-label="próximo mês">${I.right}</button>`;
  }

  if (UI.tab === "totais") {
    const mi = UI.tMonth;
    return `<button class="icon-btn" data-m="-1" aria-label="mês anterior" ${mi <= MIN_MI ? "disabled" : ""}>${I.left}</button>
      <span class="period-label">${MONTHS[miM(mi)]} de ${miY(mi)}</span>
      <button class="icon-btn" data-m="1" aria-label="próximo mês" ${mi >= MAX_MI ? "disabled" : ""}>${I.right}</button>`;
  }

  return "";
}

function animateSlide(sel, dir) {
  const el = $("#view " + sel);
  if (!el) return;
  el.classList.remove("slide-l", "slide-r");
  void el.offsetWidth;
  el.classList.add(dir > 0 ? "slide-l" : "slide-r");
}

function changeMonth(d, minMi = MIN_MI) {
  const n = Math.min(MAX_MI, Math.max(minMi, UI.tMonth + d));
  if (n === UI.tMonth) return;
  UI.tMonth = n;
  renderAll();
  const pg = $("#view .page");
  if (pg) pg.scrollTop = 0;
}

function scrollToMonth(mi, smooth) {
  const board = $("#board");
  if (!board) return;

  if (isHz()) mi = Math.max(CUR, Math.min(HZ_END, mi));
  else if (mi < UI.bStart || mi > UI.bEnd) {
    UI.bStart = Math.max(MIN_MI, Math.min(UI.bStart, mi - 3));
    UI.bEnd = Math.min(MAX_MI, Math.max(UI.bEnd, mi + 11));
    renderAll();
  }

  const c = $(`#board .mcard[data-mi="${mi}"]`);
  if (!c) return;
  $("#board").scrollTo({ left: c.offsetLeft - 24, behavior: smooth ? "smooth" : "auto" });
}

$("#period").addEventListener("click", e => {
  const s = e.target.closest("[data-scroll]"),
    m = e.target.closest("[data-m]");

  if (s) {
    const cur = visibleMi();
    scrollToMonth(Math.min(MAX_MI, Math.max(MIN_MI, cur + +s.dataset.scroll)), true);
  }

  if (m) {
    const d = +m.dataset.m,
      pg = $("#view .pager[data-pager='tot']");
    if (
      isMobile() &&
      pg &&
      !pg.dataset.anim &&
      (d > 0 ? pg.dataset.next : pg.dataset.prev) === "1" &&
      UI.tMonth + d >= MIN_MI
    ) {
      slidePager(pg, d, () => applyPager("tot", d));
      return;
    }
    changeMonth(d);
    if (isMobile()) animateSlide(".pane.cur", d);
  }
});

const wheelPx = (e, v) => (e.deltaMode === 1 ? v * 16 : e.deltaMode === 2 ? v * innerHeight : v);

function wheelXY(e) {
  let x = wheelPx(e, e.deltaX),
    y = wheelPx(e, e.deltaY);

  if (e.shiftKey && !x) {
    x = y;
    y = 0;
  }

  return [x, y];
}

function wheelStepper(step) {
  let acc = 0,
    done = false,
    t = 0;

  return (e, ok) => {
    const [x, y] = wheelXY(e);
    clearTimeout(t);
    t = setTimeout(() => {
      acc = 0;
      done = false;
    }, 180);
    if (Math.abs(x) <= Math.abs(y)) return;
    e.preventDefault();
    if (done || !ok()) return;
    acc += x;
    if (Math.abs(acc) >= 40) {
      done = true;
      step(acc > 0 ? 1 : -1);
    }
  };
}

let VTOP = 0;
const vBoxes = () => $$("#board .mbox");
const vMax = () => Math.max(0, ...vBoxes().map(b => b.scrollHeight - b.clientHeight));

function vSet(v) {
  VTOP = v;
  for (const b of vBoxes()) b.scrollTop = v;
  const p = $("#vbar");
  if (p && Math.abs(p.scrollTop - v) >= 1) p.scrollTop = v;
}

function placeVBar() {
  const v = $("#view"),
    p = $("#vbar"),
    b = $("#board .mbox");

  if (!v || !p) return;

  if (!b) {
    p.hidden = true;
    return;
  }

  const vr = v.getBoundingClientRect(),
    br = b.getBoundingClientRect();

  const max = vMax();
  p.hidden = max < 1;
  p.style.top = br.top - vr.top + "px";
  p.style.height = br.height + "px";
  p.firstElementChild.style.height = br.height + max + "px";
  p.scrollTop = VTOP;
}

function bindVBar() {
  const p = $("#vbar");
  if (!p) return;

  p.addEventListener(
    "scroll",
    () => {
      if (Math.abs(p.scrollTop - VTOP) < 1) return;
      const max = p.scrollHeight - p.clientHeight;
      vSet(p.scrollTop >= max - 1 ? vMax() : p.scrollTop);
    },
    { passive: true }
  );
}

addEventListener("resize", () => {
  if ($("#vbar")) placeVBar();
});

function bindVScroll(board) {
  board.addEventListener(
    "scroll",
    e => {
      const b = e.target;
      if (!b.classList || !b.classList.contains("mbox")) return;
      const t = b.scrollTop,
        max = b.scrollHeight - b.clientHeight;
      if (Math.abs(t - VTOP) < 1 || (t >= max - 1 && VTOP > t)) return;
      if (t >= max - 1) {
        for (const o of vBoxes()) if (o !== b) o.scrollTop = o.scrollHeight;
        VTOP = vMax();
      } else {
        VTOP = t;
        for (const o of vBoxes()) if (o !== b) o.scrollTop = t;
      }
      const p = $("#vbar");
      if (p) p.scrollTop = VTOP;
    },
    { capture: true, passive: true }
  );

  let wg = null,
    wT = 0;

  board.addEventListener(
    "wheel",
    e => {
      const [x, y] = wheelXY(e);
      if (!x && !y) return;
      clearTimeout(wT);
      wT = setTimeout(() => {
        wg = null;
      }, 180);
      if (!wg) wg = { sx: 0, sy: 0, ax: null };
      wg.sx += x;
      wg.sy += y;
      const ax = Math.abs(wg.sx),
        ay = Math.abs(wg.sy);
      if (!wg.ax) {
        if (ax + ay >= 6 || e.deltaMode) wg.ax = ax > ay ? "x" : "y";
      } else if (wg.ax === "y" && ax > 24 && ax > ay * 1.5) wg.ax = "x";
      if (wg.ax === "x" || (!wg.ax && Math.abs(x) > Math.abs(y))) {
        e.preventDefault();
        board.scrollLeft += x;
        return;
      }
      if (e.target.closest(".mbox")) return;
      e.preventDefault();
      vSet(Math.max(0, Math.min(vMax(), VTOP + y)));
    },
    { passive: false }
  );
}

let extending = false;

function onBoardScroll() {
  const board = $("#board");
  if (!board || extending) return;
  const lab = $("#vis-label");
  if (lab) lab.textContent = rangeLabel(isHz() ? CUR : visibleMi());
  const sb = $("#scroll-back");
  if (sb) sb.disabled = visibleMi() <= (isHz() ? CUR : MIN_MI);
  if (isHz()) return;

  if (board.scrollLeft + board.clientWidth > board.scrollWidth - 300 && UI.bEnd < MAX_MI) {
    extending = true;
    UI.bEnd = Math.min(MAX_MI, UI.bEnd + 6);
    renderAll();
    extending = false;
  }
}

function pagerHTML(kind, keys, fn) {
  return `<div class="page page-flush"><div class="pager" data-pager="${kind}" data-prev="${keys[0] != null ? 1 : 0}" data-next="${keys[2] != null ? 1 : 0}"><div class="track">${keys.map((k, i) => `<div class="pane ${i === 1 ? "cur" : ""}" ${i !== 1 ? 'aria-hidden="true" inert' : ""}>${k == null ? "" : fn(k)}</div>`).join("")}</div></div></div>`;
}

function fitPanes(root) {
  $$(".pager", root).forEach(pg => {
    const cur = $(".pane.cur", pg);
    if (!cur) return;
    const h = cur.offsetHeight;
    $$(".pane:not(.cur)", pg).forEach(p => {
      p.style.height = h + "px";
    });
  });
}

function alignPanes(pg) {
  const a = rowAnchor();
  if (!a) return;
  const top = $("#view .page").getBoundingClientRect().top;

  $$(".pane:not(.cur)", pg).forEach(p => {
    const list = p.firstElementChild,
      row = $(`[data-row="${a.d}"]`, p);
    if (!list || !row) return;
    list.style.transform = "";
    const hd = $(".m-headrow", p);
    if (hd) {
      hd.style.transform = "";
      hd.style.position = "";
    }
    const D = Math.round(a.off - (row.getBoundingClientRect().top - top));
    list.style.transform = `translate3d(0,${D}px,0)`;
    if (hd) {
      hd.style.position = "relative";
      hd.style.transform = `translate3d(0,${Math.round(top - p.getBoundingClientRect().top - D)}px,0)`;
    }
  });
}

function rowAnchor() {
  const pg = $("#view .page"),
    cur = $("#view .pane.cur");

  if (!pg || !cur) return null;

  const top = pg.getBoundingClientRect().top,
    hd = $(".m-headrow", cur),
    hh = hd ? hd.offsetHeight : 0;

  for (const r of $$("[data-row]", cur)) {
    const b = r.getBoundingClientRect();
    if (b.bottom > top + hh + 1) return { d: r.dataset.row, off: b.top - top };
  }

  return null;
}

function applyPager(kind, dir) {
  if (kind === "hz") {
    const s = hzStart();
    UI.hzS = Math.max(CUR, Math.min(HZ_END - 2, s + dir * 3));
  } else if (kind === "tot") UI.tMonth = Math.max(MIN_MI, Math.min(MAX_MI, UI.tMonth + dir));
  else {
    const i = COL_ORDER.indexOf(UI.mCol),
      L = COL_ORDER.length;
    return setMCol(COL_ORDER[(i + dir + L) % L]);
  }

  renderAll();
}

function setMCol(col) {
  const was = UI.mCol,
    before = {};

  const pg = $("#view .page");

  if (pg) {
    const r0 = pg.getBoundingClientRect();
    $$("#view .pane.cur .m-day[data-row]").forEach(r => {
      const b = r.getBoundingClientRect();
      if (b.bottom > r0.top && b.top < r0.bottom) before[r.dataset.row] = b.height;
    });
  }

  UI.keepRow = rowAnchor();
  UI.mCol = col;

  const hd = $("#view .pane.cur .m-headrow"),
    hh = hd ? hd.offsetHeight : 0;

  if (UI.keepRow && UI.keepRow.off < hh) UI.keepRow.off = hh;
  renderAll();
  if ((was === "all") === (col === "all") || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const pg2 = $("#view .page");
  if (!pg2) return;

  const top = pg2.getBoundingClientRect().top,
    rows = [];

  $$("#view .pane.cur .m-day[data-row]").forEach(r => {
    const h0 = before[r.dataset.row];
    if (h0 == null) return;
    const b = r.getBoundingClientRect();
    if (b.top < top - 1 || Math.abs(b.height - h0) < 1) return;
    rows.push([r, h0, b.height]);
  });

  if (!rows.length) return;
  pg2.style.overflowAnchor = "none";

  rows.forEach(([r, h0]) => {
    r.style.height = h0 + "px";
    r.style.overflow = "hidden";
  });

  void pg2.offsetHeight;

  rows.forEach(([r, , h1]) => {
    r.style.transition = "height .34s cubic-bezier(.2,.85,.25,1)";
    r.style.height = h1 + "px";
  });

  setTimeout(() => {
    rows.forEach(([r]) => {
      r.style.height = "";
      r.style.overflow = "";
      r.style.transition = "";
    });
    pg2.style.overflowAnchor = "";
  }, 400);
}

function slidePager(pg, dir, then, dur) {
  const track = pg.firstElementChild,
    w = pg.clientWidth;

  pg.dataset.anim = "1";
  track.style.transition = `transform ${dur || 480}ms cubic-bezier(.2,.85,.25,1)`;
  track.style.transform = `translate3d(${dir > 0 ? -2 * w : dir < 0 ? 0 : -w}px,0,0)`;
  let done = false;

  const fin = () => {
    if (done) return;
    done = true;
    delete pg.dataset.anim;
    if (dir) then();
    else {
      track.style.transition = "";
      track.style.transform = "";
    }
  };

  track.addEventListener("transitionend", fin, { once: true });
  setTimeout(fin, (dur || 480) + 60);
}

let PG = null;

const moveTo = (p, x) => {
  if (p.solo) p.list.style.setProperty("--dx", `${x}px`);
  else p.track.style.transform = `translate3d(${-p.w + x}px,0,0)`;
};

function slideSolo(p, dir, then, dur) {
  const { pg, list, w } = p;
  pg.dataset.anim = "1";
  list.style.setProperty("--pg-dur", `${dur || 480}ms`);
  list.style.setProperty("--dx", `${dir > 0 ? -w : dir < 0 ? w : 0}px`);
  let done = false;

  const fin = () => {
    if (done) return;
    done = true;
    delete pg.dataset.anim;
    if (dir) then();
    else list.style.removeProperty("--dx");
  };

  list.addEventListener("transitionend", e => {
    if (e.target.classList.contains("m-strip")) fin();
  });

  setTimeout(fin, (dur || 480) + 60);
}

$("#view").addEventListener(
  "touchstart",
  e => {
    if (PG) {
      if (PG.raf) cancelAnimationFrame(PG.raf);
      if (PG.pg.isConnected && !PG.pg.dataset.anim) {
        if (PG.solo) PG.list.style.removeProperty("--dx");
        else {
          PG.track.style.transition = "";
          PG.track.style.transform = "";
        }
      }
      PG = null;
    }

    $$("#view .pager.dragging").forEach(p => p.classList.remove("dragging"));
    if (!isMobile() || e.touches.length !== 1) return;
    if (e.touches[0].clientX < EDGE_W) return;
    const pg = e.target.closest(".pager");
    if (!pg || pg.dataset.anim) return;

    const t = e.touches[0],
      now = performance.now();

    const solo = pg.classList.contains("solo"),
      mid = solo ? $(".m-day .m-mid", pg) : null;

    PG = {
      pg,
      solo,
      list: solo ? $(".m-list", pg) : null,
      track: pg.firstElementChild,
      x0: t.clientX,
      y0: t.clientY,
      dx: 0,
      axis: null,
      w: solo ? (mid ? mid.offsetWidth : pg.clientWidth) : pg.clientWidth,
      lx: t.clientX,
      lt: now,
      v: 0
    };
  },
  { passive: true }
);

$("#view").addEventListener(
  "touchmove",
  e => {
    if (!PG) return;

    const t = e.touches[0],
      dx = t.clientX - PG.x0,
      dy = t.clientY - PG.y0;

    if (!PG.axis) {
      if (Math.abs(dx) + Math.abs(dy) < 8) return;
      PG.axis = Math.abs(dx) > Math.abs(dy) * 1.1 ? "x" : "y";
      if (PG.axis === "x") {
        lpCancel();
        if (!PG.solo) {
          alignPanes(PG.pg);
          PG.track.style.transition = "none";
        }
        PG.pg.classList.add("dragging");
        PG.x0 = t.clientX - Math.sign(dx) * 0;
      }
    }

    if (PG.axis !== "x") return;
    e.preventDefault();

    const canP = PG.pg.dataset.prev === "1",
      canN = PG.pg.dataset.next === "1";

    let d = dx;
    if ((d > 0 && !canP) || (d < 0 && !canN)) d = Math.sign(d) * Math.pow(Math.abs(d), 0.72);
    const now = performance.now();
    PG.v = (t.clientX - PG.lx) / Math.max(1, now - PG.lt);
    PG.lx = t.clientX;
    PG.lt = now;
    if (PG.solo) d = Math.max(-PG.w, Math.min(PG.w, d));
    PG.dx = d;

    if (!PG.raf)
      PG.raf = requestAnimationFrame(() => {
        if (PG) {
          PG.raf = 0;
          moveTo(PG, PG.dx);
        }
      });
  },
  { passive: false }
);

const pgEnd = () => {
  if (!PG) return;
  const p = PG;
  PG = null;
  if (p.raf) cancelAnimationFrame(p.raf);
  if (p.axis !== "x") return;
  moveTo(p, p.dx);
  p.pg.classList.remove("dragging");

  const dir = p.dx < 0 ? 1 : -1,
    allowed = dir > 0 ? p.pg.dataset.next === "1" : p.pg.dataset.prev === "1";

  const fling = Math.abs(p.v) > 0.3 && Math.sign(p.v) === Math.sign(p.dx) && Math.abs(p.dx) > 20;
  const commit = allowed && (Math.abs(p.dx) > p.w * 0.4 || fling);
  const rest = commit ? p.w - Math.abs(p.dx) : Math.abs(p.dx);
  const dur = Math.max(220, Math.min(520, rest / Math.max(0.9, Math.abs(p.v))));

  if (p.solo) slideSolo(p, commit ? dir : 0, () => applyPager(p.pg.dataset.pager, dir), dur);
  else slidePager(p.pg, commit ? dir : 0, () => applyPager(p.pg.dataset.pager, dir), dur);
};

$("#view").addEventListener("touchend", pgEnd);
$("#view").addEventListener("touchcancel", pgEnd);
let wheelPg = null;

const pagerWheel = wheelStepper(dir => {
  const pg = wheelPg;
  if (!pg || !pg.isConnected || pg.dataset[dir > 0 ? "next" : "prev"] !== "1") return;
  const go = () => applyPager(pg.dataset.pager, dir);

  if (pg.classList.contains("solo")) {
    const mid = $(".m-day .m-mid", pg);
    slideSolo({ pg, list: $(".m-list", pg), w: mid ? mid.offsetWidth : pg.clientWidth }, dir, go);
  } else {
    alignPanes(pg);
    slidePager(pg, dir, go);
  }
});

$("#view").addEventListener(
  "wheel",
  e => {
    if (!isMobile()) return;
    const pg = e.target.closest(".pager");
    if (!pg) return;
    wheelPg = pg;
    pagerWheel(e, () => !pg.dataset.anim && !PG);
  },
  { passive: false }
);

$(".topbar").addEventListener("click", e => {
  if (e.target.closest("[data-mtoday]")) goToday();
  if (e.target.closest("[data-mgrid]")) goTab("horizonte");
  if (e.target.closest("[data-mback]")) goTab("saldos");
  const ad = e.target.closest("[data-madd]");
  if (ad) openAddMenu(ad);
});

function renderMobileChrome() {
  const mob = isMobile();
  const hz = mob && UI.tab === "horizonte";
  document.body.classList.toggle("m-hz", hz);
  document.body.classList.toggle("d-hz", !mob && UI.tab === "horizonte");

  $("#top-left").innerHTML = hz
    ? `<button class="icon-btn bare" data-mback aria-label="voltar para saldos">${I.back}</button>`
    : mob && UI.tab !== "menu" && UI.tab !== "buscar"
      ? `<button class="m-cal" data-mtoday aria-label="ir para hoje, dia ${NOW.getDate()}"><span class="mc-body"><em>${["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"][NOW.getMonth()]}</em><b class="num">${NOW.getDate()}</b></span></button>`
      : "";

  $(".topbar").hidden = mob && (UI.tab === "menu" || UI.tab === "buscar");
  document.body.classList.toggle("tab-menu", mob && UI.tab === "menu");

  const bn = (tab, label, ic) =>
    `<button class="bn ${UI.tab === tab || (tab === "saldos" && UI.tab === "horizonte") ? "active" : ""}" data-tab="${tab}" aria-label="${label}">${ic}<span>${label}</span></button>`;

  const nav = $("#bottom-nav");

  if (!mob) {
    nav.innerHTML = "";
    delete nav.dataset.built;
  } else {
    if (!nav.dataset.built) {
      nav.innerHTML =
        `<span class="bn-ind" aria-hidden="true"></span>` +
        bn("saldos", "saldos", I.saldos) +
        bn("buscar", "buscar", I.buscar) +
        `<button class="bn-add" data-badd aria-label="adicionar movimentação" aria-haspopup="menu"><span>${I.plus}</span></button>` +
        bn("totais", "totais", I.totais) +
        bn("menu", "menu", I.menu);
      nav.dataset.built = "1";
    }
    const cur = UI.tab === "horizonte" ? "saldos" : UI.tab;
    $$(".bn", nav).forEach(b => {
      const on = b.dataset.tab === cur;
      if (on && !b.classList.contains("active")) {
        b.classList.remove("bump");
        void b.offsetWidth;
        b.classList.add("bump");
      }
      b.classList.toggle("active", on);
    });
    placeTabPills();
  }

  let fab = $("#fab");

  if (!fab) {
    fab = document.createElement("button");
    fab.id = "fab";
    fab.className = "fab";
    fab.setAttribute("aria-label", "adicionar movimentação");
    fab.setAttribute("aria-haspopup", "menu");
    fab.innerHTML = I.plus;
    fab.onclick = () => openAddMenu(fab);
    document.body.appendChild(fab);
  }

  fab.hidden = !(mob && (UI.tab === "saldos" || UI.tab === "totais")) || !!UI.signedOut;
  if (fab.hidden) fab.classList.remove("ready");
}

$("#bottom-nav").addEventListener("click", e => {
  if (performance.now() < navDrag.suppress) {
    e.preventDefault();
    e.stopPropagation();
    return;
  }

  const a = e.target.closest("[data-badd]");

  if (a) {
    openAddMenu(a);
    return;
  }

  const t = e.target.closest("[data-tab]");

  if (t) {
    goTab(t.dataset.tab);
    return;
  }
});

matchMedia("(max-width: 700px)").addEventListener?.("change", () => {
  $("#view").dataset.tab = "";
  render();
});

const navDrag = { g: null, suppress: 0 };

(() => {
  const nav = $("#bottom-nav");

  nav.addEventListener("pointerdown", e => {
    if (!isMobile() || e.button > 0 || e.target.closest("[data-badd]")) {
      navDrag.g = null;
      return;
    }
    navDrag.g = {
      id: e.pointerId,
      x0: e.clientX,
      x: e.clientX,
      t: performance.now(),
      v: 0,
      drag: false,
      r: nav.getBoundingClientRect(),
      hot: null
    };
  });

  nav.addEventListener("pointermove", e => {
    const g = navDrag.g;
    if (!g || e.pointerId !== g.id) return;
    const now = performance.now(),
      dx = e.clientX - g.x;
    g.v = g.v * 0.6 + (dx / Math.max(1, now - g.t)) * 0.4;
    g.x = e.clientX;
    g.t = now;
    const pill = $(".bn-ind", nav),
      list = $$(".bn", nav),
      on = $(".bn.active", nav) || list[0];
    if (!pill || !list.length) return;
    if (!g.drag) {
      if (Math.abs(e.clientX - g.x0) < 6) return;
      g.drag = true;
      try {
        nav.setPointerCapture(e.pointerId);
      } catch (_) {}
      nav.classList.add("dragging");
      closePopover();
    }
    const k = g.r.width / nav.offsetWidth || 1,
      w = on.offsetWidth;
    const first = list[0].offsetLeft,
      last = list[list.length - 1].offsetLeft;
    const left = Math.min(last, Math.max(first, (e.clientX - g.r.left) / k - w / 2));
    pill.style.left = left + "px";
    pill.style.width = w + "px";
    pill.style.transform = `scale(${1.12 + Math.min(0.22, Math.abs(g.v) * 0.12)},1.14)`;
    const cx = left + w / 2;
    let near = list[0],
      bd = 1e9;
    list.forEach(b => {
      const d = Math.abs(b.offsetLeft + b.offsetWidth / 2 - cx);
      if (d < bd) {
        bd = d;
        near = b;
      }
    });
    if (near !== g.hot) {
      g.hot && g.hot.classList.remove("hot");
      near.classList.add("hot");
      g.hot = near;
      if (navigator.vibrate)
        try {
          navigator.vibrate(6);
        } catch (_) {}
    }
  });

  const end = () => {
    const g = navDrag.g;
    navDrag.g = null;
    if (!g || !g.drag) return;
    const pill = $(".bn-ind", nav),
      t = g.hot;
    nav.classList.remove("dragging");
    if (pill) pill.style.transform = "";
    $$(".bn.hot", nav).forEach(b => b.classList.remove("hot"));
    navDrag.suppress = performance.now() + 400;
    if (t && t.dataset.tab !== (UI.tab === "horizonte" ? "saldos" : UI.tab)) goTab(t.dataset.tab);
    else placeTabPills();
  };

  nav.addEventListener("pointerup", end);
  nav.addEventListener("pointercancel", end);
})();

function renderAll() {
  lsSet("flux.mcol", UI.mCol);

  $$("[data-logo]").forEach(el => {
    if (!el.firstChild) el.innerHTML = logoSVG(+el.dataset.logo || 32, el.dataset.label);
  });

  applyTheme();
  if (S.loaded || UI.signedOut) hideSplash();

  if (UI.signedOut) {
    renderSignedOut();
    return;
  }

  const mob = isMobile();
  renderSidebar();
  renderMobileChrome();
  placeTabPills();
  $("#title").textContent = TITLES[UI.tab];
  $("#period").innerHTML = periodHTML();

  $("#top-right").innerHTML = mob
    ? UI.tab === "saldos" || UI.tab === "totais"
      ? `<div class="tr-row"><button class="m-grid" data-mgrid aria-label="abrir horizonte">${gridIcon()}</button></div>`
      : UI.tab === "horizonte"
        ? `<div class="tr-row"><button class="icon-btn bare" data-madd aria-label="adicionar movimentação" aria-haspopup="menu">${I.plus}</button></div>`
        : ""
    : "";

  const v = $("#view");
  const vkey = UI.tab + (mob ? ":m" : "");
  const keep = v.dataset.tab === vkey;
  const sc = $(".board,.page", v);
  const pos = keep && sc ? [sc.scrollLeft, sc.scrollTop] : null;
  v.dataset.tab = vkey;
  const isBoard = UI.tab === "saldos" || UI.tab === "horizonte";
  const oldBars = UI.tab === "totais" && keep ? barWidths(v) : null;

  if (UI.tab === "buscar" && keep && $("#bs-q", v)) updateBusca();
  else
    v.innerHTML = isBoard
      ? UI.tab === "horizonte"
        ? hzHeatHTML()
        : mob
          ? mobileMonthHTML()
          : saldosHTML(false)
      : UI.tab === "totais"
        ? totaisHTML()
        : UI.tab === "buscar"
          ? buscaHTML()
          : menuHTML();

  fitPanes(v);
  const sc2 = $(".board,.page", v);

  if (pos && sc2) {
    sc2.scrollLeft = pos[0];
    sc2.scrollTop = pos[1];
  }

  if (UI.keepRow && sc2) {
    const { d, off } = UI.keepRow;
    UI.keepRow = null;
    const row = $(`.pane.cur [data-row="${d}"]`, v);
    if (row) sc2.scrollTop += row.getBoundingClientRect().top - sc2.getBoundingClientRect().top - off;
  }

  const board = $("#board", v);

  if (board) {
    if (!keep) {
      const c = $(`.mcard[data-mi="${CUR}"]`, board);
      if (c) board.scrollLeft = c.offsetLeft - 24;
    }
    board.addEventListener("scroll", onBoardScroll, { passive: true });
    bindVScroll(board);
    v.insertAdjacentHTML("beforeend", `<div class="vbar" id="vbar" aria-hidden="true"><div></div></div>`);
    bindVBar();
    if (!keep) VTOP = 0;
    VTOP = Math.min(VTOP, vMax());
    placeVBar();
    vSet(VTOP);
    const lab = $("#vis-label");
    if (lab) lab.textContent = rangeLabel(isHz() ? CUR : visibleMi());
    const sb = $("#scroll-back");
    if (sb) sb.disabled = visibleMi() <= (isHz() ? CUR : MIN_MI);
  }

  if (UI.tab === "totais") growBars(v, oldBars);
  if (PANEL.open) renderPanel();
  placeFab();

  if (UI.autoToday && S.loaded && UI.tab === "saldos" && !$("#auth")) {
    UI.autoToday = false;
    const start = () =>
      setTimeout(() => {
        if (UI.tab === "saldos") scrollToToday(true);
      }, 450);
    (document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()).then(start, start);
  }

  maybeTutorial();
  pxApplyFlash();
}

function barWidths(v) {
  const m = {};

  $$("[data-bk]", v).forEach(b => {
    const w = b.parentElement.clientWidth
      ? (b.getBoundingClientRect().width / b.parentElement.getBoundingClientRect().width) * 100
      : 0;
    m[b.dataset.bk] = w;
    if (!b.closest(".pane") || b.closest(".pane.cur")) m["cur:" + b.dataset.bk.split(":")[1]] = w;
  });

  return m;
}

function growBars(v, old) {
  const bars = $$(".bar i, .mvb-t i", v);

  bars.forEach(b => {
    const k = b.dataset.bk,
      t = k ? k.split(":")[1] : "";
    const from = old && k ? (old[k] ?? old["cur:" + t] ?? 0) : 0;
    b.classList.add("no-tr");
    b.style.width = from + "%";
  });

  void v.offsetWidth;
  bars.forEach(b => b.classList.remove("no-tr"));

  requestAnimationFrame(() =>
    bars.forEach(b => {
      if (b.isConnected) b.style.width = b.dataset.w + "%";
    })
  );
}

function stagger(els, step = 38, max = 18) {
  els.slice(0, max).forEach((el, i) => {
    el.style.setProperty("--i", i);
    el.classList.remove("rise");
    void el.offsetWidth;
    el.classList.add("rise");
  });
}

function enterAnim(v) {
  const sel =
    UI.tab === "totais"
      ? ".pane.cur .section-title, .pane.cur .calc, .pane.cur .list .row, .page > .page-inner .section-title, .page > .page-inner .calc, .page > .page-inner .list .row"
      : UI.tab === "menu"
        ? ".mp-head, .slist2 .srow"
        : UI.tab === "buscar"
          ? ".bs-bar, .bs-msg, #bs-res .lrow, .bs-line"
          : UI.tab === "horizonte"
            ? ".hzh-m"
            : isMobile()
              ? ".pane.cur .m-day"
              : ".mcard";

  stagger($$(sel, v));
}

const LAST_COUNT = {};

function countUp(root, force) {
  $$("[data-count]", root).forEach(el => {
    if (el.closest(".pane") && !el.closest(".pane.cur")) return;
    const to = +el.dataset.count,
      key = el.closest(".calc")?.getAttribute("aria-label") || "";
    const from = force ? 0 : (LAST_COUNT[key] ?? to);
    LAST_COUNT[key] = to;
    if (from === to) return;
    odoPut(el, brl(from));
    requestAnimationFrame(() => requestAnimationFrame(() => el.isConnected && odoPut(el, brl(to))));
  });
}

let FAB_FONTS = !document.fonts || document.fonts.status === "loaded";

if (!FAB_FONTS)
  document.fonts.ready.then(() => {
    FAB_FONTS = true;
    placeFab();
  });

function placeFab() {
  const fab = $("#fab");
  if (!fab || fab.hidden) return;

  const view = $("#view"),
    foot = $("#view .m-foot");

  if (!view || !S.loaded || !FAB_FONTS) {
    fab.classList.remove("ready");
    return;
  }

  const b =
    Math.max(0, Math.round(window.innerHeight - view.getBoundingClientRect().bottom)) +
    (foot ? foot.offsetHeight : 0) +
    14;

  fab.style.bottom = b + "px";
  if (!fab.classList.contains("ready")) requestAnimationFrame(() => fab.classList.add("ready"));
}

if (window.ResizeObserver) {
  const ro = new ResizeObserver(() => placeFab());
  requestAnimationFrame(() => {
    const n = $("#bottom-nav");
    if (n) ro.observe(n);
    ro.observe($("#view"));
  });
}

if (window.ResizeObserver) {
  const rp = new ResizeObserver(() => placeTabPills());
  rp.observe($("#bottom-nav"));
  rp.observe($("#sidebar"));
}

window.addEventListener("resize", () => placeFab());

function saldosHTML(horizon) {
  let h = `<div class="board" id="board"><div class="board-row">`;

  const a = horizon ? CUR : UI.bStart,
    b = horizon ? HZ_END : UI.bEnd;

  for (let mi = a; mi <= b; mi++) h += monthCard(mi, horizon);
  return h + `</div></div>`;
}

function monthCard(mi, horizon) {
  const y = miY(mi),
    m = miM(mi),
    n = dim(y, m),
    c = calc(),
    hid = UI.hiddenCols;

  const cols = horizon ? [] : TYPE_ORDER;
  const tot = { entrada: 0, saida: 0, diario: 0, economia: 0, cartao: 0 };
  let body = "";

  for (let d = 1; d <= 31; d++) {
    if (d > n) continue;
    const ds = `${y}-${pad(m + 1)}-${pad(d)}`,
      o = c.day[ds],
      wd = new Date(y, m, d).getDay();
    const cls = [wd === 0 || wd === 6 ? "we" : "", ds === TODAY ? "today" : ""].join(" ");
    const s = c.saldo[ds] ?? 0;
    body += `<tr class="${cls}" data-row="${ds}"><td class="c-dia num" data-act="check" data-d="${ds}" role="button" tabindex="0" aria-label="dia ${d} de ${MONTHS[m]}: ${S.checkins[ds] ? "desmarcar" : "marcar"} check-in">${d}${S.checkins[ds] ? `<span class="check ${UI.popCheck === ds ? "pop" : ""}" aria-hidden="true">${I.checkW}</span>` : ""}</td>`;
    for (const t of cols) {
      const { v, real, fc } = cellVal(o, t, ds);
      tot[t] = r2(tot[t] + v);
      body += `<td class="cell num ${v ? "" : "z"} ${fc ? "fc" : ""} ${hid[t] ? "col-min" : ""}" data-act="cell" data-d="${ds}" data-t="${t}" role="button" tabindex="0" aria-label="${TYPES[t].col} em ${d} de ${MONTHS[m]}: ${fmt(v)}${fc ? " (com previsão)" : ""}. clique para ver, botão direito para adicionar"><span class="in">${ti(fc && !real ? "prev" : t)}<span class="v">${brl(v)}</span></span></td>`;
    }
    body += `<td class="c-saldo num ${saldoCls(s)}" data-act="saldo" data-d="${ds}" role="button" tabindex="0" aria-label="saldo em ${d} de ${MONTHS[m]}: ${fmt(s)}">${horizon ? abbr(s) : brl(s)}</td></tr>`;
  }

  const endS = c.saldo[miLast(mi)] ?? 0;

  const head = horizon
    ? `<thead><tr class="mcols"><th colspan="2" class="hz-mth ${mi === CUR ? "cur" : ""}" aria-label="${MONTHS[m]} de ${y}">${MON3[m]}/${String(y).slice(2)}</th></tr></thead>`
    : `<thead><tr class="mcols"><th class="c-dia">dia</th>${cols.map(t => `<th data-col="${t}" class="${hid[t] ? "col-min" : ""}" title="${hid[t] ? "mostrar" : "recolher"} coluna" aria-label="${hid[t] ? "mostrar" : "recolher"} coluna ${TYPES[t].col}"><span class="h">${ti(t)}<span class="lbl">${TYPES[t].col}</span></span></th>`).join("")}<th class="c-sh" style="cursor:default;text-align:${horizon ? "center" : "right"};padding-right:8px">saldos</th></tr></thead>`;

  const foot = horizon
    ? ""
    : `<tfoot><tr><td class="c-dia" aria-label="total do mês"></td>${cols.map(t => `<td class="cell num tot ${hid[t] ? "col-min" : ""}"><span class="in">${ti(t)}<span class="v">${brl(tot[t])}</span></span></td>`).join("")}<td class="c-saldo foot-blank" aria-label="saldo final: ${fmt(endS)}"></td></tr></tfoot>`;

  return `<div class="mcard ${horizon ? "hcard" : ""}" data-mi="${mi}"><div class="mhead">${horizon ? "" : `${MONTHS[m]} de ${y}`}</div><div class="mbox"><table class="mtable">${head}<tbody>${body}</tbody>${foot}</table></div></div>`;
}

function boardAct(el) {
  const act = el.dataset.act,
    d = el.dataset.d;

  if (act === "check") toggleCheckin(d);
  else if (act === "cell") openPanel(d, [el.dataset.t]);
  else if (act === "saldo") {
    if (isMobile() && el.classList.contains("m-saldo")) flipOpen(el, () => openPanel(d, null));
    else openPanel(d, null);
  }
}

function flipOpen(el, then) {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return then();

  const r = el.getBoundingClientRect(),
    cs = getComputedStyle(el),
    f = document.createElement("div");

  f.className = "flip";
  f.setAttribute("aria-hidden", "true");

  Object.assign(f.style, {
    left: r.left + "px",
    top: r.top + "px",
    width: r.width + "px",
    height: r.height + "px",
    borderRadius: cs.borderRadius,
    background: cs.backgroundColor
  });

  document.body.appendChild(f);

  requestAnimationFrame(() =>
    requestAnimationFrame(() =>
      Object.assign(f.style, {
        left: "0px",
        top: "0px",
        width: innerWidth + "px",
        height: innerHeight + "px",
        borderRadius: "0px",
        background: getComputedStyle(document.body).backgroundColor
      })
    )
  );

  setTimeout(() => {
    PANEL.flip = true;
    then();
    PANEL.flip = false;
    f.classList.add("out");
    setTimeout(() => f.remove(), 260);
  }, 360);
}

$("#view").addEventListener("click", e => {
  const th = e.target.closest("th[data-col]");

  if (th) {
    UI.hiddenCols = { ...UI.hiddenCols, [th.dataset.col]: !UI.hiddenCols[th.dataset.col] };
    lsSet("ae.cols", UI.hiddenCols);
    render();
    return;
  }

  const a = e.target.closest("[data-act]");
  if (a && a.closest(".mtable tbody, .m-list, .hz")) boardAct(a);
});

$("#view").addEventListener("contextmenu", e => {
  const c = e.target.closest('[data-act="cell"]');
  if (!c || !c.closest(".mtable tbody, .m-list") || isMobile()) return;
  e.preventDefault();
  openForm({ type: c.dataset.t, date: c.dataset.d });
});

$("#view").addEventListener("keydown", e => {
  if (e.key !== "Enter" && e.key !== " ") return;
  const a = e.target.closest("[data-act]");

  if (a && a.closest(".mtable tbody, .m-list, .hz")) {
    e.preventDefault();
    boardAct(a);
  }
});

const mSaldoCls = v => (Math.abs(v) < 0.005 ? "m-zero" : v > 0 ? "m-pos" : "m-neg");
const COL_ORDER = ["all", ...TYPE_ORDER];

function mobileMonthHTML() {
  const i = COL_ORDER.indexOf(UI.mCol),
    L = COL_ORDER.length;

  const cols = [COL_ORDER[(i - 1 + L) % L], UI.mCol, COL_ORDER[(i + 1) % L]];
  return `<div class="page page-flush"><div class="pager solo" data-pager="col" data-prev="1" data-next="1"><div class="track"><div class="pane cur">${mMonthInner(cols)}</div></div></div></div>`;
}

function mMonthInner(cols) {
  const mi = UI.tMonth,
    y = miY(mi),
    m = miM(mi),
    n = dim(y, m),
    c = calc(),
    col = cols[1];

  const types = k => (k === "all" ? TYPE_ORDER : [k]);
  const nb = ["p", "", "n"];

  const strip = f =>
    `<div class="m-mid"><div class="m-strip">${cols.map((k, j) => (j === 1 ? f(k, true) : `<div class="m-nb ${nb[j]}" aria-hidden="true" inert>${f(k, false)}</div>`)).join("")}</div></div>`;

  const sel = (k, cur) =>
    `<button class="m-sel" ${cur ? `id="m-col" aria-haspopup="menu" aria-label="escolher coluna, atual: ${k === "all" ? "todas" : TYPES[k].col}"` : 'tabindex="-1"'}>${k === "all" ? `${ti("all")}todas` : `${ti(k)}${TYPES[k].col}`}<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><path d="M6 9l6 6 6-6"/></svg></button>`;

  let h = `<div class="m-list"><div class="m-headrow"><span>dia</span>${strip(sel)}<span>saldos</span></div>`;

  for (let d = 1; d <= n; d++) {
    const ds = `${y}-${pad(m + 1)}-${pad(d)}`,
      o = c.day[ds],
      wd = new Date(y, m, d).getDay(),
      s = c.saldo[ds] ?? 0;
    const cls = [wd === 0 || wd === 6 ? "we" : "", ds === TODAY ? "today" : ""].join(" ");
    const vals = k =>
      `<div class="m-vals">${types(k)
        .map(t => {
          const { v, real, fc } = cellVal(o, t, ds);
          return `<button class="m-cell num ${v ? "" : "z"} ${fc ? "fc" : ""}" data-act="cell" data-d="${ds}" data-t="${t}" aria-label="${TYPES[t].col} em ${d} de ${MONTHS[m]}: ${fmt(v)}${fc ? " (com previsão)" : ""}. toque para ver, segure para adicionar">${ti(fc && !real ? "prev" : t)}<span>${brl(v)}</span></button>`;
        })
        .join("")}</div>`;
    h += `<div class="m-day ${cls}" data-row="${ds}"><button class="m-dia num" data-act="check" data-d="${ds}" aria-label="dia ${d} de ${MONTHS[m]}: ${S.checkins[ds] ? "desmarcar" : "marcar"} check-in">${d}${S.checkins[ds] ? `<span class="check ${UI.popCheck === ds ? "pop" : ""}" aria-hidden="true">${I.checkW}</span>` : ""}</button>`;
    h += strip(vals);
    h += `<button class="m-saldo num ${mSaldoCls(s)}" data-act="saldo" data-d="${ds}" aria-label="saldo em ${d} de ${MONTHS[m]}: ${fmt(s)}">${brl(s)}</button></div>`;
  }

  return h + `</div>`;
}

let lpT = null,
  lpFired = false,
  lpXY = null,
  lpAt = 0;

$("#view").addEventListener(
  "touchstart",
  e => {
    lpFired = false;
    const c = e.target.closest(".m-cell[data-t]");
    if (!c || e.touches.length !== 1) return;
    lpXY = [e.touches[0].clientX, e.touches[0].clientY];
    c.classList.add("pressing");

    lpT = setTimeout(() => {
      lpFired = true;
      lpAt = Date.now();
      c.classList.remove("pressing");
      try {
        navigator.vibrate && navigator.vibrate(12);
      } catch {}
      openForm({ type: c.dataset.t, date: c.dataset.d });
    }, 480);
  },
  { passive: true }
);

const lpCancel = () => {
  clearTimeout(lpT);
  lpT = null;
  $$(".m-cell.pressing").forEach(x => x.classList.remove("pressing"));
};

$("#view").addEventListener(
  "touchmove",
  e => {
    if (lpT && lpXY && Math.hypot(e.touches[0].clientX - lpXY[0], e.touches[0].clientY - lpXY[1]) > 10) lpCancel();
  },
  { passive: true }
);

$("#view").addEventListener(
  "touchend",
  e => {
    lpCancel();

    if (lpFired) {
      e.preventDefault();
      lpFired = false;
    }
  },
  { passive: false }
);

$("#view").addEventListener("touchcancel", () => {
  lpCancel();
  lpFired = false;
});

$("#view").addEventListener(
  "click",
  e => {
    if (Date.now() - lpAt < 700 && e.target.closest(".m-cell")) {
      e.stopImmediatePropagation();
      e.preventDefault();
    }
  },
  true
);

$("#view").addEventListener("contextmenu", e => {
  if (e.target.closest(".m-cell")) e.preventDefault();
});

const hzCls = v => (Math.abs(v) < 0.005 ? "h-zero" : v > 0 ? "h-pos" : v > -NEG_SMALL ? "h-neg1" : "h-neg2");

function gridIcon() {
  return `<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M8 21a8 8 0 0 1 16 0z" fill="var(--hz-soft)"/><path d="M16 6v3M7 10.5l2 2M25 10.5l-2 2" stroke="var(--cal-l)" stroke-width="2.4" stroke-linecap="round"/><path d="M4 22h24" stroke="var(--cal-l)" stroke-width="2.6" stroke-linecap="round"/><path d="M9 26.5h14" stroke="var(--hz-soft)" stroke-width="2.4" stroke-linecap="round"/></svg>`;
}

function hzStart() {
  return Math.max(CUR, Math.min(UI.hzS, HZ_END - 2));
}

function hzHeatHTML() {
  const c = calc(),
    ms = [];

  for (let mi = CUR; mi <= Math.min(MAX_MI, CUR + 11); mi++) ms.push(mi);
  let mx = 1;

  for (const mi of ms) {
    const y = miY(mi),
      m = miM(mi);
    for (let d = 1; d <= dim(y, m); d++) mx = Math.max(mx, c.saldo[`${y}-${pad(m + 1)}-${pad(d)}`] ?? 0);
  }

  const chips = ms
    .map(
      (mi, i) =>
        `<button class="${i ? "" : "on"}" data-hzm="${i}">${MON3[miM(mi)]}${i === 0 || miM(mi) === 0 ? "/" + String(miY(mi)).slice(2) : ""}</button>`
    )
    .join("");

  const months = ms
    .map((mi, i) => {
      const y = miY(mi),
        m = miM(mi),
        n = dim(y, m),
        first = new Date(y, m, 1).getDay();
      const last = c.saldo[`${y}-${pad(m + 1)}-${pad(n)}`] ?? 0;
      let g = `<span class="hzh-b"></span>`.repeat(first);
      for (let d = 1; d <= n; d++) {
        const ds = `${y}-${pad(m + 1)}-${pad(d)}`,
          v = c.saldo[ds] ?? 0;
        let cls = "",
          st = "";
        if (Math.abs(v) < 0.005) cls = "z";
        else if (v < 0) cls = v > -NEG_SMALL ? "n1" : "n2";
        else {
          const a = Math.round(16 + 64 * Math.pow(Math.min(1, v / mx), 1.25));
          cls = a > 46 ? "p hi" : "p";
          st = ` style="--a:${a}%"`;
        }
        g += `<button class="hzh-d num ${cls} ${ds === TODAY ? "today" : ""}"${st} data-hzd="${ds}" data-hzw="${Math.floor((first + d - 1) / 7)}" aria-label="${d} de ${MONTHS[m]}: ${fmt(v)}"><span class="hzh-n">${d}</span><span class="hzh-v">${abbr(v)}</span></button>`;
      }
      return `<section class="hzh-m" data-hzi="${i}"><div class="hzh-h"><b>${MONTHS[m]}${m === 0 || i === 0 ? " " + y : ""}</b><span class="nb">termina com <b class="num ${last < -0.004 ? "neg" : ""}">${brl(last)}</b></span></div>
      <div class="hzh-w" aria-hidden="true">${["d", "s", "t", "q", "q", "s", "s"].map(w => `<i>${w}</i>`).join("")}</div><div class="hzh-g">${g}</div></section>`;
    })
    .join("");

  requestAnimationFrame(() => hzSync(null, false));

  return `<div class="page hzh"><div class="hzh-chips" role="tablist" aria-label="meses"><i class="hzh-lens" aria-hidden="true"></i>${chips}<div class="hzh-ink" aria-hidden="true">${ms.map((mi, i) => `<span>${MON3[miM(mi)]}${i === 0 || miM(mi) === 0 ? "/" + String(miY(mi)).slice(2) : ""}</span>`).join("")}</div></div><div class="hzh-ms casc">${months}</div>
    <button class="hzh-tip" data-hztip aria-live="polite"><span><small></small><b class="num"></b></span><span class="hzh-go">ver o dia${I.chev}</span></button></div>`;
}

function hzFocus(v, ds) {
  const pg = $(".hzh", v);
  if (!pg) return;
  $$(".hzh-d.sel", pg).forEach(x => x.classList.remove("sel"));
  const tip = $(".hzh-tip", pg);
  $$(".hzh-d.hov", pg).forEach(x => x.classList.remove("hov"));

  if (!ds) {
    hzWeek(null);
    tip.classList.remove("on");
    return;
  }

  const b = $(`.hzh-d[data-hzd="${ds}"]`, pg);
  if (!b) return;
  b.classList.add("sel");

  if (isMobile()) b.classList.add("hov");
  else hzWeek(b);

  const val = calc().saldo[ds] ?? 0,
    d = parse(ds);

  $("small", tip).textContent = `${WDL[d.getDay()]}, ${d.getDate()} de ${MONTHS[d.getMonth()]}`;
  const bb = $("b", tip);
  bb.classList.toggle("neg", val < -0.004);
  odoPut(bb, brl(val));
  tip.dataset.d = ds;
  tip.classList.add("on");
}

$("#view").addEventListener("click", e => {
  const pg = e.target.closest(".hzh");
  if (!pg) return;
  const ch = e.target.closest("[data-hzm]");

  if (ch) {
    const i = +ch.dataset.hzm,
      m = $(`.hzh-m[data-hzi="${i}"]`, pg);
    HZL.lock = i;
    hzSync(i, true);
    clearTimeout(HZL.t);
    HZL.t = setTimeout(() => (HZL.lock = null), 900);
    if (m) pg.scrollTo({ top: m.offsetTop - $(".hzh-chips", pg).offsetHeight - 4, behavior: "smooth" });
    return;
  }

  const tip = e.target.closest("[data-hztip]");

  if (tip) {
    if (tip.dataset.d) {
      const d = tip.dataset.d;
      hzFocus($("#view"), null);
      openPanel(d, null);
    }
    return;
  }

  const mh = e.target.closest(".hzh-h");

  if (mh) {
    mh.parentElement.classList.toggle("all");
    return;
  }

  const d = e.target.closest("[data-hzd]");

  if (d) {
    if (d.classList.contains("sel")) {
      hzFocus($("#view"), null);
      openPanel(d.dataset.hzd, null);
    } else hzFocus($("#view"), d.dataset.hzd);
    return;
  }

  hzFocus($("#view"), null);
});

function hzWeek(d) {
  const v = $("#view");

  $$(".hzh-g.wk", v).forEach(g => {
    if (!d || g !== d.closest(".hzh-g")) {
      g.classList.remove("wk");
      $$(".hzh-d.wkon", g).forEach(x => x.classList.remove("wkon", "hov"));
    }
  });

  if (!d) return;

  const g = d.closest(".hzh-g"),
    w = d.dataset.hzw;

  $$(".hzh-d", g).forEach(x => {
    x.classList.toggle("wkon", x.dataset.hzw === w);
    x.classList.toggle("hov", x === d);
  });

  g.classList.add("wk");
}

$("#view").addEventListener("mouseover", e => {
  if (isMobile() || UI.tab !== "horizonte" || !matchMedia("(hover: hover)").matches) return;
  const t = e.target.closest && e.target.closest(".hzh-d, .hzh-g");
  if (t && !t.classList.contains("hzh-d")) return;
  hzWeek(t);
});

$("#view").addEventListener("mouseleave", () => {
  if (!isMobile() && matchMedia("(hover: hover)").matches) hzWeek(null);
});

const HZL = { lock: null, t: 0, cur: -1 };

function hzSync(i, anim) {
  const pg = $("#view .hzh");
  if (!pg) return;

  const bar = $(".hzh-chips", pg),
    lens = $(".hzh-lens", bar);

  if (!bar || !lens) return;
  if (i == null) i = Math.max(0, HZL.cur < 0 ? 0 : HZL.cur);

  const bs = $$("[data-hzm]", bar),
    b = bs[i];

  if (!b) return;

  const ink = $(".hzh-ink", bar),
    L = b.offsetLeft,
    w = b.offsetWidth,
    W = bar.scrollWidth;

  const clip = `inset(0px ${W - L - w}px 0px ${L}px round 999px)`;

  if (!anim) {
    lens.style.transition = "none";
    if (ink) ink.style.transition = "none";
    bar.classList.add("ready");
  }

  lens.style.width = w + "px";
  lens.style.transform = `translateX(${L}px)`;

  if (ink) {
    ink.style.width = W + "px";
    ink.style.clipPath = ink.style.webkitClipPath = clip;
  }

  if (!anim) {
    void lens.offsetWidth;
    lens.style.transition = "";
    if (ink) ink.style.transition = "";
  }

  bs.forEach((x, k) => {
    x.classList.toggle("on", k === i);
    x.setAttribute("aria-selected", k === i);
  });

  if (HZL.cur !== i || !anim)
    bar.scrollTo({ left: b.offsetLeft - (bar.clientWidth - b.offsetWidth) / 2, behavior: anim ? "smooth" : "auto" });

  HZL.cur = i;
}

$("#view").addEventListener(
  "scroll",
  e => {
    const pg = e.target;
    if (!pg.classList || !pg.classList.contains("hzh")) return;

    if (HZL.lock != null) {
      clearTimeout(HZL.t);
      HZL.t = setTimeout(() => (HZL.lock = null), 160);
      return;
    }

    const top = pg.scrollTop + $(".hzh-chips", pg).offsetHeight + 40;
    let cur = 0;

    $$(".hzh-m", pg).forEach((m, i) => {
      if (m.offsetTop <= top) cur = i;
    });

    if (cur !== HZL.cur) hzSync(cur, true);
  },
  true
);

function mobileHorizonHTML() {
  const s = hzStart();
  return pagerHTML("hz", [s - 3 >= CUR ? s - 3 : null, s, s + 3 <= HZ_END - 2 ? s + 3 : null], hzInner);
}

function hzInner(start) {
  const c = calc();
  const ms = [start, start + 1, start + 2];
  let h = `<div class="hz" role="grid" aria-label="horizonte"><div class="hz-head">${ms.map(mi => `<div class="hz-mh ${mi === CUR ? "cur" : ""}">${MON3[miM(mi)]}/${String(miY(mi)).slice(2)}</div>`).join("")}</div>`;

  for (let d = 1; d <= 31; d++) {
    h += `<div class="hz-row">`;
    for (const mi of ms) {
      const y = miY(mi),
        m = miM(mi);
      if (d > dim(y, m)) {
        h += `<span class="hz-d blank"></span><span class="hz-v blank"></span>`;
        continue;
      }
      const ds = `${y}-${pad(m + 1)}-${pad(d)}`,
        wd = new Date(y, m, d).getDay(),
        s = c.saldo[ds] ?? 0;
      const we = wd === 0 || wd === 6 ? "we" : "",
        td = ds === TODAY ? "today" : "";
      h += `<button class="hz-d num ${we} ${td}" data-act="saldo" data-d="${ds}" aria-label="${d} de ${MONTHS[m]}">${d}</button><button class="hz-v num ${hzCls(s)}" data-act="saldo" data-d="${ds}" aria-label="saldo em ${d} de ${MONTHS[m]}: ${fmt(s)}">${abbr(s)}</button>`;
    }
    h += `</div>`;
  }

  return h + `</div>`;
}

$("#view").addEventListener("click", e => {
  const b = e.target.closest("#m-col");
  if (!b) return;

  const opt = (k, lbl, ic) =>
    `<button class="pop-item ${UI.mCol === k ? "on" : ""}" data-col="${k}" role="menuitemradio" aria-checked="${UI.mCol === k}">${ic}${lbl}</button>`;

  openPopover(
    b,
    `<div role="menu" aria-label="escolher coluna">${opt("all", "todas", ti("all"))}${TYPE_ORDER.map(t => opt(t, TYPES[t].col, ti(t))).join("")}</div>`,
    {
      width: 230,
      onMount: el =>
        el.addEventListener("click", ev => {
          const o = ev.target.closest("[data-col]");
          if (o) {
            closePopover();
            setMCol(o.dataset.col);
          }
        })
    }
  );
});

const ecBar = (pct, full, mi) =>
  `<div class="formula ecbar ${full ? "full" : ""}">${ti("economia")}<div class="bar" role="progressbar" aria-label="economias sobre entradas" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(pct)}"><i data-w="${Math.min(100, Math.max(0, pct))}"${mi != null ? ` data-bk="${mi}:ec"` : ""}></i></div>${ti("entrada")}</div>`;

function fx(...parts) {
  return `<div class="formula" aria-hidden="true">${parts.join("")}</div>`;
}

const op = s => `<span>${s}</span>`;

function totaisHTML() {
  const mi = UI.tMonth;
  if (!isMobile()) return `<div class="page">${totaisInner(mi)}</div>`;
  return pagerHTML("tot", [mi > MIN_MI ? mi - 1 : null, mi, mi < MAX_MI ? mi + 1 : null], totaisInner);
}

function totaisInner(mi) {
  const st = monthStats(mi);
  const perf = st.performance;

  const perfS =
    Math.abs(perf) < 0.005 ? ["zerado", ""] : perf < 0 ? ["faltou dinheiro", "bad"] : ["sobrou dinheiro", "good"];

  const pct = st.econPct;

  const ecS =
    st.econVal <= 0
      ? ["nada guardado", ""]
      : pct < 20
        ? ["abaixo do ideal", "bad"]
        : pct <= 30
          ? ["dentro do ideal", "good"]
          : ["acima do ideal", "good"];

  const cvS =
    Math.abs(st.custo) < 0.005
      ? ["zerado", ""]
      : st.custo <= st.custoBase
        ? ["dentro da renda", "good"]
        : ["acima da renda", "bad"];

  const pm = mi - 1 >= MIN_MI ? mi - 1 : null,
    pv = pm != null ? monthStats(pm) : null,
    pName = pm != null ? MONTHS[miM(pm)] : "";

  const chip = (txt, good) => `<span class="cmp ${good == null ? "" : good ? "good" : "bad"}">${txt}</span>`;

  const rel = (cur, old, upGood) => {
    if (!pv || Math.abs(old) < 0.005) return "";
    const d = Math.round(((cur - old) / Math.abs(old)) * 100);
    return chip(`${d > 0 ? "+" : ""}${d}%`, d === 0 ? null : d > 0 === upGood);
  };

  const cmpLine = (txt, ch) => (pv ? `<div class="xo"><span>${txt}</span>${ch}</div>` : "");

  const calcCard = (key, opts) => {
    const { title = CALCS[key].t, formula = "", first = "", value, s = null, extra = "", num = null, cmp = "" } = opts;
    const open = UI.calcOpen.has(key);
    const cf = first ? `<div class="cf show">${first}</div>` : formula ? `<div class="cf">${formula}</div>` : "";
    return `<div class="card calc ${open ? "open" : ""}" data-ctog="${key}" role="button" tabindex="0" aria-expanded="${open}" aria-label="${title}"><h3>${title}<svg class="xv" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></h3>${cf}<div class="big num" ${num != null ? `data-count="${num}"` : ""}>${value}</div>${s ? `<span class="status ${s[1]}">${s[0]}</span>` : ""}${extra}
      <div class="xp" aria-hidden="${!open}">${cmp}<button class="xgo" data-calc="${key}">todos os meses${I.right}</button></div></div>`;
  };

  const econDiff = pv ? r2(pct - pv.econPct) : 0;

  const econChip = pv
    ? chip(
        `${econDiff > 0 ? "+" : econDiff < 0 ? "-" : ""}${pctFmt(Math.abs(econDiff))}`,
        Math.abs(econDiff) < 0.005 ? null : econDiff > 0
      )
    : "";

  const PT = prevTotal();
  let h = `<div class="page-inner"><div><h2 class="section-title">cálculos do mês</h2><div class="calc-grid">`;

  h += calcCard("performance", {
    formula: fx(
      ti("entrada"),
      op("−"),
      ti("saida"),
      op("−"),
      ti("diario"),
      op("−"),
      ti("economia"),
      op("−"),
      ti("cartao"),
      op("−"),
      ti("prev")
    ),
    value: brl(perf),
    s: perfS,
    num: perf,
    cmp: cmpLine(`em ${pName} ${pv ? brl(pv.performance) : ""}`, rel(perf, pv && pv.performance, true))
  });

  h += calcCard("economizado", {
    value: pctFmt(pct),
    s: ecS,
    first: ecBar(pct, false, mi),
    cmp: cmpLine(`em ${pName} ${pv ? pctFmt(pv.econPct) : ""}`, econChip)
  });

  h += calcCard("custo", {
    formula: fx(ti("saida"), op("+"), ti("diario"), op("+"), ti("cartao"), op("+"), ti("prev")),
    value: brl(st.custo),
    s: cvS,
    num: st.custo,
    cmp: cmpLine(`em ${pName} ${pv ? brl(pv.custo) : ""}`, rel(st.custo, pv && pv.custo, false))
  });

  h += calcCard("diarioMedio", {
    title: "diário",
    formula: fx(ti("diario"), op("/"), op(`${st.diarioDias}`)),
    value: `${brl(st.diarioTot)}${PT > 0.004 ? `<span class="big-of"> / ${brl(PT)}</span>` : ""}`,
    extra: diarioChart(mi, PT),
    cmp: cmpLine(
      `média por dia ${brl(st.diarioMedio)} · ${pName} ${pv ? brl(pv.diarioMedio) : ""}`,
      rel(st.diarioMedio, pv && pv.diarioMedio, false)
    )
  });

  const mvTot = r2(TYPE_ORDER.reduce((a, t) => a + (st.all[t] || 0), 0)),
    mvMax = Math.max(1, ...TYPE_ORDER.map(t => st.all[t] || 0));

  h += `</div></div><div class="mvb" data-mvtot="${mvTot}"><h2 class="section-title">movimentações do mês</h2><div class="mvb-h"><span class="mvb-l">total do mês</span><b class="num mvb-v">${brl(mvTot)}</b></div><div class="list">`;

  for (const t of TYPE_ORDER)
    h += `<button class="row mvb-r" data-mlist="${t}" data-mv="${st.all[t] || 0}"><span class="mvb-top">${ti(t, true)}<span class="grow">${TYPES[t].label}</span><span class="val num">${brl(st.all[t])}</span>${I.chev}</span><span class="mvb-t" aria-hidden="true"><i data-w="${(((st.all[t] || 0) / mvMax) * 100).toFixed(1)}" data-bk="${mi}:${t}" style="background:var(--c-${t})"></i></span></button>`;

  h += `<button class="row" data-mlist="all"><span class="grow row-link">ver todas</span><span class="muted">${st.list.length} ${st.list.length === 1 ? "movimentação" : "movimentações"}</span>${I.chev}</button></div></div>`;
  const pdays = prevDaysIn(mi);
  h += `<div><h2 class="section-title">previsão de diário do mês</h2><div class="list"><button class="row" data-openprev aria-label="previsão de diário: ${pdays} ${pdays === 1 ? "dia" : "dias"}, ${brl(st.P)}">${ti("prev", true)}<span class="grow">previsão de diário <span class="pv-x num">x${pdays}</span></span><span class="val num">${brl(st.P)}</span>${I.chev}</button></div></div>`;
  return h + `</div>`;
}

function diarioChart(mi, PT) {
  const days = dim(miY(mi), miM(mi)),
    first = miFirst(mi);

  const upto = mi < CUR ? days : mi > CUR ? 0 : NOW.getDate();

  const tm = tagMap(),
    byDay = new Array(days + 1).fill(0);

  for (const x of occs(first, miLast(mi)))
    if (x.tx.type === "diario" && !ignores(x.tx, "diarioMedio", tm)) byDay[+x.date.slice(8)] += x.value;

  const acc = [];
  let a = 0;

  for (let d = 1; d <= upto; d++) {
    a += byDay[d];
    acc.push(a);
  }

  if (!(PT > 0.004) && !(a > 0.004)) return "";

  const W = 300,
    H = 72,
    top = Math.max(PT, a, 1) * 1.04;

  const x = d => 3 + ((d - 1) / Math.max(1, days - 1)) * (W - 6),
    y = v => H - 3 - (v / top) * (H - 8);

  let svg = `<svg class="dchart" viewBox="0 0 ${W} ${H}" aria-hidden="true">`;
  if (PT > 0.004) svg += `<line x1="${x(1)}" y1="${y(0)}" x2="${x(days)}" y2="${y(PT)}" class="dc-prev"/>`;

  if (acc.length) {
    const pts = acc.map((v, i) => `${x(i + 1).toFixed(1)},${y(v).toFixed(1)}`).join(" ");
    svg += `<polygon class="dc-area" points="${x(1).toFixed(1)},${y(0).toFixed(1)} ${pts} ${x(acc.length).toFixed(1)},${y(0).toFixed(1)}"/><polyline class="dc-line" points="${pts}"/>`;
    if (mi === CUR) svg += `<circle class="dc-dot" cx="${x(acc.length).toFixed(1)}" cy="${y(a).toFixed(1)}" r="4.5"/>`;
  }

  return svg + `</svg>`;
}

function mvFocus(row) {
  $$(".mvb").forEach(box => {
    const rs = $$(".mvb-r", box),
      on = row && box.contains(row);
    rs.forEach(r => {
      r.classList.toggle("sel", !!on && r === row);
      r.classList.toggle("dim", !!on && r !== row);
    });
    const v = $(".mvb-v", box),
      l = $(".mvb-l", box);
    if (on) {
      l.textContent = TYPES[row.dataset.mlist].label;
      odoPut(v, brl(+row.dataset.mv));
    } else if (l.textContent !== "total do mês") {
      l.textContent = "total do mês";
      odoPut(v, brl(+box.dataset.mvtot));
    }
  });
}

function toggleCalc(card) {
  const key = card.dataset.ctog,
    open = !UI.calcOpen.has(key);

  if (open) UI.calcOpen.add(key);
  else UI.calcOpen.delete(key);

  $$(`[data-ctog="${key}"]`).forEach(c => {
    c.classList.toggle("open", open);
    c.setAttribute("aria-expanded", open);
    $(".xp", c)?.setAttribute("aria-hidden", !open);
  });
}

$("#view").addEventListener("keydown", e => {
  const ct = e.target.closest && e.target.closest("[data-ctog]");

  if (ct && e.target === ct && (e.key === "Enter" || e.key === " ")) {
    e.preventDefault();
    toggleCalc(ct);
  }
});

$("#view").addEventListener("click", e => {
  const cc = e.target.closest("[data-calc]");
  if (cc) return openCalcScreen(cc.dataset.calc, miY(UI.tMonth));
  const ct = e.target.closest("[data-ctog]");
  if (ct) return toggleCalc(ct);
  if (e.target.closest("[data-openprev]")) return openPrevScreen();
  const ml = e.target.closest("[data-mlist]");
  if (ml && ml.classList.contains("mvb-r") && !ml.classList.contains("sel")) return mvFocus(ml);
  if (ml) openMonthScreen(UI.tMonth, ml.dataset.mlist);
  const box = e.target.closest(".mvb");
  if (box || e.target.closest(".page")) mvFocus(null);
});

const PANEL = { open: false, mode: "day", date: TODAY, mi: CUR, filter: null };

function openPanel(date, types, only) {
  Object.assign(PANEL, {
    open: true,
    mode: "day",
    calc: null,
    calcF: null,
    date,
    only: only || null,
    filter: types && types.length === 1 ? types[0] : null
  });

  renderPanel();
}

function openMonthScreen(mi, type) {
  Object.assign(PANEL, {
    open: true,
    mode: "month",
    calc: null,
    calcF: null,
    only: null,
    mi,
    filter: type === "all" ? null : type
  });

  renderPanel();
}

function openCalcScreen(key, year) {
  Object.assign(PANEL, {
    open: true,
    mode: "calc",
    only: null,
    calc: key,
    year,
    calcF: null,
    filter: null,
    detail: null
  });

  renderPanel();
}

function calcScreen() {
  const key = PANEL.calc,
    C = CALCS[key],
    Y = PANEL.year;

  const minY = miY(MIN_MI),
    maxY = miY(MAX_MI);

  const mis = [];

  for (let m = 0; m < 12; m++) {
    const mi = Y * 12 + m;
    if (mi >= MIN_MI && mi <= MAX_MI) mis.push(mi);
  }

  const stats = mis.map(mi => [mi, monthStats(mi)]);
  const money = v => `<span class="num ${v < -0.004 ? "neg" : ""}">${brl(v)}</span>`;
  let total = "";

  if (key === "economizado") {
    const ec = r2(stats.reduce((a, [, s]) => a + s.econVal, 0)),
      en = r2(stats.reduce((a, [, s]) => a + s.econBase, 0)),
      p = en > 0 ? (ec / en) * 100 : 0;
    total = `<div class="cs-total"><span class="cs-k">total no ano</span><span class="cs-big num">${pctFmt(p)}</span>${ecBar(p, true)}
      <div class="cs-pair"><div><span class="cs-k">economias</span><b class="num">${brl(ec)}</b></div><div><span class="cs-k">entradas</span><b class="num">${brl(en)}</b></div></div></div>`;
  } else if (key === "custo") {
    total = `<div class="cs-total"><span class="cs-k">total no ano</span><span class="cs-big num">${brl(r2(stats.reduce((a, [, s]) => a + s.custo, 0)))}</span></div>`;
  }

  const rows = stats
    .map(([mi, s]) => {
      const name = `<b>${MONTHS[miM(mi)]}</b>`;
      if (key === "economizado")
        return `<button class="crow" data-cmonth="${mi}" aria-label="${MONTHS[miM(mi)]} de ${miY(mi)}: ver movimentações"><div class="crow-top">${name}<span class="num">${pctFmt(s.econPct)}</span></div>${ecBar(s.econPct, true)}
      <div class="cs-pair"><div><span class="cs-k">economias</span><b class="num">${brl(s.econVal)}</b></div><div><span class="cs-k">entradas</span><b class="num">${brl(s.econBase)}</b></div></div></button>`;
      if (key === "diarioMedio")
        return `<button class="crow" data-cmonth="${mi}" aria-label="${MONTHS[miM(mi)]} de ${miY(mi)}: ver movimentações"><div class="crow-top">${name}<span class="crow-v"><span class="num">${brl(s.diarioMedio)}</span><span class="crow-sub num">${brl(s.diarioTot)} / ${s.diarioDias}</span></span></div></button>`;
      return `<button class="crow" data-cmonth="${mi}" aria-label="${MONTHS[miM(mi)]} de ${miY(mi)}: ver movimentações"><div class="crow-top">${name}${money(key === "performance" ? s.performance : s.custo)}</div></button>`;
    })
    .join("");

  const head = `<button class="icon-btn flat" data-pclose aria-label="voltar">${I.back}</button><div class="ph-mid start"><span class="ph-title">${C.t}</span></div><div class="ph-right"></div>`;

  const body = `<div class="pbar"><div class="pill-nav" role="group" aria-label="ano"><button class="icon-btn flat" data-cy="-1" aria-label="ano anterior" ${Y > minY ? "" : "disabled"}>${I.left}</button><span class="num">${Y}</span><button class="icon-btn flat" data-cy="1" aria-label="próximo ano" ${Y < maxY ? "" : "disabled"}>${I.right}</button></div></div>
    <div class="cs">${total}<h3 class="cs-label">${C.list}</h3><div class="crows">${rows}</div></div>`;

  return { head, body, label: C.t };
}

function openCalcMonth(key, mi) {
  Object.assign(PANEL, {
    open: true,
    mode: "month",
    only: null,
    mi,
    calc: key,
    calcF: key,
    filter: null,
    detail: null
  });

  renderPanel();
}

function backToCalc() {
  const key = PANEL.calcF;
  openCalcScreen(key, miY(PANEL.mi));
}

function calcFilterBar(key) {
  const ics = CALC_TYPES[key].map(t => ti(t)).join("") + (CALC_PREV[key] ? ti("prev") : "");
  return `<div class="pbar pfilt" role="note" aria-label="entram na conta de ${CALCS[key].t}"><span class="pf-l">entram na conta:</span><span class="pf-i">${ics}</span></div>`;
}

function closePanel() {
  PANEL.open = false;
  PANEL.view = null;
  $("#drawer-root").innerHTML = "";
}

function ruleText(tx, short) {
  const r = tx.rep || "none",
    rule = txRule(tx);

  if (rule === "same") return "";

  const nx = short ? "próx. útil" : "próximo dia útil",
    pv = short ? "útil anterior" : "dia útil anterior";

  const end = rule === "biz" ? nx : pv,
    b = txBase(tx);

  if (r === "daily") return "dias úteis";
  if (rule === "nth") return `${short ? "" : "todo "}${tx.nth || 5}º dia útil`;
  if (r === "weekly") return `${short ? WDL[b.getDay()] : everyWD(b.getDay())} ou ${end}`;
  if (r === "yearly") return `${short ? "" : "todo "}${pad(b.getDate())}/${pad(b.getMonth() + 1)} ou ${end}`;
  return `${short ? "" : "todo "}dia ${tx.aday || b.getDate()} ou ${end}`;
}

function repShort(x) {
  const r = x.tx.rep || "none";
  if (r === "none") return "";
  if (r === "installment") return `${x.n}/${x.total} mensais`;
  return ruleText(x.tx, true) || REP_LABEL[r];
}

function repText(x) {
  const r = x.tx.rep || "none";

  if (r === "installment") {
    const t = ruleText(x.tx, false);
    return `${x.n}/${x.total} mensais${t ? `, ${t}` : ""}`;
  }

  if (r === "daily" && txRule(x.tx) === "biz") return "diariamente, somente dias úteis";
  return ruleText(x.tx, false) || (r === "none" ? "" : REP_LABEL[r]);
}

const ddmm = s => s.slice(8, 10) + "/" + s.slice(5, 7);
const pendIco = tx => (isPending(tx.id) ? `<span class="pend" aria-label="salvo no aparelho">${CLOUD_OFF}</span>` : "");

function txCard(tx) {
  return tx.type === "cartao" && cardName(tx.cardId) ? esc(cardName(tx.cardId)) : "";
}

function itemHTML(x) {
  const r = repShort(x);

  return `<button class="lrow" data-item="${x.tx.id}" data-date="${x.date}" aria-label="${esc(TYPES[x.tx.type].label)}: ${esc(x.tx.desc)}, ${brl(x.value)}, ${dBR(x.date)}. editar">
    <span class="lrow-top">${ti(x.tx.type, true)}<b class="ellip">${esc(x.tx.desc)}</b><span class="lrow-val num">${brl(x.value)}</span></span>
    <span class="lrow-sub"><span class="num">${[txCard(x.tx), ddmm(x.date)].filter(Boolean).join(" · ")}${pendIco(x.tx)}</span>${r ? `<span class="lrow-rep num">${r}</span>` : ""}</span></button>`;
}

function filterLabel() {
  const f = PANEL.filter;
  return f ? `${ti(f)}<span>${TYPES[f].col}</span>` : `${ti("all")}<span>todas</span>`;
}

function renderPanel() {
  const root = $("#drawer-root"),
    view = [PANEL.mode, PANEL.mode === "day" ? PANEL.date : PANEL.mi, PANEL.calcF, PANEL.only].join("|"),
    same = PANEL.mode !== "calc" && PANEL.view === view && !!root.firstChild;
  let head, body, label;

  if (PANEL.mode === "calc") {
    ({ head, body, label } = calcScreen());
  } else {
    const day = PANEL.mode === "day";
    let mid, list, prevOk, nextOk;
    if (day) {
      const d = PANEL.date;
      prevOk = ymd(addDays(parse(d), -1)) >= miFirst(MIN_MI);
      nextOk = ymd(addDays(parse(d), 1)) <= miLast(MAX_MI);
      mid = `<button class="ph-title ph-date num" data-pcal aria-haspopup="dialog" aria-label="escolher dia, atual: ${dLong(d)}">${ddmm(d)}</button>`;
      list = occs(d, d).sort((a, b) => TYPE_ORDER.indexOf(a.tx.type) - TYPE_ORDER.indexOf(b.tx.type));
    } else {
      const mi = PANEL.mi;
      prevOk = mi > MIN_MI;
      nextOk = mi < MAX_MI;
      mid = `<span class="ph-title num">${MON3[miM(mi)]}/${String(miY(mi)).slice(2)}</span>`;
      list = occs(miFirst(mi), miLast(mi)).sort(
        (a, b) => b.date.localeCompare(a.date) || TYPE_ORDER.indexOf(a.tx.type) - TYPE_ORDER.indexOf(b.tx.type)
      );
    }
    let prevRow = "";
    if (PANEL.calcF) {
      const key = PANEL.calcF,
        ok = CALC_TYPES[key],
        tm = tagMap();
      list = list.filter(x => ok.includes(x.tx.type) && !ignores(x.tx, key, tm));
      const P = CALC_PREV[key] ? r2(perDayPrev() * prevDaysIn(PANEL.mi)) : 0;
      if (P > 0.004)
        prevRow = `<div class="lrow static" role="group" aria-label="previsão de diário: ${brl(P)}"><span class="lrow-top">${ti("prev")}<b class="ellip">previsão de diário</b><span class="lrow-val num">${brl(P)}</span></span><span class="lrow-sub">previsão dos dias que ainda vão chegar</span></div>`;
    } else if (day && PANEL.only) {
      list = list.filter(x => x.tx.id === PANEL.only);
    } else {
      if (PANEL.filter) list = list.filter(x => x.tx.type === PANEL.filter);
      const pd = perDayPrev();
      if (day && PANEL.date > TODAY && pd > 0.004 && (!PANEL.filter || PANEL.filter === "diario"))
        prevRow = `<div class="lrow static" role="group" aria-label="previsão de diário: ${brl(pd)}"><span class="lrow-top">${ti("prev")}<b class="ellip">previsão de diário</b><span class="lrow-val num">${brl(pd)}</span></span><span class="lrow-sub">previsão para o dia</span></div>`;
    }
    head = `<button class="icon-btn flat" ${PANEL.calcF ? "data-pcalcback" : "data-pclose"} aria-label="voltar">${I.back}</button>
      <div class="ph-mid"><button class="icon-btn flat" data-pstep="-1" aria-label="${day ? "dia anterior" : "mês anterior"}" ${prevOk ? "" : "disabled"}>${I.left}</button>${mid}<button class="icon-btn flat" data-pstep="1" aria-label="${day ? "próximo dia" : "próximo mês"}" ${nextOk ? "" : "disabled"}>${I.right}</button></div>
      <div class="ph-right"><button class="icon-btn flat" data-padd aria-label="adicionar movimentação" aria-haspopup="menu">${I.plus}</button></div>`;
    const dd = `<button class="pill-dd" data-pfilter aria-haspopup="menu" aria-label="filtrar por tipo, atual: ${PANEL.filter ? TYPES[PANEL.filter].col : "todas"}">${filterLabel()}<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M6 9l6 6 6-6"/></svg></button>`;
    const items = !S.loaded
      ? `<div class="skel"></div><div class="skel"></div><div class="skel"></div>`
      : list.length || prevRow
        ? `<div class="lrows ${same ? "" : "casc"}">${list.map(itemHTML).join("")}${prevRow}</div>`
        : `<div class="empty"><button class="plus" data-padd aria-label="adicionar movimentação">${I.plus.replace("<svg", '<svg width="26" height="26"')}</button><span>sem movimentações por aqui.<br>toque no + para adicionar.</span></div>`;
    const dsal =
      day && !PANEL.calcF && S.loaded
        ? `<div class="dsal"><small>saldo no fim do dia</small><div class="amt num ${(calc().saldo[PANEL.date] ?? 0) < -0.004 ? "neg" : ""}"><sup>R$</sup><span data-dsal></span></div></div>`
        : "";
    body = `${dsal}${PANEL.calcF ? calcFilterBar(PANEL.calcF) : day && PANEL.only ? `<div class="pbar" style="padding:0;height:10px" aria-hidden="true"></div>` : `<div class="pbar">${dd}</div>`}${items}`;
  }

  const fresh = !root.firstChild && !PANEL.flip,
    code = head + body.replace(' casc"', ' "') + (PANEL.mode === "day" ? (calc().saldo[PANEL.date] ?? 0) : "");
  if (same && PANEL.code === code) return;
  const kind = PANEL.shown === PANEL.filter,
    top = same && kind ? $(".drawer-body", root).scrollTop : 0,
    n0 = $$(".lrow", root).length;
  Object.assign(PANEL, { view, code, shown: PANEL.filter });
  const put = () => {
    root.innerHTML = `<div class="drawer-ov" data-pclose ${fresh ? "" : 'style="animation:none"'}></div><aside class="drawer screen" role="dialog" aria-label="${label || (PANEL.mode === "day" ? "movimentações do dia" : "movimentações do mês")}" ${fresh ? "" : 'style="animation:none"'}><div class="drawer-head ph">${head}</div><div class="drawer-body pb">${body}</div></aside>`;
    if (top) $(".drawer-body", root).scrollTop = top;
  };
  if (same)
    MV.run(
      root,
      {
        k: ".lrow, .empty",
        id: el => (el.dataset.item ? el.dataset.item + el.dataset.date : el.className.split(" ")[0]),
        t: "[data-pfilter] > span:not(.ti)",
        i: "[data-pfilter] > .ti",
        box: "#drawer-root .drawer-body",
        ms: kind && body.split('class="lrow"').length - 1 > n0 ? 300 : 250,
        max: 200
      },
      put
    );
  else put();

  if (PANEL.mode === "calc")
    requestAnimationFrame(() => $$("#drawer-root .bar i").forEach(b => (b.style.width = b.dataset.w + "%")));

  const ds = $("#drawer-root [data-dsal]");

  if (ds) {
    const v = calc().saldo[PANEL.date] ?? 0,
      txt = fmt(Math.abs(v)).replace(/^/, v < -0.004 ? "- " : "");
    if (PANEL.lastSal != null && PANEL.lastDate === PANEL.date) {
      odoPut(ds, PANEL.lastSal);
      requestAnimationFrame(() => requestAnimationFrame(() => odoPut(ds, txt)));
    } else odoPut(ds, txt);
    PANEL.lastSal = txt;
    PANEL.lastDate = PANEL.date;
  }
}

$("#drawer-root").addEventListener("click", e => {
  const cy = e.target.closest("[data-cy]");
  if (!cy || cy.disabled || PANEL.mode !== "calc") return;
  const d = +cy.dataset.cy;
  PANEL.year += d;
  renderPanel();
  const el = $("#drawer-root .cs");
  if (el) animateSlideEl(el, d);
});

$("#drawer-root").addEventListener("click", e => {
  const t = e.target;
  if (t.closest("[data-pcalcback]")) return backToCalc();
  const cm = t.closest("[data-cmonth]");
  if (cm) return openCalcMonth(PANEL.calc, +cm.dataset.cmonth);
  if (t.closest("[data-pclose]")) return closePanel();
  const st = t.closest("[data-pstep]");

  if (st) {
    const d = +st.dataset.pstep;
    PANEL.only = null;
    if (PANEL.mode === "day") PANEL.date = ymd(addDays(parse(PANEL.date), d));
    else PANEL.mi += d;
    renderPanel();
    const el = $("#drawer-root .lrows, #drawer-root .empty");
    if (el) animateSlideEl(el, d);
    return;
  }

  const pc = t.closest("[data-pcal]");

  if (pc) {
    datePicker(pc, PANEL.date, v => {
      PANEL.date = v;
      PANEL.only = null;
      renderPanel();
    });
    return;
  }

  const pf = t.closest("[data-pfilter]");

  if (pf) {
    const opt = (k, lbl, ic) =>
      `<button class="pop-item ${(PANEL.filter || "all") === k ? "on" : ""}" data-fk="${k}" role="menuitemradio" aria-checked="${(PANEL.filter || "all") === k}">${ic}${lbl}</button>`;
    openPopover(
      pf,
      `<div role="menu" aria-label="filtrar por tipo">${opt("all", "todas", ti("all"))}${TYPE_ORDER.map(k => opt(k, TYPES[k].col, ti(k))).join("")}</div>`,
      {
        width: pf.offsetWidth,
        onMount: el =>
          el.addEventListener("click", ev => {
            const b = ev.target.closest("[data-fk]");
            if (b) {
              PANEL.filter = b.dataset.fk === "all" ? null : b.dataset.fk;
              closePopover();
              renderPanel();
            }
          })
      }
    );
    return;
  }

  const add = t.closest("[data-padd]");

  if (add) {
    const date = PANEL.mode === "day" ? PANEL.date : PANEL.mi === CUR ? TODAY : miFirst(PANEL.mi);
    const types = PANEL.calcF ? CALC_TYPES[PANEL.calcF] : PANEL.filter ? [PANEL.filter] : TYPE_ORDER;
    const lt = lastType();
    return openQuick({ date, type: types.includes(lt) ? lt : types[0] });
  }

  const it = t.closest("[data-item]");

  if (it) {
    const tx = S.txs.find(x => x.id === it.dataset.item);
    if (tx) openForm({ tx, occ: it.dataset.date });
  }
});

document.addEventListener("touchstart", () => {}, { passive: true });

function animateSlideEl(el, dir) {
  el.classList.remove("slide-l", "slide-r");
  void el.offsetWidth;
  el.classList.add(dir > 0 ? "slide-l" : "slide-r");
}

function occInfo(tx, date) {
  let r = null;

  expand(tx, date, date, (d, v, n, t, b) => {
    r = { date: d, value: v, n, total: t, base: b };
  });

  return r;
}

function nextOccDate(tx, date) {
  let r = null;

  expand(tx, ymd(addDays(parse(date), 1)), miLast(MAX_MI), d => {
    r = d;
    return false;
  });

  return r;
}

const dayDiff = (a, b) => Math.round((parse(b) - parse(a)) / 864e5);
const shiftDate = (s, n) => ymd(addDays(parse(s), n));

function scopeDots(tx, date) {
  if (!tx || !date) return null;
  const prev = [];

  expand(tx, tx.date, ymd(addDays(parse(date), -1)), d => {
    prev.push(d);
  });

  const next = [];

  expand(tx, ymd(addDays(parse(date), 1)), miLast(MAX_MI), d => {
    next.push(d);
    if (next.length >= 5) return false;
  });

  const p = prev.slice(-2),
    list = [...p.map(d => ({ d, k: -1 })), { d: date, k: 0 }, ...next.map(d => ({ d, k: 1 }))];

  return s =>
    `<span class="scp-dots">${list.map(o => `<i class="${o.k === 0 ? "cur " : ""}${s === "all" || (s === "from" && o.k >= 0) || (s === "one" && o.k === 0) ? "hit" : ""}"></i>`).join("")}</span>`;
}

function scopeModal({ title, kind, labels, tx, date }) {
  return new Promise(res => {
    let done = false;
    const dots = scopeDots(tx, date);
    const m = openModal({
      title,
      body: tx ? `<p class="scp-sub">${esc(tx.desc || "")}</p>` : "",
      foot: `<div class="scp ${kind}">${["one", "from", "all"].map((k, i) => `<button class="scp-b" data-s="${k}"><span>${labels[i]}</span>${dots ? dots(k) : ""}</button>`).join("")}</div><button class="btn-link" data-no>cancelar</button>`,
      onClose: () => {
        if (!done) res(null);
      },
      cls: "cmodal"
    });
    m.el.addEventListener("click", e => {
      if (e.target.closest("[data-no]")) return m.close();
      const b = e.target.closest("[data-s]");
      if (!b || b.disabled) return;
      done = true;
      m.close();
      res(b.dataset.s);
    });
  });
}

function chooseScope({ title, tx, date }) {
  return scopeModal({
    title,
    kind: "save",
    tx,
    date,
    labels: ["salvar somente nesta", "salvar nesta e nas próximas", "salvar em todas"]
  });
}

function chooseDelScope(hasNext, tx, date) {
  return scopeModal({
    title: "apagar repetições",
    kind: "del",
    tx,
    date,
    labels: ["apagar somente esta", "apagar esta e as próximas", "apagar todas"]
  });
}

async function deleteOcc(tx, date) {
  if (!tx) return;
  return deleteUndo(tx, date);

  if ((tx.rep || "none") === "none") {
    if (!(await confirmBox({ title: "apagar movimentação", text: "essa ação não poderá ser desfeita.", ok: "apagar" })))
      return;
    await delTx(tx.id);
    afterDelete();
    return;
  }

  const nd = nextOccDate(tx, date);
  const s = await chooseDelScope(!!nd, tx, date);
  if (!s) return;
  const first = occInfo(tx, date)?.n === 1;

  if (s === "all" || (s === "from" && first)) await delTx(tx.id);
  else if (s === "one") await saveTx(tx.id, { ...stripId(tx), skip: [...(tx.skip || []), date] });
  else if (s === "from") await saveTx(tx.id, { ...stripId(tx), endBefore: date });
  else if (s === "next") await saveTx(tx.id, { ...stripId(tx), endBefore: nd });

  afterDelete();
}

function afterDelete() {
  if (PANEL.open) renderPanel();
}

function parseMoney(str) {
  const dg = String(str).replace(/\D/g, "");
  return dg ? parseInt(dg, 10) / 100 : 0;
}

function openForm({ type = "saida", date = TODAY, tx = null, occ = null, pre = {} } = {}) {
  closePopover();
  const edit = !!tx;
  const recurring = edit && (tx.rep || "none") !== "none";
  const occD = recurring ? occ || tx.date : edit ? tx.date : null;
  const oi = recurring ? occInfo(tx, occD) : null;
  const perInst = edit && tx.rep === "installment";

  const f = edit
    ? {
        value: perInst ? (oi ? Math.abs(oi.value) : r2(tx.value / (tx.installments || 1))) : tx.value,
        resg: !!tx.resg,
        type: tx.type,
        desc: tx.desc,
        date: occD,
        rep: tx.rep || "none",
        until: tx.until || "forever",
        count: tx.count || 2,
        installments: tx.installments || 2,
        tags: [...(tx.tags || [])],
        cardId: tx.cardId || "",
        mday: txRule(tx),
        nth: tx.nth || 5,
        aday: tx.aday || (txRule(tx) !== "same" && oi ? +oi.base.slice(8) : +occD.slice(8))
      }
    : {
        value: pre.value || 0,
        resg: false,
        type,
        desc: pre.desc || "",
        date,
        rep: "none",
        until: "forever",
        count: 2,
        installments: 2,
        tags: [],
        cardId: type === "cartao" ? defCardId() : "",
        mday: "same",
        nth: 5,
        aday: +date.slice(8)
      };

  if (edit && txRule(tx) !== "same" && oi && oi.base) f.date = oi.base;
  const MONTHLY = () => f.rep === "monthly" || f.rep === "installment";

  const RULES = () =>
    f.rep === "daily"
      ? ["same", "biz"]
      : MONTHLY()
        ? ["same", "biz", "prev", "nth"]
        : ["weekly", "yearly"].includes(f.rep)
          ? ["same", "biz", "prev"]
          : ["same"];

  const isRule = () => f.mday !== "same" && RULES().includes(f.mday);
  let manualDate = false;
  const effDate = ds => (manualDate ? ds : ruleDate(ds));

  const ruleDate = ds => {
    if (!isRule()) return ds;
    const d = parse(ds);
    if (f.rep === "daily") return ymd(nextBiz(d));
    if (MONTHLY()) return ymd(monthDate(f.mday, d.getFullYear(), d.getMonth(), f.aday, f.nth));
    return ymd(shiftBiz(d, f.mday));
  };

  const dm = () => {
    const d = parse(f.date);
    return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}`;
  };

  const DAY_TXT = () =>
    f.rep === "weekly" ? everyWD(parse(f.date).getDay()) : f.rep === "yearly" ? `dia ${dm()}` : `dia ${f.aday}`;

  const DAY_SHORT = () =>
    f.rep === "weekly" ? WDL[parse(f.date).getDay()] : f.rep === "yearly" ? dm() : `dia ${f.aday}`;

  const MDAY_LABEL = () => {
    const m = isRule() ? f.mday : "same";
    if (f.rep === "daily") return m === "biz" ? "somente dias úteis" : "todos os dias";
    if (m === "nth") return `${f.nth}º dia útil`;
    if (m === "biz") return `${DAY_SHORT()} ou próximo útil`;
    if (m === "prev") return `${DAY_SHORT()} ou útil anterior`;
    return f.rep === "weekly" ? everyWD(parse(f.date).getDay()) : "mesmo dia";
  };

  const MDAY_TITLE = () => (f.rep === "daily" ? "repete em" : "repete no");

  const m = openModal({
    title: edit ? "editar movimentação" : "adicionar movimentação",
    body: "",
    cls: "form-modal",
    headExtra: edit
      ? `<button class="icon-btn flat is-danger f-del" id="f-del" aria-label="apagar movimentação">${I.trash}</button>`
      : "",
    foot: `<button class="btn block" id="f-submit"></button><button class="btn-link" id="f-cancel">cancelar</button>`
  });

  const el = m.el;

  if (edit) {
    el.classList.add("is-edit");
    $("#f-del", el).onclick = () => {
      m.close();
      deleteOcc(tx, occD || tx.date);
    };
  }

  const REP_ICO = DI.repete;
  const PEN = DI.descricao;
  const CAL = I.cal.replace("<svg", '<svg width="22" height="22"');

  const CHEV =
    '<svg class="fr-chev" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M6 9l6 6 6-6"/></svg>';

  let SHOWN = {};

  function draw() {
    const inst = f.rep === "installment",
      repeats = ["monthly", "weekly", "daily", "yearly"].includes(f.rep);
    const pi = perInst && inst;
    const put = () => m.setBody(`
      <div class="f-money"><span class="flabel sr-only" id="lbl-val">${pi ? "valor da parcela" : inst ? "valor total" : "valor"}</span>
        <span class="f-cur">R$</span><input id="f-val" autocomplete="off" inputmode="numeric" aria-labelledby="lbl-val" class="num" placeholder="0,00" value="${f.value ? fmt(f.value) : ""}"></div>
      ${inst ? `<p class="f-hint num">${pi ? `valor de cada parcela` : `${f.installments}x de ${brl(f.value / f.installments)}`}</p>` : ""}
      <div class="frows">
        <button class="frow" id="f-type" aria-haspopup="dialog" aria-label="tipo: ${TYPES[f.type].label}. mudar"><span class="fr-ico">${ti(f.type, true)}</span><span class="fr-main">${TYPES[f.type].label}</span>${CHEV}</button>
        ${f.type === "economia" ? `<button class="frow" id="f-resg" aria-haspopup="dialog" aria-label="${f.resg ? "resgatar" : "guardar"}. mudar"><span class="fr-ico">${BI[f.resg ? "resgatar" : "guardar"].replace("<svg", '<svg width="22" height="22"')}</span><span class="fr-main">${f.resg ? "resgatar" : "guardar"}</span>${CHEV}</button>` : ""}
        <label class="frow"><span class="fr-ico">${PEN}</span><input class="fr-input" id="f-desc" autocomplete="off" maxlength="80" placeholder="descrição" aria-label="descrição" value="${esc(f.desc)}"></label>
        ${f.type === "cartao" ? `<button class="frow" id="f-card" aria-haspopup="dialog" aria-label="cartão: ${f.cardId && cardName(f.cardId) ? esc(cardName(f.cardId)) : "nenhum escolhido"}. ${f.cardId && cardName(f.cardId) ? "mudar" : "escolher"}"><span class="fr-ico">${I.card.replace("<svg", '<svg width="22" height="22"')}</span><span class="fr-main ellip ${f.cardId && cardName(f.cardId) ? "" : "fr-ph"}">${f.cardId && cardName(f.cardId) ? esc(cardName(f.cardId)) : "qual cartão?"}</span>${CHEV}</button>` : ""}
        <button class="frow" id="f-date" aria-haspopup="dialog" aria-label="data: ${dBR(effDate(f.date))}. mudar"><span class="fr-ico">${CAL}</span><span class="fr-main">data</span><span class="fr-val num">${dBR(effDate(f.date))}</span>${CHEV}</button>
        <button class="frow" id="f-rep" aria-haspopup="dialog" aria-label="repetição: ${REP_LABEL[f.rep]}. mudar"><span class="fr-ico">${REP_ICO}</span><span class="fr-main">${REP_LABEL[f.rep]}</span>${CHEV}</button>
        ${RULES().length > 1 ? `<button class="frow" id="f-mday" aria-haspopup="dialog" aria-label="${MDAY_TITLE()}: ${MDAY_LABEL()}. mudar"><span class="fr-ico">${CAL}</span><span class="fr-main">${MDAY_TITLE()}</span><span class="fr-val">${MDAY_LABEL()}</span>${CHEV}</button>` : ""}
        ${repeats ? `<button class="frow" id="f-until" aria-haspopup="dialog" aria-label="até quando: ${f.until === "count" ? `${f.count} vezes` : "sem data para acabar"}. mudar"><span class="fr-ico">${I.horizonte.replace("<svg", '<svg width="22" height="22"')}</span><span class="fr-main">até quando</span><span class="fr-val num">${f.until === "count" ? `${f.count} vezes` : "sem data para acabar"}</span>${CHEV}</button>` : ""}
        ${inst ? `<div class="frow"><span class="fr-ico">${I.card.replace("<svg", '<svg width="22" height="22"')}</span><span class="fr-main">parcelas</span><span class="istep"><button class="icon-btn" data-inst="-1" aria-label="menos uma parcela">−</button><b class="num" aria-live="polite">${f.installments}</b><button class="icon-btn" data-inst="1" aria-label="mais uma parcela">+</button></span></div>` : ""}
      </div>`);
    const row = x => x.closest(".frow")?.querySelector("[id]")?.id || x.closest(".frow")?.id || "";
    MV.run(
      el,
      {
        k: ".frows > .frow, .f-hint, .modal-foot > *",
        id: x => x.id || row(x) || (x.classList.contains("frow") ? "inst" : x.className.split(" ")[0]),
        t: ".frow .fr-main, .frow .fr-val",
        i: ".frow > .fr-ico",
        tid: x => (x.closest(".frow").id || "x") + x.className.split(" ")[0],
        ms: 220
      },
      put
    );
    const same = SHOWN.rep === f.rep && inst,
      up = f.installments >= SHOWN.n;
    if (same && SHOWN.n !== f.installments) {
      const q = $(".istep b", el),
        hint = $(".f-hint", el);
      MV.digits(q, String(SHOWN.n), 200, up);
      if (hint && SHOWN.hint) MV.digits(hint, SHOWN.hint, 200, up);
    }
    SHOWN = { rep: f.rep, n: f.installments, hint: $(".f-hint", el)?.textContent || "" };
    const b = $("#f-submit", el);
    b.className = `btn block btn-t-${f.type}`;
    b.textContent = edit
      ? "salvar alterações"
      : f.type === "economia" && f.resg
        ? "resgatar economia"
        : TYPES[f.type].btn;
  }

  draw();
  if (!edit) $("#f-val", el)?.focus({ preventScroll: true });

  el.addEventListener("input", e => {
    if (e.target.id === "f-val") {
      f.value = parseMoney(e.target.value);
      e.target.value = f.value ? fmt(f.value) : "";
      const h = $(".f-hint", el);
      if (h && !(perInst && f.rep === "installment"))
        h.textContent = `${f.installments}x de ${brl(f.value / f.installments)}`;
    }
    if (e.target.id === "f-desc") f.desc = e.target.value;
  });

  const RESG_ICO = k => `<span class="fr-ico">${BI[k].replace("<svg", '<svg width="22" height="22"')}</span>`;

  const listSheet = (title, items, cur, pick) => {
    const s = openSheet({
      title,
      body: `<div class="slist">${items.map(([k, main, sub, ico]) => `<button class="sitem ${k === cur ? "on" : ""}" data-k="${k}">${ico ? `<span class="si-ico">${ico}</span>` : ""}<span class="si-txt"><b>${main}</b>${sub ? `<span>${sub}</span>` : ""}</span></button>`).join("")}</div>`
    });
    s.el.addEventListener("click", ev => {
      const b = ev.target.closest("[data-k]");
      if (b) {
        s.close();
        pick(b.dataset.k);
      }
    });
  };

  el.addEventListener("click", e => {
    const t = e.target;
    const ins = t.closest("[data-inst]");
    if (ins) {
      f.installments = Math.max(2, Math.min(120, f.installments + +ins.dataset.inst));
      return draw();
    }
    if (t.closest("#f-type"))
      listSheet(
        "tipo",
        TYPE_ORDER.map(k => [k, TYPES[k].label, "", ti(k, true)]),
        f.type,
        k => {
          f.type = k;
          if (k === "cartao" && !f.cardId) f.cardId = defCardId();
          draw();
        }
      );
    if (t.closest("#f-resg"))
      listSheet(
        "economia",
        [
          ["g", "guardar", "", RESG_ICO("guardar")],
          ["r", "resgatar", "", RESG_ICO("resgatar")]
        ],
        f.resg ? "r" : "g",
        k => {
          f.resg = k === "r";
          draw();
        }
      );
    if (t.closest("#f-card"))
      cardSheet(f.cardId, id => {
        f.cardId = id;
        draw();
      });
    if (t.closest("#f-date"))
      datePicker(null, effDate(f.date), v => {
        manualDate = recurring && v !== occD;
        f.date = v;
        f.aday = +v.slice(8);
        draw();
      });
    if (t.closest("#f-mday")) {
      const ok = RULES(),
        cur = isRule() ? f.mday : "same",
        D = DAY_TXT();
      const opt = (k, txt) =>
        ok.includes(k)
          ? `<button class="sitem ${cur === k ? "on" : ""}" data-md="${k}"><span class="si-txt"><b>${txt}</b></span></button>`
          : "";
      const s = openSheet({
        title: MDAY_TITLE(),
        body: `<div class="slist">
          ${f.rep === "daily" ? opt("same", "todos os dias") + opt("biz", "somente dias úteis") : opt("same", D) + opt("biz", `${D} ou próximo dia útil`) + opt("prev", `${D} ou dia útil anterior`)}
          ${
            ok.includes("nth")
              ? `<div class="sitem ${cur === "nth" ? "on" : ""}" data-md="nth" role="button" tabindex="0"><span class="si-txt"><b>dia útil do mês</b></span>
            <span class="istep"><button class="icon-btn" data-nc="-1" aria-label="um dia útil a menos">−</button><b class="num" id="md-n">${f.nth}º</b><button class="icon-btn" data-nc="1" aria-label="um dia útil a mais">+</button></span></div>`
              : ""
          }
        </div><button class="btn block primary" data-mdsave>confirmar</button>`
      });
      let mode = cur,
        n = f.nth;
      s.el.addEventListener("click", ev => {
        const c = ev.target.closest("[data-nc]");
        if (c) {
          n = Math.max(1, Math.min(22, n + +c.dataset.nc));
          MV.count($("#md-n", s.el), n + "º");
          mode = "nth";
        }
        const u = ev.target.closest("[data-md]");
        if (u && !c) mode = u.dataset.md;
        $$("[data-md]", s.el).forEach(x => x.classList.toggle("on", x.dataset.md === mode));
        if (ev.target.closest("[data-mdsave]")) {
          f.mday = mode;
          f.nth = n;
          s.close();
          draw();
        }
      });
    }
    if (t.closest("#f-rep"))
      listSheet(
        "repetição",
        Object.keys(REP_LABEL).map(k => [k, REP_LABEL[k], ""]),
        f.rep,
        k => {
          const wasM = MONTHLY(),
            was = f.rep;
          f.rep = k;
          if (k !== was && !(wasM && MONTHLY())) f.mday = "same";
          draw();
        }
      );
    if (t.closest("#f-until")) {
      const s = openSheet({
        title: "até quando",
        body: `<div class="slist">
          <button class="sitem ${f.until === "forever" ? "on" : ""}" data-u="forever"><span class="si-txt"><b>sem data para acabar</b></span></button>
          <div class="sitem ${f.until === "count" ? "on" : ""}" data-u="count" role="button" tabindex="0"><span class="si-txt"><b>número de repetições</b></span>
            <span class="istep"><button class="icon-btn" data-c="-1" aria-label="menos uma" ${f.count <= 2 ? "disabled" : ""}>−</button><b class="num" id="u-n">${f.count}</b><button class="icon-btn" data-c="1" aria-label="mais uma">+</button></span></div>
        </div><button class="btn block primary" data-usave>confirmar</button>`
      });
      let mode = f.until,
        cnt = f.count;
      s.el.addEventListener("click", ev => {
        const c = ev.target.closest("[data-c]");
        if (c) {
          cnt = Math.max(2, Math.min(999, cnt + +c.dataset.c));
          MV.count($("#u-n", s.el), String(cnt));
          $('[data-c="-1"]', s.el).disabled = cnt <= 2;
          mode = "count";
        }
        const u = ev.target.closest("[data-u]");
        if (u && !c) mode = u.dataset.u;
        $$("[data-u]", s.el).forEach(x => x.classList.toggle("on", x.dataset.u === mode));
        if (ev.target.closest("[data-usave]")) {
          f.until = mode;
          f.count = cnt;
          s.close();
          draw();
        }
      });
    }
    if (t.closest("#f-submit")) submit();
    if (t.closest("#f-cancel")) m.close();
  });

  async function submit() {
    if (!(f.value > 0)) {
      $("#f-val", el)?.focus();
      return fieldErr($("#f-val", el).closest(".f-money") || $("#f-val", el), "informe um valor maior que zero");
    }
    if (f.type === "cartao" && !(f.cardId && cardName(f.cardId))) {
      toast("escolha o cartão desse gasto", true);
      cardSheet(f.cardId, id => {
        f.cardId = id;
        draw();
      });
      return;
    }
    if (f.date < miFirst(MIN_MI) || f.date > miLast(MAX_MI))
      return fieldErr($("#f-submit", el), "a data precisa estar dentro de 5 anos para trás ou para frente");
    const desc = f.desc.trim() || TYPES[f.type].label;
    const rule = isRule(),
      shifts = rule && (f.mday === "biz" || f.mday === "prev") && f.rep !== "daily";
    const base = {
      type: f.type,
      resg: f.type === "economia" && f.resg,
      desc,
      rep: f.rep,
      until: f.until,
      count: f.count,
      installments: f.installments,
      tags: [],
      cardId: f.type === "cartao" ? f.cardId : "",
      skip: [],
      endBefore: null,
      mday: rule ? f.mday : "same",
      nth: rule && f.mday === "nth" ? f.nth : null,
      aday: shifts && MONTHLY() ? f.aday : null,
      bdate: shifts ? f.date : null
    };
    const fDate = effDate(f.date);
    const stored = (v, rep, n) => (rep === "installment" && perInst ? r2(v * n) : r2(v));
    if (!recurring) {
      const data = {
        ...base,
        value: r2(f.value),
        date: fDate,
        createdAt: edit ? tx.createdAt || Date.now() : Date.now()
      };
      if (f.rep === "none") {
        data.mday = "same";
        data.nth = data.aday = data.bdate = null;
      }
      const id = edit ? tx.id : uid("t");
      if (!(await busyBtn($("#f-submit", el), () => saveTx(id, data), edit ? "salvo" : "lançado"))) return;
      m.close();
      pxTrail(fDate, f.type);
      if (PANEL.open) renderPanel();
      return;
    }
    const nd = nextOccDate(tx, occD);
    const s = await chooseScope({ title: "salvar alterações", tx, date: occD, hasNext: !!nd });
    if (!s) return;
    m.close();
    const n = oi ? oi.n : 1,
      now = Date.now();
    const bDelta = dayDiff(oi && oi.base ? oi.base : occD, f.date);
    const fromBase = b => {
      const nb = shiftDate(b, bDelta);
      return { date: ruleDate(nb), bdate: shifts ? nb : null };
    };
    const ruleKey = o => `${txRule(o)}|${o.nth || ""}|${o.aday || ""}`;
    const old = stripId(tx);
    if (s === "one") {
      await saveTx(tx.id, { ...old, skip: [...(tx.skip || []), occD] });
      await saveTx(uid("t"), {
        ...base,
        rep: "none",
        mday: "same",
        nth: null,
        aday: null,
        bdate: null,
        value: r2(f.value),
        date: fDate,
        createdAt: now
      });
    } else if (s === "all" || (s === "from" && n === 1)) {
      const st = fromBase(ymd(txBase(tx)));
      const keep = tx.rep === f.rep && st.date === tx.date && ruleKey(tx) === ruleKey(base);
      await saveTx(tx.id, {
        ...base,
        bdate: st.bdate,
        value: stored(f.value, f.rep, f.installments),
        date: st.date,
        createdAt: tx.createdAt || now,
        skip: keep ? tx.skip || [] : [],
        endBefore: keep ? tx.endBefore || null : null
      });
    } else {
      const cut = s === "from" ? occD : nd;
      const done = s === "from" ? n - 1 : n;
      const cnt =
        f.rep === tx.rep && f.until === "count" && f.count === (tx.count || 2) ? Math.max(1, f.count - done) : f.count;
      const ins =
        f.rep === "installment" && tx.rep === "installment" && f.installments === (tx.installments || 2)
          ? Math.max(1, f.installments - done)
          : f.installments;
      await saveTx(tx.id, { ...old, endBefore: cut });
      const cb = occInfo(tx, cut),
        st = fromBase(cb && cb.base ? cb.base : cut);
      await saveTx(uid("t"), {
        ...base,
        count: cnt,
        installments: ins,
        value: stored(f.value, f.rep, ins),
        date: st.date,
        bdate: st.bdate,
        createdAt: now,
        skip: (tx.skip || []).filter(x => x > cut)
      });
    }
    pxTrail(fDate, f.type);
    if (PANEL.open) renderPanel();
  }
}

function datePicker(anchor, value, onPick) {
  closePopover();

  let sel = value,
    cur = parse(value),
    vy = cur.getFullYear(),
    vm = cur.getMonth();

  const html = () => {
    const first = new Date(vy, vm, 1).getDay(),
      n = dim(vy, vm),
      mi = vy * 12 + vm;
    let g = WD.map(w => `<span class="wd">${w}</span>`).join("");
    const cell = (y, m0, d, out) => {
      const s = `${y}-${pad(m0 + 1)}-${pad(d)}`;
      return `<button data-day="${s}" class="num ${out ? "out" : ""} ${s === sel ? "sel" : ""} ${s === TODAY ? "tdy" : ""}" aria-label="${dLong(s)}" ${s === sel ? 'aria-pressed="true"' : ""}>${d}</button>`;
    };
    const pmi = mi - 1,
      pn = dim(miY(pmi), miM(pmi));
    for (let i = first - 1; i >= 0; i--) g += cell(miY(pmi), miM(pmi), pn - i, true);
    for (let d = 1; d <= n; d++) g += cell(vy, vm, d, false);
    const tail = (7 - ((first + n) % 7)) % 7,
      nmi = mi + 1;
    for (let d = 1; d <= tail; d++) g += cell(miY(nmi), miM(nmi), d, true);
    return `<div class="cal2"><div class="cal2-head"><b>${MONTHS[vm]} de ${vy}</b>
      <button class="icon-btn flat" data-today aria-label="ir para hoje">${I.cal}</button>
      <button class="icon-btn flat" data-cm="-1" aria-label="mês anterior" ${mi <= MIN_MI ? "disabled" : ""}>${I.left}</button>
      <button class="icon-btn flat" data-cm="1" aria-label="próximo mês" ${mi >= MAX_MI ? "disabled" : ""}>${I.right}</button></div>
      <div class="cal2-grid">${g}</div></div><button class="btn block primary" data-dsave>confirmar</button>`;
  };

  const s = openSheet({ title: "data", body: html() });
  const body = $(".modal-body", s.el);

  s.el.addEventListener("click", e => {
    const cm = e.target.closest("[data-cm]");
    if (cm) {
      const mi = vy * 12 + vm + +cm.dataset.cm;
      vy = miY(mi);
      vm = miM(mi);
      body.innerHTML = html();
      const g = $(".cal2-grid", body);
      if (g) animateSlideEl(g, +cm.dataset.cm);
      return;
    }
    if (e.target.closest("[data-today]")) {
      sel = TODAY;
      vy = NOW.getFullYear();
      vm = NOW.getMonth();
      body.innerHTML = html();
      return;
    }
    const d = e.target.closest("[data-day]");
    if (d) {
      sel = d.dataset.day;
      const p = parse(sel);
      vy = p.getFullYear();
      vm = p.getMonth();
      body.innerHTML = html();
      return;
    }
    if (e.target.closest("[data-dsave]")) {
      s.close();
      onPick(sel);
    }
  });
}

function cardSheet(cur, onPick) {
  const s = openSheet({
    title: "cartão",
    body: `${
      S.cards.length
        ? `<div class="slist">${cardsSorted()
            .map(
              c =>
                `<button class="sitem ${c.id === cur ? "on" : ""}" data-card="${c.id}"><span class="si-ico">${ti("cartao", true)}</span><span class="si-txt"><b class="ellip">${esc(c.name)}</b></span></button>`
            )
            .join("")}</div>`
        : ""
    }
    <div class="sheet-new"><button class="btn block primary" data-newcard>${S.cards.length ? "novo cartão" : "adicionar cartão"}</button></div>`
  });

  s.el.addEventListener("click", async e => {
    const c = e.target.closest("[data-card]");
    if (c) {
      s.close();
      onPick(c.dataset.card);
      return;
    }
    if (e.target.closest("[data-newcard]")) {
      s.close();
      openCardForm(null, { pick: true, onCreate: onPick });
    }
  });
}

const cardsSorted = () => [...S.cards].sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0));
const cardName = id => (S.cards.find(c => c.id === id) || {}).name || "";

const BI = {
  warn: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 9v4M12 17h.01"/><path d="M10.3 3.9L1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/></svg>',
  down: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 7l6 6 4-4 8 8"/><path d="M21 11v6h-6"/></svg>',
  up: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 17l6-6 4 4 8-8"/><path d="M21 13V7h-6"/></svg>',
  receipt:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 21V4a1 1 0 0 1 1-1h12a1 1 0 0 1 1 1v17l-3-2-2 2-2-2-2 2-2-2z"/><path d="M9 8h6M9 12h6"/></svg>',
  guardar:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 13v6a1 1 0 0 0 1 1h16a1 1 0 0 0 1-1v-6"/><path d="M12 3v11M7.5 9.5L12 14l4.5-4.5"/></svg>',
  resgatar:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 13v6a1 1 0 0 0 1 1h16a1 1 0 0 0 1-1v-6"/><path d="M12 15V4M7.5 8.5L12 4l4.5 4.5"/></svg>',
  inc: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12M7 10l5 5 5-5"/><path d="M5 21h14"/></svg>',
  wallet:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 7H5a2 2 0 0 1 0-4h13v4"/><path d="M3 5v14a2 2 0 0 0 2 2h15V7"/><path d="M16 14h.01"/></svg>'
};

I.buscar =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>';

Object.assign(UI, { bsQ: "", bsP: { k: "all" }, bsT: null, bsMore: {} });

const bsNorm = s =>
  String(s || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();

const BS_PER = [
  ["all", "todo o período"],
  ["month", "este mês"],
  ["past", "realizadas"],
  ["future", "previstas"],
  ["year", "este ano"],
  ["custom", "escolher datas"]
];

const dYY = s => `${s.slice(8, 10)}/${s.slice(5, 7)}/${s.slice(2, 4)}`;

function bsRange() {
  const P = UI.bsP,
    y = NOW.getFullYear();

  if (P.k === "month") return [miFirst(CUR), miLast(CUR)];
  if (P.k === "past") return [miFirst(MIN_MI), TODAY];
  if (P.k === "future") return [ymd(addDays(NOW, 1)), miLast(MAX_MI)];
  if (P.k === "year") return [`${y}-01-01`, `${y}-12-31`];
  if (P.k === "custom") return [P.from, P.to];
  return [miFirst(MIN_MI), miLast(MAX_MI)];
}

const bsPerLabel = () =>
  UI.bsP.k === "custom" ? `${dYY(UI.bsP.from)} a ${dYY(UI.bsP.to)}` : BS_PER.find(p => p[0] === UI.bsP.k)[1];

function bsSearch() {
  const qk = bsQuick();
  const q = bsNorm(qk ? qk.desc : UI.bsQ);
  if (!q) return null;

  const [from, to] = bsRange(),
    out = [];

  for (const tx of S.txs) {
    if (UI.bsT && tx.type !== UI.bsT) continue;
    if (!bsNorm(tx.desc).includes(q) && !(tx.type === "cartao" && bsNorm(cardName(tx.cardId)).includes(q))) continue;
    expand(tx, from, to, (date, value, n, total) => {
      out.push({ tx, date, value, n, total });
      if (out.length > 5000) return false;
    });
  }

  return out;
}

function bsItem(x) {
  const r = repShort(x),
    yr = x.date.slice(0, 4) !== String(NOW.getFullYear());

  const sub = [txCard(x.tx), yr ? dYY(x.date) : ddmm(x.date)].filter(Boolean).join(" · ") + pendIco(x.tx);

  return `<button class="lrow" data-item="${x.tx.id}" data-date="${x.date}" aria-label="${esc(TYPES[x.tx.type].label)}: ${esc(x.tx.desc)}, ${brl(x.value)}, ${dBR(x.date)}. ver o lançamento">
    <span class="lrow-top">${ti(x.tx.type, true)}<b class="ellip">${esc(x.tx.desc)}</b><span class="lrow-val num">${brl(x.value)}</span></span>
    <span class="lrow-sub"><span class="num">${sub}</span>${r ? `<span class="lrow-rep num">${r}</span>` : ""}</span></button>`;
}

function bsResultsHTML(list) {
  if (!list.length)
    return `<div class="empty bs-none"><span>nada encontrado para "${esc(UI.bsQ.trim())}".<br>tente outro nome ou outro período.</span></div>`;

  const isInf = tx => {
    const r = tx.rep || "none";
    return r !== "none" && r !== "installment" && tx.until !== "count" && !tx.endBefore;
  };

  const futAll = list.filter(x => x.date > TODAY),
    lim = miLast(CUR + 11);

  const fut = futAll.filter(x => !isInf(x.tx) || x.date <= lim).sort((a, b) => a.date.localeCompare(b.date));
  const past = list.filter(x => x.date <= TODAY).sort((a, b) => b.date.localeCompare(a.date));

  const allIn = list.every(x => x.tx.type === "entrada"),
    noIn = !list.some(x => x.tx.type === "entrada");

  const sum = arr =>
    r2(arr.reduce((a, x) => a + (allIn || noIn ? x.value : x.tx.type === "entrada" ? x.value : -x.value), 0));

  const L = allIn
    ? ["recebido", "a receber", "recebidas"]
    : noIn
      ? ["pago", "a pagar", "pagas"]
      : ["realizado", "previsto", "realizadas"];

  let h = `<div class="bs-sum">`;
  if (past.length) h += `<div class="bs-line"><b>${L[0]}</b><span class="num">${brl(sum(past))}</span></div>`;

  const futFin = futAll.filter(x => !isInf(x.tx)),
    infTx = [...new Set(futAll.filter(x => isInf(x.tx)).map(x => x.tx))];

  if (futFin.length) h += `<div class="bs-line"><b>${L[1]}</b><span class="num">${brl(sum(futFin))}</span></div>`;

  if (infTx.length) {
    const PM = { monthly: 1, weekly: 52 / 12, daily: 365 / 12, yearly: 1 / 12 },
      avg = infTx.some(t => t.rep !== "monthly");
    const pm = r2(
      infTx.reduce(
        (a, t) =>
          a +
          (allIn || noIn || t.type === "entrada" ? 1 : -1) *
            (isResg(t) ? -1 : 1) *
            t.value *
            (t.rep === "daily" && txRule(t) === "biz" ? 250 / 12 : PM[t.rep] || 1),
        0
      )
    );
    h += `<div class="bs-line bs-inf"><span class="bs-inf-l"><b>${avg ? "em média por mês" : "todo mês"}</b><small>sem data para acabar</small></span><span class="num">${brl(pm)}</span></div>`;
  }

  h += `</div>`;

  const group = (key, title, arr, first) => {
    if (!arr.length) return "";
    const open = UI.bsMore[key],
      show = open ? arr.slice(0, 600) : arr.slice(0, first),
      rest = arr.length - show.length;
    return `<h2 class="section-title bs-sec">${title}</h2><div class="lrows">${show.map(bsItem).join("")}${rest > 0 ? `<button class="bs-more" data-bsmore="${key}">ver ${open ? "mais" : `as outras ${rest}`}</button>` : ""}</div>`;
  };

  return h + group("fut", "próximas", fut, 2) + group("past", L[2], past, 10);
}

function bsWeek() {
  return Math.floor((Date.UTC(NOW.getFullYear(), NOW.getMonth(), NOW.getDate()) / 864e5 + 3) / 7);
}

function bsInsights() {
  const bm = v => `<span class="bs-v">${brl(v)}</span>`;
  const m = (kind, icon, html, go) => ({ kind, icon, html, go });
  const sum = arr => r2(arr.reduce((a, x) => a + x.value, 0));
  const OUT = ["saida", "diario", "cartao"];

  const st = monthStats(CUR),
    pv = monthStats(CUR - 1),
    mName = MONTHS[miM(CUR)],
    pName = MONTHS[miM(CUR - 1)];

  const tomorrow = ymd(addDays(NOW, 1)),
    monthEnd = miLast(CUR);

  let urgent = null;

  for (let d = NOW, end = parse(miLast(CUR + 11)); d <= end; d = addDays(d, 1)) {
    const s = ymd(d);
    if (saldoOf(s) < -0.004) {
      urgent = m(
        "warn",
        BI.warn,
        s === TODAY
          ? "hoje o saldo está <b>negativo</b>."
          : `${miOf(d) === CUR ? `no dia ${d.getDate()}` : `em ${ddmm(s)}`}, o saldo fica <b>negativo</b>.`,
        { day: s }
      );
      break;
    }
  }

  const monthOcc = occs(miFirst(CUR), monthEnd),
    todayOcc = occs(TODAY, TODAY);

  const nextIn = occs(tomorrow, miLast(CUR + 2))
    .filter(x => x.tx.type === "entrada")
    .sort((a, b) => a.date.localeCompare(b.date))[0];

  const pool = [
    [
      1,
      "hoje",
      () => {
        const g = todayOcc
          .filter(x => OUT.includes(x.tx.type) && x.tx.type !== "diario")
          .sort((a, b) => b.value - a.value)[0];
        return g
          ? m("info", BI.receipt, `hoje sai <b class="bs-nm">${esc(g.tx.desc)}</b>, de <b>${bm(g.value)}</b>.`, {
              item: g
            })
          : null;
      }
    ],
    [
      1,
      "hoje",
      () => {
        const g = todayOcc.filter(x => x.tx.type === "entrada").sort((a, b) => b.value - a.value)[0];
        return g
          ? m("good", BI.inc, `hoje entra <b class="bs-nm">${esc(g.tx.desc)}</b>, de <b>${bm(g.value)}</b>.`, {
              item: g
            })
          : null;
      }
    ],
    [
      1,
      "diario",
      () => {
        const prev = prevTotal(),
          d = sum(occs(miFirst(CUR), TODAY).filter(x => x.tx.type === "diario"));
        return prev > 0 && d > prev
          ? m("warn", BI.wallet, `o diário de ${mName} passou da previsão em <b>${bm(r2(d - prev))}</b>.`, {
              month: "diario"
            })
          : null;
      }
    ],
    [
      1,
      "gastos",
      () => {
        if (!(st.custoBase > 0 && st.custo > st.custoBase)) return null;
        const p = Math.round((st.custo / st.custoBase) * 100);
        return m("warn", BI.receipt, `seu custo de vida está em <b>${p}%</b> das entradas de ${mName}.`, {
          calc: "custo"
        });
      }
    ],
    [
      2,
      "diario",
      () => {
        const prev = prevTotal(),
          d = sum(occs(miFirst(CUR), TODAY).filter(x => x.tx.type === "diario"));
        return prev > 0 && d > 0 && d <= prev
          ? m(
              "info",
              BI.wallet,
              `o diário de ${mName} está em <b>${bm(d)}</b>, de uma previsão de <b>${bm(prev)}</b>.`,
              { month: "diario" }
            )
          : null;
      }
    ],
    [
      2,
      "entrada",
      () => {
        if (!nextIn) return null;
        const n = Math.round((parse(nextIn.date) - parse(TODAY)) / 864e5);
        return m(
          "good",
          BI.inc,
          `a próxima entrada é <b class="bs-nm">${esc(nextIn.tx.desc)}</b>, de <b>${bm(nextIn.value)}</b>, ${n === 1 ? "amanhã" : `daqui a <b>${n} dias</b>`}.`,
          { item: nextIn }
        );
      }
    ],
    [
      2,
      "mes",
      () => {
        if (tomorrow > monthEnd) return null;
        const v = sum(occs(tomorrow, monthEnd).filter(x => OUT.includes(x.tx.type)));
        return v > 0 ? m("info", BI.up, `ainda saem <b>${bm(v)}</b> até o fim de ${mName}.`, { month: "all" }) : null;
      }
    ],
    [
      2,
      "mes",
      () => {
        if (tomorrow > monthEnd) return null;
        const v = sum(occs(tomorrow, monthEnd).filter(x => x.tx.type === "entrada"));
        return v > 0
          ? m("good", BI.inc, `ainda entram <b>${bm(v)}</b> até o fim de ${mName}.`, { month: "entrada" })
          : null;
      }
    ],
    [
      2,
      "mes",
      () => {
        const v = saldoOf(monthEnd);
        return v < -0.004 && urgent
          ? null
          : m(v < -0.004 ? "warn" : "good", BI.wallet, `${mName} termina com saldo de <b>${bm(v)}</b>.`, {
              day: monthEnd
            });
      }
    ],
    [
      2,
      "economia",
      () => {
        if (!(st.econBase > 0)) return null;
        const p = st.econPct;
        if (st.econVal <= 0)
          return m("info", BI.guardar, `você ainda não guardou nada em ${mName}.`, { calc: "economizado" });
        const s = p < 20 ? "abaixo do ideal" : p <= 30 ? "dentro do ideal" : "acima do ideal";
        return m(
          p < 20 ? "info" : "good",
          BI.guardar,
          `em ${mName}, você guardou <b>${pctFmt(p)}</b> das entradas, ${s}.`,
          { calc: "economizado" }
        );
      }
    ],
    [
      2,
      "gastos",
      () => {
        const g = monthOcc
          .filter(x => x.tx.type === "saida" || x.tx.type === "cartao")
          .sort((a, b) => b.value - a.value)[0];
        return g
          ? m(
              "info",
              BI.receipt,
              `o maior gasto de ${mName} é <b class="bs-nm">${esc(g.tx.desc)}</b>, de <b>${bm(g.value)}</b>.`,
              { item: g }
            )
          : null;
      }
    ],
    [
      2,
      "diario",
      () => {
        if (NOW.getDate() < 7) return null;
        const a = st.diarioMedio,
          b = pv.diarioMedio;
        if (!(a > 0 && b > 0)) return null;
        const p = Math.round(((a - b) / b) * 100);
        return p === 0
          ? null
          : p < 0
            ? m("good", BI.down, `seu diário médio está <b>${-p}% menor</b> que em ${pName}.`, { calc: "diarioMedio" })
            : m("info", BI.up, `seu diário médio está <b>${p}% maior</b> que em ${pName}.`, { calc: "diarioMedio" });
      }
    ],
    [
      2,
      "gastos",
      () => {
        const lim = miLast(CUR + 1);
        let best = null;
        for (const tx of S.txs) {
          const fin =
            tx.rep === "installment" || ((tx.rep || "none") !== "none" && (tx.until === "count" || tx.endBefore));
          if (!fin) continue;
          let last = null,
            val = 0,
            after = false;
          expand(tx, tomorrow, miLast(MAX_MI), (d, v) => {
            if (d > lim) after = true;
            else {
              last = d;
              if (v != null) val = v;
            }
          });
          if (!last || after) continue;
          if (!best || last < best.last) best = { tx, last };
        }
        if (!best) return null;
        const ld = parse(best.last),
          when = `${MON3[ld.getMonth()]}/${String(ld.getFullYear()).slice(2)}`,
          inc = best.tx.type === "entrada";
        return m(
          inc ? "info" : "good",
          I.cal,
          best.tx.rep === "installment"
            ? `a última parcela de <b class="bs-nm">${esc(best.tx.desc)}</b> é em ${when}.`
            : `${inc ? "o último recebimento" : "o último pagamento"} de <b class="bs-nm">${esc(best.tx.desc)}</b> é em ${when}.`,
          { item: { tx: best.tx, date: best.last } }
        );
      }
    ],
    [
      3,
      "gastos",
      () => {
        const v = sum(monthOcc.filter(x => x.tx.type === "cartao"));
        return v > 0 ? m("info", I.card, `em ${mName}, <b>${bm(v)}</b> foram no cartão.`, { month: "cartao" }) : null;
      }
    ],
    [
      3,
      "economia",
      () => {
        const v = sum(occs(miFirst(MIN_MI), TODAY).filter(x => x.tx.type === "economia"));
        return v > 0.004
          ? m("good", BI.guardar, `sua reserva está em <b>${bm(v)}</b>, somando o que já foi guardado e resgatado.`, {
              month: "economia"
            })
          : null;
      }
    ],
    [
      3,
      "saldo",
      () =>
        urgent
          ? null
          : m("good", BI.wallet, "nenhum dia com saldo <b>negativo</b> nos próximos 12 meses.", { tab: "horizonte" })
    ]
  ];

  const got = S.txs.length ? pool.map(([t, c, f]) => [t, c, f()]).filter(x => x[2]) : [];

  const out = urgent ? [urgent] : [],
    used = new Set(urgent ? ["saldo"] : []);

  const take = x => {
    if (out.length < 3 && !used.has(x[1])) {
      out.push(x[2]);
      used.add(x[1]);
    }
  };

  got.filter(x => x[0] === 1).forEach(take);

  for (const t of [2, 3]) {
    const L = got.filter(x => x[0] === t);
    if (!L.length) continue;
    const s0 = (bsWeek() * 3) % L.length;
    for (let i = 0; i < L.length; i++) take(L[(s0 + i) % L.length]);
  }

  if (!out.length) out.push(m("info", BI.wallet, "lance suas movimentações para ver as dicas aqui."));
  return out;
}

function bsMsgsHTML() {
  const L = (UI.bsIns = bsInsights());

  return (
    `<h2 class="section-title bs-sec">o que vale saber</h2>` +
    L.map((x, i) =>
      x.go
        ? `<button class="bs-msg go" data-bsgo="${i}"><span class="bs-mi ${x.kind}" aria-hidden="true">${x.icon}</span><span class="bs-mt">${x.html}</span>${I.chev}</button>`
        : `<div class="bs-msg"><span class="bs-mi ${x.kind}" aria-hidden="true">${x.icon}</span><span class="bs-mt">${x.html}</span></div>`
    ).join("")
  );
}

function bsPillsHTML() {
  const t = UI.bsT;

  return `<button class="pill-dd bs-pill" data-bsper aria-haspopup="menu" aria-label="período: ${bsPerLabel()}">${I.cal.replace("<svg", '<svg width="16" height="16"')}<span>${bsPerLabel()}</span>${PILL_CHEV}</button>
    <button class="pill-dd bs-pill" data-bstype aria-haspopup="menu" aria-label="tipo: ${t ? TYPES[t].col : "todas"}">${t ? ti(t) : ti("all")}<span>${t ? TYPES[t].col : "todas"}</span>${PILL_CHEV}</button>`;
}

const PILL_CHEV =
  '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M6 9l6 6 6-6"/></svg>';

function buscaHTML() {
  return `<div class="page bs-page"><div class="page-inner bs" style="max-width:720px">
    <h1 class="bs-title">buscar</h1>
    <label class="bs-bar">${I.buscar}<input id="bs-q" type="search" enterkeyhint="search" autocomplete="off" placeholder="buscar ou lançar" aria-label="buscar movimentação" value="${esc(UI.bsQ)}"><button class="bs-x" data-bsclear type="button" aria-label="limpar busca" ${UI.bsQ ? "" : "hidden"}>${I.x}</button></label>
    <div class="bs-pills" id="bs-pills">${UI.bsQ.trim() ? bsPillsHTML() : ""}</div>
    <div id="bs-res">${bsBodyHTML()}</div></div></div>`;
}

function bsBodyHTML() {
  const qk = bsQuick(),
    r = bsSearch();

  if (qk) return bsQuickHTML(qk) + (r && r.length ? bsResultsHTML(r) : "");
  return r ? bsResultsHTML(r) : bsMsgsHTML();
}

function updateBusca(ms = 200, step = 0) {
  const p = $("#bs-pills"),
    r = $("#bs-res"),
    x = $(".bs-x");

  if (!r) return;
  MV.run(
    $("#view .bs"),
    {
      k: "#bs-pills > *, #bs-res .lrow, #bs-res .bs-line, #bs-res .bs-sec, #bs-res .bs-more, #bs-res .bs-msg, #bs-res .bs-none",
      id: el => (el.dataset.item ? el.dataset.item + el.dataset.date : el.className.split(" ")[0] + (el.dataset.bsmore || (el.matches(".bs-line,.bs-sec,.bs-msg") ? (el.querySelector("b") || el).textContent : ""))),
      t: "#bs-pills span:not(.ti):not(.ti *)",
      ms,
      step,
      max: 120
    },
    () => {
      p.innerHTML = UI.bsQ.trim() ? bsPillsHTML() : "";
      r.innerHTML = bsBodyHTML();
    }
  );
  bsX(x);
}

function bsX(x = $(".bs-x")) {
  if (!x || x.hidden === !UI.bsQ) return;
  const s = x.hidden ? null : MV.snap(x);
  x.hidden = !UI.bsQ;
  if (s) MV.ghost(x.parentElement, s, [{ opacity: 1, scale: 1 }, { opacity: 0, scale: 0.6 }], 150);
  else MV.pop(null, null, x, 200);
}

let bsT0 = null;

$("#view").addEventListener("input", e => {
  if (e.target.id !== "bs-q") return;
  UI.bsQ = e.target.value;
  UI.bsMore = {};
  bsX();
  clearTimeout(bsT0);
  bsT0 = setTimeout(updateBusca, 120);
});

$("#view").addEventListener("keydown", e => {
  if (e.target.id === "bs-q" && e.key === "Enter") e.target.blur();
});

$("#view").addEventListener("click", e => {
  if (UI.tab !== "buscar") return;
  const t = e.target;
  const go = t.closest("[data-bsgo]");

  if (go && UI.bsIns) {
    $("#bs-q")?.blur();
    return bsGoTo(UI.bsIns[+go.dataset.bsgo].go);
  }

  const qt = t.closest("[data-bsqtype]");

  if (qt) {
    openTypeStack(qt, TYPE_ORDER, k => {
      UI.bsQT = k;
      updateBusca();
    });
    return;
  }

  if (t.closest("[data-bsqadd]")) return bsQuickAdd(t.closest("[data-bsqadd]"));

  if (t.closest("[data-bsclear]")) {
    UI.bsQT = null;
    UI.bsQ = "";
    UI.bsMore = {};
    const i = $("#bs-q"),
      s = { ...MV.snap(i), el: document.createElement("span"), html: esc(i.value), css: { lineHeight: i.offsetHeight + "px" } };
    i.value = "";
    MV.swap(i.parentElement, s, i, 150);
    updateBusca(250);
    i.focus();
    return;
  }

  const mo = t.closest("[data-bsmore]");

  if (mo) {
    UI.bsMore[mo.dataset.bsmore] = true;
    updateBusca(300, 40);
    return;
  }

  const per = t.closest("[data-bsper]");

  if (per) {
    const opt = ([k, l]) =>
      `<button class="pop-item ${UI.bsP.k === k ? "on" : ""}" data-pk="${k}" role="menuitemradio" aria-checked="${UI.bsP.k === k}">${l}</button>`;
    openPopover(per, `<div role="menu" aria-label="período">${BS_PER.map(opt).join("")}</div>`, {
      width: 250,
      onMount: el =>
        el.addEventListener("click", ev => {
          const b = ev.target.closest("[data-pk]");
          if (!b) return;
          closePopover();
          if (b.dataset.pk !== "custom") {
            UI.bsP = { k: b.dataset.pk };
            UI.bsMore = {};
            updateBusca();
            return;
          }
          const f0 = UI.bsP.k === "custom" ? UI.bsP.from : miFirst(CUR);
          datePicker(per, f0, from =>
            setTimeout(
              () =>
                datePicker($("[data-bsper]") || per, from, to => {
                  if (to < from) [from, to] = [to, from];
                  UI.bsP = { k: "custom", from, to };
                  UI.bsMore = {};
                  updateBusca();
                }),
              80
            )
          );
        })
    });
    return;
  }

  const ty = t.closest("[data-bstype]");

  if (ty) {
    const opt = (k, lbl, ic) =>
      `<button class="pop-item ${(UI.bsT || "all") === k ? "on" : ""}" data-tk="${k}" role="menuitemradio" aria-checked="${(UI.bsT || "all") === k}">${ic}${lbl}</button>`;
    openPopover(
      ty,
      `<div role="menu" aria-label="tipo">${opt("all", "todas", ti("all"))}${TYPE_ORDER.map(k => opt(k, TYPES[k].col, ti(k))).join("")}</div>`,
      {
        width: 220,
        onMount: el =>
          el.addEventListener("click", ev => {
            const b = ev.target.closest("[data-tk]");
            if (b) {
              UI.bsT = b.dataset.tk === "all" ? null : b.dataset.tk;
              UI.bsMore = {};
              closePopover();
              updateBusca();
            }
          })
      }
    );
    return;
  }

  const it = t.closest("[data-item]");

  if (it) {
    $("#bs-q")?.blur();
    openPanel(it.dataset.date, null, it.dataset.item);
  }
});

const SI = {
  cardAdd:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 11V7.5A2.5 2.5 0 0 0 18.5 5h-13A2.5 2.5 0 0 0 3 7.5v9A2.5 2.5 0 0 0 5.5 19H13"/><path d="M3 10h18M19 15v6M16 18h6"/></svg>',
  moon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20.5 13.4A8.5 8.5 0 1 1 10.6 3.5a6.6 6.6 0 0 0 9.9 9.9z"/></svg>',
  grid:
    '<svg viewBox="0 0 24 24" fill="currentColor">' +
    [3.5, 9.2, 14.8, 20.5]
      .flatMap(x => [6, 12, 18].map(y => `<rect x="${x - 1.8}" y="${y - 1.8}" width="3.6" height="3.6" rx=".7"/>`))
      .join("") +
    "</svg>",
  reset:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4.5 9.5A8 8 0 1 1 4 13"/><path d="M4 4.5v5h5"/></svg>',
  check:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
  mail: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="3"/><path d="M3.5 7.5l8.5 6 8.5-6"/></svg>'
};

const SCREENS = [];
let scrOv = null;

function screenRoot() {
  let r = $("#screen-root");

  if (!r) {
    r = document.createElement("div");
    r.id = "screen-root";
    document.body.appendChild(r);
  }

  return r;
}

function syncScreens() {
  SCREENS.forEach((s, i) => s.el.classList.toggle("under", i < SCREENS.length - 1));

  if (SCREENS.length && !scrOv) {
    scrOv = document.createElement("div");
    scrOv.className = "scr-ov";
    scrOv.onclick = () => SCREENS.length && SCREENS[SCREENS.length - 1].close();
    screenRoot().prepend(scrOv);
  }

  if (!SCREENS.length && scrOv) {
    scrOv.remove();
    scrOv = null;
  }

  if (scrOv) scrOv.classList.toggle("over", SCREENS[SCREENS.length - 1].el.classList.contains("over"));
}

function openScreen({ title, right = "", body = "", onMount, refresh }) {
  closePopover();
  const el = document.createElement("section");
  const over = !!QK || modals.some(m => !SCREENS.includes(m) || m.el.classList.contains("over"));
  el.className = "scr" + (over ? " over" : "");
  el.setAttribute("role", "dialog");
  el.setAttribute("aria-label", title);
  el.innerHTML = `<header class="scr-head"><button class="icon-btn flat" data-sback aria-label="voltar">${I.back}</button><h2 class="scr-title ellip">${esc(title)}</h2><div class="ph-right" data-sright>${right}</div></header><div class="scr-body">${body}</div>`;
  screenRoot().appendChild(el);

  const api = {
    el,
    refresh,
    close() {
      if (api.tint) {
        api.tint.remove();
        api.tint = null;
      }
      const i = modals.indexOf(api);
      if (i >= 0) modals.splice(i, 1);
      const j = SCREENS.indexOf(api);
      if (j >= 0) SCREENS.splice(j, 1);
      closePopover();
      syncScreens();
      if (QK) QK.tone();
      if (el.style.transform) {
        el.remove();
        return;
      }
      el.classList.add("out");
      setTimeout(() => el.remove(), 340);
    },
    setBody(html) {
      $(".scr-body", el).innerHTML = html;
    },
    setRight(html) {
      $("[data-sright]", el).innerHTML = html;
    }
  };

  $("[data-sback]", el).onclick = () => api.close();
  modals.push(api);
  SCREENS.push(api);
  syncScreens();
  if (QK && isMobile()) qkTint(getComputedStyle(el).backgroundColor);
  onMount && onMount(el, api);
  return api;
}

function refreshScreens() {
  SCREENS.forEach(s => {
    if (s.refresh) s.refresh();
  });
}

function srow({ attr = "", ico = "", main, sub = "", val = "", chev = true, cls = "" }) {
  return `<button class="srow ${sub ? "stack" : ""} ${cls}" ${attr}>${ico ? `<span class="sico">${ico}</span>` : ""}<span class="grow"><span class="srow-main ellip">${main}</span>${sub ? `<span class="srow-sub">${sub}</span>` : ""}</span>${val ? `<span class="srow-val num">${val}</span>` : ""}${chev ? I.chev : ""}</button>`;
}

function fieldErr(target, msg) {
  if (!target) return;

  const box =
    target.classList &&
    (target.classList.contains("ferr-slot") || target.classList.contains("lfield") || target.classList.contains("frow"))
      ? target
      : target.closest(".lfield,.frow,.ferr-slot") || target;

  let er = box.classList.contains("ferr-slot") ? box : box.nextElementSibling;

  if (!er || !er.classList.contains("ferr")) {
    er = document.createElement("div");
    er.className = "ferr";
    er.setAttribute("role", "alert");
    box.classList.contains("ferr-slot") ? box.appendChild(er) : box.after(er);
  }

  if (box.classList.contains("ferr-slot")) {
    er = $(".ferr", box) || er;
  }

  er.textContent = msg;
  requestAnimationFrame(() => er.classList.add("on"));

  if (!box.classList.contains("ferr-slot")) {
    box.classList.add("has-err");
    box.classList.remove("shk");
    void box.offsetWidth;
    box.classList.add("shk");
  }

  try {
    navigator.vibrate && navigator.vibrate(18);
  } catch {}

  const inp = box.querySelector && box.querySelector("input");

  const clear = () => {
    er.classList.remove("on");
    box.classList.remove("has-err");
    inp && inp.removeEventListener("input", clear);
  };

  if (inp) inp.addEventListener("input", clear);
  else setTimeout(clear, 3000);
}

function odoPut(el, str) {
  if (!el) return;
  str = String(str).replace(/ /g, "\u00a0");
  if (el.dataset.odo === str) return;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

  const same =
    el.classList.contains("odo") &&
    el.childElementCount === str.length &&
    [...str].every((ch, k) => /\d/.test(ch) === el.children[k].classList.contains("od"));

  el.dataset.odo = str;
  el.setAttribute("aria-label", str);

  if (!same || reduce) {
    el.classList.add("odo");
    el.innerHTML = [...str]
      .map(ch =>
        /\d/.test(ch)
          ? `<span class="od" aria-hidden="true"><b>${ch}</b><span style="transform:translateY(calc(${ch} * -1.2em))">${"0123456789"
              .split("")
              .map(n => `<i>${n}</i>`)
              .join("")}</span></span>`
          : `<span class="os" aria-hidden="true">${ch}</span>`
      )
      .join("");
    return;
  }

  [...str].forEach((ch, k) => {
    const c = el.children[k];
    if (c.firstElementChild) {
      c.firstElementChild.textContent = ch;
      c.lastElementChild.style.transform = `translateY(calc(${ch} * -1.2em))`;
    } else c.textContent = ch;
  });
}

async function busyBtn(btn, work, done = "salvo") {
  if (!btn || btn.classList.contains("busy")) return;

  const w = btn.offsetWidth,
    html = btn.innerHTML;

  const change = (cls, next) => {
    const s = MV.snap(btn.querySelector("span, i") || btn),
      t = document.createElement("span");
    btn.classList.remove("busy", "ok");
    if (cls) btn.classList.add(cls);
    btn.innerHTML = next;
    const css = { inset: 0, width: "auto", height: "auto", display: "grid", placeItems: "center", whiteSpace: "nowrap" };
    MV.ghost(btn, s.el === btn ? { ...s, el: t, fill: true, css } : s, [{ opacity: 1, scale: 1, filter: "blur(0)" }, { opacity: 0, scale: 0.5, filter: "blur(2px)" }], 140);
    [...btn.children].filter(x => !x.classList.contains("mv-g")).forEach(x => MV.an(x, [{ opacity: 0, scale: 0.5, filter: "blur(2px)" }, { opacity: 1, scale: 1, filter: "blur(0)" }], 200, MV.IO, { delay: 40 }));
  };

  Object.assign(btn.style, { width: w + "px", position: "relative" });
  change("busy", '<i class="bspin"></i>');
  btn.disabled = true;

  try {
    await Promise.all([Promise.resolve(work()), new Promise(r => setTimeout(r, 450))]);
  } catch (e) {
    console.warn(e);
    change("", html);
    btn.disabled = false;
    btn.style.width = "";
    return false;
  }

  change("ok", `${SI.check}<span>${done}</span>`);
  MV.trace(btn, 350);
  await new Promise(r => setTimeout(r, 650));
  return true;
}

function lfield(id, label, value = "", extra = "") {
  return `<div class="lfield"><label for="${id}">${label}</label><input id="${id}" autocomplete="off" value="${esc(value)}" ${extra}></div>`;
}

function lpw(id, label) {
  return `<div class="lfield"><label for="${id}">${label}</label><div class="lf-pw"><input id="${id}" type="password" autocomplete="new-password"><button class="eye" type="button" data-eye="${id}" aria-label="mostrar senha">${I.eye}</button></div></div>`;
}

function bindEyes(el) {
  el.addEventListener("click", e => {
    const eye = e.target.closest("[data-eye]");
    if (!eye) return;
    const i = $("#" + eye.dataset.eye, el);
    const show = i.type === "password";
    i.type = show ? "text" : "password";
    MV.an(i, [{ color: "transparent" }, { color: getComputedStyle(i).color }], 150);
    MV.icon(eye, show ? I.eyeOff : I.eye);
    eye.setAttribute("aria-label", show ? "esconder senha" : "mostrar senha");
  });
}

function bindMoney(el, id) {
  el.addEventListener("input", e => {
    if (e.target.id === id) {
      const v = parseMoney(e.target.value);
      e.target.value = v ? fmt(v) : "";
    }
  });
}

const MENU = [
  ["perfil", "editar perfil", "user"],
  ["prev", "previsão de diário", null],
  ["cartoes", "cartões de crédito", "card"],
  ["aparencia", "aparência", "moon"],
  ["ajuda", "como funciona", "help"],
  ["sair", "sair", "out"]
];

const SIGN_IN =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4"/><path d="M10 17l5-5-5-5"/><path d="M15 12H3"/></svg>';

function avatarHTML(cls = "") {
  const p = prof(),
    ini = (p.nome || "você").trim().charAt(0).toUpperCase();

  return `<span class="av ${cls}" aria-hidden="true">${p.photo ? `<img src="${p.photo}" alt="">` : ini}</span>`;
}

const themeLabel = () => ({ light: "claro", dark: "escuro", system: "sistema" })[curTheme()] || "escuro";

function menuHTML() {
  const p = prof();

  const row = (k, lbl, ic, val = "") =>
    srow({
      attr: `data-menu="${k}"`,
      ico: ic,
      main: lbl,
      val,
      chev: k !== "sair",
      cls: k === "sair" ? "is-danger" : ""
    });

  let h = `<div class="page menu-page"><div class="page-inner mp" style="max-width:720px">
    <button class="mp-head" data-menu="perfil" aria-label="editar perfil">${avatarHTML()}<span class="mp-who"><span class="mp-name">${esc([p.nome, p.sobrenome].filter(Boolean).join(" ")) || "você"}</span><span class="mp-mail ellip">${esc(p.email)}</span></span><span class="mp-pen" aria-hidden="true">${DI.descricao}</span></button>`;

  if (NET.relogin && !NET.offline)
    h += `<div class="slist2">${srow({ attr: 'data-menu="relogin"', ico: SIGN_IN, main: "entrar de novo", chev: false, cls: "is-acc" })}</div>`;

  const ic = (k, c) => `<span class="mi-ic" style="color:${c}">${DI[k]}</span>`;
  h += `<div class="slist2">${row("prev", "previsão de diário", ic("diario", "var(--c-diario)"))}${row("cartoes", "cartões de crédito", ic("cartao", "var(--c-cartao)"))}</div>`;
  h += `<div class="slist2 mp-g">${row("aparencia", "aparência", ic("aparencia", "var(--muted)"), themeLabel())}${row("ajuda", "como funciona", ic("ajuda", "var(--c-economia)"))}${row("instalar", "instalar o app", ic("instalar", "var(--c-entrada)"))}${S.mode === "supabase" ? row("ia", "conectar com ia", ic("ia", "var(--c-diario)")) : ""}${row("contato", "fale conosco", ic("contato", "var(--c-cartao)"))}</div>`;
  h += `<div class="slist2 mp-out">${row("sair", "sair", ic("sair", "var(--c-saida)"))}</div>`;
  return h + `</div></div>`;
}

$("#view").addEventListener("click", e => {
  const b = e.target.closest("[data-menu]");
  if (!b) return;

  ({
    relogin: () => window.fluxRelogin && window.fluxRelogin(),
    perfil: openProfile,
    prev: openPrevScreen,
    cartoes: openCards,
    aparencia: openAppearance,
    ajuda: () => openTutorial(false),
    instalar: openInstall,
    ia: openIA,
    contato: () => contatoJanela("", "", true),
    sair: signOut
  })[b.dataset.menu]();
});

const IA_URL = SUPABASE_URL + "/functions/v1/flux";

const IA_LINK = {
  claude: "https://claude.ai/customize/connectors",
  chatgpt: "https://chatgpt.com/plugins"
};

async function iaApi(path, method = "GET", body) {
  const {
    data: { session }
  } = await SB.auth.getSession();
  if (!session) throw new Error("sem sessão");
  const r = await fetch(SUPABASE_URL + "/auth/v1" + path, {
    method,
    headers: { apikey: SUPABASE_ANON_KEY, Authorization: "Bearer " + session.access_token, "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : undefined
  });
  const d = r.status === 204 ? {} : await r.json().catch(() => ({}));
  if (!r.ok) throw d;
  return d;
}

const iaNome = c => (c && (c.client_name || c.name)) || "sua ia";

async function iaPedido() {
  let id = null;
  try {
    id = sessionStorage.getItem(IA_KEY);
    sessionStorage.removeItem(IA_KEY);
  } catch {}
  if (!id || !SB) return;
  hideSplash();
  const vencido = () =>
    cfmTela({ titulo: "esse pedido venceu", texto: "volte para a ia e tente conectar de novo.", marca: "bad", botoes: [["ok"]] });
  let d;
  try {
    d = await iaApi("/oauth/authorizations/" + encodeURIComponent(id));
  } catch {
    return vencido();
  }
  if (d.redirect_url && !d.authorization_id) return location.assign(d.redirect_url);
  const responde = action => async () => {
    try {
      const r = await iaApi("/oauth/authorizations/" + encodeURIComponent(id) + "/consent", "POST", { action });
      if (r.redirect_url) location.assign(r.redirect_url);
    } catch {
      toast("não deu para concluir agora. tente de novo em instantes", true);
      return false;
    }
    return action !== "approve";
  };
  const nome = esc(iaNome(d.client));
  cfmTela({
    titulo: `conectar ${nome}`,
    texto: `${nome} vai poder ver seus saldos e lançamentos e lançar por você.`,
    marca: "ia",
    botoes: [
      ["permitir", responde("approve")],
      ["agora não", responde("deny")]
    ]
  });
}

function iaSteps(k) {
  const nome = k === "claude" ? "claude" : "chatgpt";
  const ph = h => `<div class="iv-ph">${h}</div>`;
  const tq = k === "claude" ? "toque" : "clique";
  const entrar = [
    "entre com a sua conta",
    `${tq} em conectar. o FLUX abre: entre com seu e-mail e senha, veja o que a ia vai poder fazer e ${tq} em permitir.`,
    ph(`<span class="iv-dl-app big"><img src="icons/icon-rounded-192.png" alt="">FLUX</span><div class="iv-ok"><span class="on">permitir</span></div>`)
  ];
  const copiar = [
    "copie o endereço do seu FLUX",
    `é por ele que o ${nome} encontra o FLUX. sem o seu e-mail e a sua senha, ninguém entra na sua conta.`,
    `<div class="ia-cp"><span class="ia-url num">${esc(IA_URL.replace("https://", ""))}</span><button class="sbtn solid" data-ia-copy>copiar</button></div>`
  ];
  const abrir = `<button class="sbtn ia-open" data-ia-open="${k}">abrir o ${nome}</button>`;
  return k === "claude"
    ? [
        copiar,
        [
          "adicione o FLUX",
          "o botão abaixo abre os conectores do claude. toque no mais, escolha adicionar conector personalizado, coloque o nome FLUX, cole o endereço e toque em adicionar.",
          ph(`<div class="iv-dlg sm"><b>novo conector</b><span class="iv-f">FLUX</span><span class="iv-f">…/functions/v1/flux</span><div class="iv-dl-f"><span>cancelar</span><span class="on">adicionar</span></div></div>`),
          abrir
        ],
        entrar,
        [
          "pronto",
          "agora é só pedir. por exemplo: lança 35 reais de padaria no diário, ou quanto vou ter no dia 20?",
          ph(`<div class="iv-chat"><span class="me">lança 35 de padaria</span><span>pronto! padaria, R$ 35,00</span></div>`)
        ]
      ]
    : [
        copiar,
        [
          "abra os plugins do chatgpt",
          "faça pelo computador, no site do chatgpt. o botão abaixo abre os plugins: clique em adicionar e escolha adicionar servidor mcp personalizado. segundo a openai, essa opção é dos planos business, enterprise e edu; no plus, veja se ela aparece para você.",
          ph(ivMenu([["adicionar servidor mcp personalizado", IV.plus]], 0)),
          abrir
        ],
        [
          "preencha os dados do FLUX",
          "coloque o nome FLUX, a descrição gerenciamento e consulta de finanças pessoais, cole o endereço e deixe a autenticação em oauth. aceite o aviso de segurança e clique em criar.",
          ph(`<div class="iv-dlg sm"><b>novo plugin</b><span class="iv-f">FLUX</span><span class="iv-f">gerenciamento e consulta de finanças pessoais.</span><span class="iv-f">…/functions/v1/flux</span><span class="iv-f">oauth</span><div class="iv-dl-f"><span>cancelar</span><span class="on">criar</span></div></div>`)
        ],
        entrar,
        [
          "pronto",
          "numa conversa, escreva @FLUX e peça o que quiser. por exemplo: @FLUX quanto gastei no cartão este mês? ou @FLUX quanto vou ter no dia 20?",
          ph(`<div class="iv-chat"><span class="me">@FLUX quanto gastei no cartão?</span><span>R$ 1.240,00 em dezembro</span></div>`)
        ]
      ];
}

function openIA() {
  const grants = async el => {
    const box = $("[data-grants]", el);
    if (!box) return;
    let list = [];
    try {
      list = await iaApi("/user/oauth/grants");
    } catch {}
    list = Array.isArray(list) ? list : [];
    box.innerHTML = list.length
      ? `<div class="ia-lbl">conectadas</div><div class="slist2">${list
          .map(g =>
            srow({
              attr: `data-grant="${esc((g.client && g.client.id) || g.client_id || "")}"`,
              ico: DI.ia,
              main: `desconectar ${esc(iaNome(g.client))}`,
              chev: false,
              cls: "is-danger"
            })
          )
          .join("")}</div>`
      : "";
    $$("[data-grant]", box).forEach(b =>
      bindHold(b, async () => {
        try {
          await iaApi("/user/oauth/grants?client_id=" + encodeURIComponent(b.dataset.grant), "DELETE");
          b.remove();
          if (!$("[data-grant]", box)) box.innerHTML = "";
        } catch {
          toast("não deu para desconectar agora. tente de novo em instantes", true);
        }
      })
    );
  };

  stepScreen({
    title: "conectar com ia",
    keys: [
      ["claude", "claude"],
      ["chatgpt", "chatgpt"]
    ],
    k: "claude",
    steps: iaSteps,
    after: `<div class="ia-con" data-grants></div>`,
    onMount: el => grants(el),
    onClick: async e => {
      const c = e.target.closest("[data-ia-copy]");
      if (c) {
        let ok = true;
        try {
          await navigator.clipboard.writeText(IA_URL);
        } catch {
          ok = false;
        }
        c.textContent = ok ? "copiado" : "não deu";
        c.classList.toggle("done", ok);
        clearTimeout(c._t);
        c._t = setTimeout(() => {
          c.textContent = "copiar";
          c.classList.remove("done");
        }, 1800);
        if (!ok) toast("não deu para copiar. segure o endereço para copiar", true);
        return;
      }
      const o = e.target.closest("[data-ia-open]");
      if (o) window.open(IA_LINK[o.dataset.iaOpen], "_blank", "noopener");
    }
  });
}

const isInstalled = () =>
  !!((window.matchMedia && matchMedia("(display-mode: standalone)").matches) || navigator.standalone);

let INSTALL_EV = null;

addEventListener("beforeinstallprompt", e => {
  e.preventDefault();
  INSTALL_EV = e;
});

addEventListener("appinstalled", () => {
  INSTALL_EV = null;
  if (UI.tab === "menu") render();
});

const IV = {
  share:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12M8 7l4-4 4 4"/><path d="M7 10H6a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-7a2 2 0 0 0-2-2h-1"/></svg>',
  plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3.5" y="3.5" width="17" height="17" rx="4.5"/><path d="M12 8v8M8 12h8"/></svg>',
  dotsV:
    '<svg viewBox="0 0 24 24" fill="currentColor"><circle cx="12" cy="5" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="12" cy="19" r="2"/></svg>',
  dotsH:
    '<svg viewBox="0 0 24 24" fill="currentColor"><circle cx="5" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="19" cy="12" r="2"/></svg>',
  globe:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.6 2.6 3.8 5.6 3.8 9s-1.2 6.4-3.8 9c-2.6-2.6-3.8-5.6-3.8-9S9.4 5.6 12 3z"/></svg>',
  inst: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="13" rx="2.5"/><path d="M8 21h8M12 7.5v6M9.5 11l2.5 2.5 2.5-2.5"/></svg>',
  back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg>'
};

const ivUrl = bar => `<div class="iv-url"><span class="iv-addr">eduardollevy.com.br/flux</span>${bar || ""}</div>`;

const ivHome = () =>
  `<div class="iv-home">${[0, 1, 2, 3, 4, 5, 6].map(i => (i === 5 ? `<span class="iv-app on"><img src="icons/icon-rounded-192.png" alt=""><em>FLUX</em></span>` : `<span class="iv-app"><i></i><em></em></span>`)).join("")}</div>`;

const ivMenu = (rows, hot) =>
  `<div class="iv-menu">${rows.map((r, i) => `<span class="${i === hot ? "on" : ""}">${r[1] || ""}<b>${r[0]}</b></span>`).join("")}</div>`;

const ivDlg = (title, ok) =>
  `<div class="iv-dlg"><b>${title}</b><span class="iv-dl-app"><img src="icons/icon-rounded-192.png" alt="">FLUX</span><div class="iv-dl-f"><span>cancelar</span><span class="on">${ok}</span></div></div>`;

const INSTALL = {
  iphone: [
    [
      "abra no safari",
      "o iphone só instala pelo safari. se o FLUX estiver aberto em outro navegador, copie o endereço e cole no safari.",
      `<div class="iv-ph">${ivUrl()}<div class="iv-page"></div></div>`
    ],
    [
      "toque em compartilhar",
      "é o quadrado com uma seta para cima, na barra do safari. se ele não aparecer, toque antes nos três pontinhos.",
      `<div class="iv-ph"><div class="iv-page"></div><div class="iv-bar"><span>${IV.back}</span><span class="on">${IV.share}</span><span>${IV.dotsH}</span></div></div>`
    ],
    [
      "adicionar à tela de início",
      "role a lista de opções para baixo até achar essa e toque nela.",
      `<div class="iv-ph">${ivMenu([["adicionar aos favoritos"], ["adicionar à tela de início", IV.plus], ["imprimir"]], 1)}</div>`
    ],
    [
      "toque em adicionar",
      "fica no canto de cima, à direita. o nome FLUX já vem preenchido.",
      `<div class="iv-ph"><div class="iv-top"><span>cancelar</span><span class="on">adicionar</span></div><span class="iv-dl-app big"><img src="icons/icon-rounded-192.png" alt="">FLUX</span></div>`
    ],
    [
      "pronto",
      "o FLUX aparece na tela de início. abra sempre por ele: o app abre em tela cheia, sem a barra do safari.",
      `<div class="iv-ph">${ivHome()}</div>`
    ]
  ],
  android: [
    [
      "abra no chrome",
      "outros navegadores também instalam, mas os nomes das opções podem mudar um pouco.",
      `<div class="iv-ph">${ivUrl()}<div class="iv-page"></div></div>`
    ],
    [
      "toque nos três pontos",
      "ficam no canto de cima, à direita, do lado do endereço.",
      `<div class="iv-ph">${ivUrl(`<span class="iv-ub on">${IV.dotsV}</span>`)}<div class="iv-page"></div></div>`
    ],
    [
      "instalar app",
      "em alguns celulares a opção se chama adicionar à tela inicial. as duas servem.",
      `<div class="iv-ph">${ivMenu([["histórico"], ["instalar app", IV.inst], ["configurações"]], 1)}</div>`
    ],
    [
      "confirme em instalar",
      "o celular pergunta se você quer instalar. toque em instalar.",
      `<div class="iv-ph">${ivDlg("instalar app?", "instalar")}</div>`
    ],
    ["pronto", "o FLUX aparece junto com os seus apps. abra sempre por ele.", `<div class="iv-ph">${ivHome()}</div>`]
  ],
  pc: [
    [
      "abra no chrome ou no edge",
      "esses dois instalam o FLUX como programa no computador.",
      `<div class="iv-pc">${ivUrl()}<div class="iv-page"></div></div>`
    ],
    [
      "clique em instalar",
      "é o ícone de uma tela com uma seta, no fim da barra de endereço. se não aparecer, procure instalar no menu dos três pontos.",
      `<div class="iv-pc">${ivUrl(`<span class="iv-ub on">${IV.inst}</span>`)}<div class="iv-page"></div></div>`
    ],
    [
      "confirme em instalar",
      "o navegador pergunta se você quer instalar. clique em instalar.",
      `<div class="iv-pc">${ivDlg("instalar app?", "instalar")}</div>`
    ],
    [
      "pronto",
      "o FLUX abre na própria janela, como um programa, e ganha um atalho para abrir direto.",
      `<div class="iv-pc win"><div class="iv-wt"><img src="icons/icon-rounded-192.png" alt="">FLUX</div><div class="iv-page"></div></div>`
    ]
  ]
};

function stepScreen({ title, keys, k, steps, foot = () => "", after = "", onClick, onMount }) {
  const html = () =>
    `${steps(k)
      .map(
        ([t, d, ill, act], j) =>
          `<div class="in-card" style="--i:${j}"><div class="in-ill">${ill}</div><div class="in-txt"><span class="in-n num">${j + 1}</span><div><b>${t}</b><p>${d}</p>${act || ""}</div></div></div>`
      )
      .join("")}${foot(k)}`;

  const s = openScreen({
    title,
    onMount: el =>
      el.addEventListener("click", e => {
        const b = e.target.closest("[data-in-k]");
        if (b && b.dataset.inK !== k) {
          const from = keys.findIndex(x => x[0] === k),
            to = keys.findIndex(x => x[0] === b.dataset.inK);
          k = b.dataset.inK;
          $(".ap-lens", el).style.transform = `translateX(${to * 100}%)`;
          $$("[data-in-k]", el).forEach(x => {
            x.classList.toggle("on", x === b);
            x.setAttribute("aria-checked", x === b);
          });
          const box = $(".in-steps", el),
            dir = to > from ? 1 : -1;
          box.style.setProperty("--dir", dir);
          box.classList.remove("in");
          box.classList.add("out");
          setTimeout(() => {
            box.innerHTML = html();
            box.classList.remove("out");
            void box.offsetWidth;
            box.classList.add("in");
          }, 180);
          return;
        }
        onClick && onClick(e, k, el);
      })
  });

  const i = keys.findIndex(x => x[0] === k);

  s.setBody(`<div class="ap-seg" role="radiogroup" aria-label="opções" style="--n:${keys.length}"><i class="ap-lens" style="transform:translateX(${i * 100}%)"></i>${keys
    .map(
      ([key, l]) =>
        `<button role="radio" aria-checked="${k === key}" class="${k === key ? "on" : ""}" data-in-k="${key}"><span>${l}</span></button>`
    )
    .join("")}</div>
    <div class="in-steps in" style="--dir:1">${html()}</div>${after}`);

  onMount && onMount(s.el, s);
  return s;
}

function openInstall() {
  const ua = navigator.userAgent;

  const k =
    /iphone|ipad|ipod/i.test(ua) || (/macintosh/i.test(ua) && navigator.maxTouchPoints > 1)
      ? "iphone"
      : /android/i.test(ua)
        ? "android"
        : "pc";

  stepScreen({
    title: "instalar o app",
    keys: [
      ["iphone", "iphone"],
      ["android", "android"],
      ["pc", "computador"]
    ],
    k,
    steps: key => INSTALL[key],
    foot: key => (INSTALL_EV && key !== "iphone" ? `<button class="btn block primary in-go" data-in-go>instalar agora</button>` : ""),
    onClick: async (e, _k, el) => {
      if (e.target.closest("[data-in-go]") && INSTALL_EV) {
        const ev = INSTALL_EV;
        INSTALL_EV = null;
        ev.prompt();
        await ev.userChoice.catch(() => null);
        $(".in-go", el)?.remove();
      }
    }
  });
}

const CAM =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 8.5h3l1.6-2.5h6.8L17 8.5h3v10H4z"/><circle cx="12" cy="13" r="3.2"/></svg>';

function photoFrom(file) {
  return new Promise((res, rej) => {
    const r = new FileReader();
    r.onload = () => {
      const img = new Image();
      img.onload = () => cropPhoto(img).then(res);
      img.onerror = rej;
      img.src = r.result;
    };
    r.onerror = rej;
    r.readAsDataURL(file);
  });
}

function cropPhoto(img) {
  return new Promise(res => {
    const W = img.naturalWidth,
      H = img.naturalHeight,
      ZMAX = 4;
    const ov = document.createElement("div");
    ov.className = "crop";
    ov.setAttribute("role", "dialog");
    ov.setAttribute("aria-label", "ajustar foto");
    ov.innerHTML = `<div class="crop-h">ajustar foto</div><div class="crop-st"><img alt="" draggable="false"><i class="crop-ring"></i></div>
      <div class="crop-z"><span aria-hidden="true">−</span><input type="range" min="1" max="${ZMAX}" step="0.01" value="1" aria-label="zoom"><span aria-hidden="true">+</span></div>
      <p class="crop-t">arraste para mover, use dois dedos para aproximar</p>
      <div class="crop-f"><button class="crop-no">cancelar</button><button class="crop-ok">usar foto</button></div>`;
    document.body.appendChild(ov);
    const st = $(".crop-st", ov),
      im = $("img", ov),
      rg = $("input", ov);
    im.src = img.src;
    let D = 0,
      s0 = 1,
      z = 1,
      x = 0,
      y = 0;
    const clamp = () => {
      const s = s0 * z,
        mx = Math.max(0, (W * s - D) / 2),
        my = Math.max(0, (H * s - D) / 2);
      x = Math.max(-mx, Math.min(mx, x));
      y = Math.max(-my, Math.min(my, y));
    };
    const paint = anim => {
      clamp();
      im.style.transition = anim ? "transform .35s var(--spring)" : "none";
      im.style.width = W * s0 + "px";
      im.style.height = H * s0 + "px";
      im.style.transform = `translate(-50%,-50%) translate(${x}px,${y}px) scale(${z})`;
      rg.value = z;
      rg.style.setProperty("--p", ((z - 1) / (ZMAX - 1)) * 100 + "%");
    };
    const fit = () => {
      D = $(".crop-ring", ov).offsetWidth;
      s0 = Math.max(D / W, D / H);
      paint(false);
    };
    requestAnimationFrame(() => {
      fit();
      ov.classList.add("on");
    });
    const onRs = () => fit();
    addEventListener("resize", onRs);
    const P = new Map();
    let g = null,
      lastTap = 0;
    const snap = () => {
      const pts = [...P.values()];
      if (pts.length === 1) g = { k: 1, px: pts[0].x, py: pts[0].y, x, y };
      else if (pts.length >= 2) {
        const [p, q] = pts;
        g = { k: 2, d: Math.hypot(p.x - q.x, p.y - q.y), z, x, y, cx: (p.x + q.x) / 2, cy: (p.y + q.y) / 2 };
      } else g = null;
    };
    st.addEventListener("pointerdown", e => {
      try {
        st.setPointerCapture(e.pointerId);
      } catch {}
      P.set(e.pointerId, { x: e.clientX, y: e.clientY });
      snap();
      const now = performance.now();
      if (P.size === 1 && now - lastTap < 300) {
        z = z > 1.05 ? 1 : 2;
        x = y = 0;
        paint(true);
      }
      lastTap = now;
    });
    st.addEventListener("pointermove", e => {
      if (!P.has(e.pointerId) || !g) return;
      P.set(e.pointerId, { x: e.clientX, y: e.clientY });
      const pts = [...P.values()];
      if (g.k === 1) {
        x = g.x + pts[0].x - g.px;
        y = g.y + pts[0].y - g.py;
      } else if (pts.length >= 2) {
        const [p, q] = pts,
          nz = Math.max(1, Math.min(ZMAX, (g.z * Math.hypot(p.x - q.x, p.y - q.y)) / g.d)),
          k = nz / g.z;
        z = nz;
        x = g.x * k + ((p.x + q.x) / 2 - g.cx);
        y = g.y * k + ((p.y + q.y) / 2 - g.cy);
      }
      paint(false);
    });
    const up = e => {
      P.delete(e.pointerId);
      snap();
    };
    st.addEventListener("pointerup", up);
    st.addEventListener("pointercancel", up);
    st.addEventListener(
      "wheel",
      e => {
        e.preventDefault();
        const nz = Math.max(1, Math.min(ZMAX, z * Math.exp(-e.deltaY * 0.002)));
        x *= nz / z;
        y *= nz / z;
        z = nz;
        paint(false);
      },
      { passive: false }
    );
    rg.addEventListener("input", () => {
      const nz = +rg.value;
      x *= nz / z;
      y *= nz / z;
      z = nz;
      paint(false);
    });
    const close = v => {
      removeEventListener("resize", onRs);
      ov.classList.remove("on");
      ov.classList.add("off");
      setTimeout(() => ov.remove(), 320);
      res(v);
    };
    $(".crop-no", ov).onclick = () => close(null);
    $(".crop-ok", ov).onclick = () => {
      const O = 320,
        c = document.createElement("canvas");
      c.width = c.height = O;
      const s = s0 * z,
        size = D / s;
      const cx = W / 2 - x / s,
        cy = H / 2 - y / s,
        ctx = c.getContext("2d");
      ctx.fillStyle = "#000";
      ctx.fillRect(0, 0, O, O);
      ctx.imageSmoothingQuality = "high";
      ctx.drawImage(img, cx - size / 2, cy - size / 2, size, size, 0, 0, O, O);
      close(c.toDataURL("image/jpeg", 0.85));
    };
  });
}

function openProfile() {
  const draw = s => {
    const p = prof(),
      full = [p.nome, p.sobrenome].filter(Boolean).join(" ");
    s.setBody(`<div class="pf-top casc"><button class="pf-av" data-pic aria-label="${p.photo ? "trocar foto" : "escolher foto"}">${avatarHTML("lg")}<span class="pf-cam" aria-hidden="true">${CAM}</span></button>
      <input type="file" accept="image/*" hidden data-file>
      <div class="pf-name" data-name role="textbox" tabindex="0" aria-label="nome, toque para editar"><span class="pf-nt">${esc(full) || "seu nome"}</span><span class="pf-pen" aria-hidden="true">${DI.descricao}</span></div>
      <div class="pf-mail ellip">${esc(p.email)}</div><div class="ferr-slot" data-nerr></div></div>
      <div class="slist2 casc">${srow({ attr: "data-mail", ico: SI.mail, main: "alterar e-mail" })}${srow({ attr: "data-pw", ico: DI.repete, main: "alterar senha" })}${p.photo ? srow({ attr: "data-rmpic", ico: DI.perfil, main: "remover foto", chev: false }) : ""}</div>
      <h2 class="section-title">segure para confirmar</h2>${accountRowsHTML()}`);
    bindAccountHold(s.el);
  };

  const s = openScreen({
    title: "perfil",
    onMount: (el, sc) => {
      el.addEventListener("click", async e => {
        if (e.target.closest("[data-pw]")) return openPassword();
        if (e.target.closest("[data-mail]")) return openEmail();
        if (e.target.closest("[data-pic]")) return $("[data-file]", el).click();
        if (e.target.closest("[data-rmpic]")) {
          saveProfile({ photo: "" });
          return;
        }
        const n = e.target.closest("[data-name]");
        if (n && !n.isContentEditable) {
          const t = $(".pf-nt", n);
          t.textContent = [prof().nome, prof().sobrenome].filter(Boolean).join(" ");
          n.classList.add("editing");
          t.contentEditable = "true";
          t.focus();
          document.getSelection().selectAllChildren(t);
        }
      });
      el.addEventListener("change", async e => {
        const f = e.target.closest("[data-file]");
        if (!f || !f.files[0]) return;
        try {
          const ph = await photoFrom(f.files[0]);
          f.value = "";
          if (ph) {
            saveProfile({ photo: ph });
            toast("foto salva");
          }
        } catch (err) {
          f.value = "";
          console.warn(err);
          fieldErr($("[data-nerr]", el), "não deu para abrir essa imagem. tente outra.");
        }
      });
      el.addEventListener("focusout", e => {
        const t = e.target.closest(".pf-nt");
        if (!t || t.contentEditable !== "true") return;
        const v = t.textContent.replace(/\s+/g, " ").trim();
        t.contentEditable = "false";
        t.closest("[data-name]").classList.remove("editing");
        if (!v) {
          draw(sc);
          fieldErr($("[data-nerr]", el), "informe seu nome");
          return;
        }
        const [nome, ...rest] = v.split(" ");
        const p = prof();
        if (nome !== p.nome || rest.join(" ") !== (p.sobrenome || "")) {
          saveProfile({ nome: nome.slice(0, 40), sobrenome: rest.join(" ").slice(0, 60) });
          toast("nome salvo");
        } else draw(sc);
      });
      el.addEventListener("keydown", e => {
        if (e.key === "Enter" && e.target.closest(".pf-nt")) {
          e.preventDefault();
          e.target.blur();
        }
      });
    },
    refresh: () => draw(s)
  });

  draw(s);
}

function openEmail() {
  openScreen({
    title: "alterar e-mail",
    body: `${lfield("em1", "novo e-mail", "", 'type="email" inputmode="email" autocapitalize="off" spellcheck="false"')}<div class="ferr-slot" data-merr></div><div class="sbtns"><button class="sbtn solid" data-savemail>salvar</button></div>`,
    onMount: (el, s) => {
      el.addEventListener("click", e => {
        const btn = e.target.closest("[data-savemail]");
        if (!btn) return;
        const v = $("#em1", el).value.trim().toLowerCase();
        if (!/^\S+@\S+\.\S+$/.test(v)) return fieldErr($("#em1", el), "confira o e-mail");
        if (v === String(prof().email || "").toLowerCase()) return fieldErr($("#em1", el), "esse já é o seu e-mail");
        if (!backend.setEmail) return fieldErr($("#em1", el), "a troca de e-mail só funciona com login");
        let now = false,
          err = "";
        busyBtn(
          btn,
          async () => {
            try {
              now = await backend.setEmail(v);
            } catch (x) {
              err = /already|registered|exists/i.test(String(x && x.message))
                ? "esse e-mail já tem conta"
                : /internet/.test(String(x && x.message))
                  ? x.message
                  : "não deu para trocar o e-mail. tente de novo";
              throw x;
            }
          },
          "pronto"
        ).then(ok => {
          if (ok === false) return fieldErr($("#em1", el), err || "não deu para trocar o e-mail. tente de novo");
          s.close();
          refreshScreens();
          if (UI.tab === "menu") render();
          toast(now ? "e-mail salvo" : "enviamos um link para " + v + ". o e-mail muda quando você abrir o link");
        });
      });
    }
  });
}

function openPassword() {
  openScreen({
    title: "alterar senha",
    body: `${lpw("pw1", "nova senha")}${lpw("pw2", "confirmar senha")}<div class="sbtns"><button class="sbtn solid" data-savepw>salvar</button></div>`,
    onMount: (el, s) => {
      bindEyes(el);
      el.addEventListener("click", e => {
        if (!e.target.closest("[data-savepw]")) return;
        const a = $("#pw1", el).value,
          b = $("#pw2", el).value;
        if (a.length < 6) return fieldErr($("#pw1", el), "a senha precisa ter pelo menos 6 caracteres");
        if (a !== b) return fieldErr($("#pw2", el), "as senhas não são iguais");
        if (!backend.setPassword) return fieldErr($("#pw2", el), "a troca de senha só funciona com login");
        busyBtn(e.target.closest("[data-savepw]"), () => backend.setPassword(a)).then(ok =>
          ok === false ? fieldErr($("#pw2", el), "não deu para trocar a senha. tente de novo") : s.close()
        );
      });
    }
  });
}

const prevSorted = () => [...S.prev].sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0));
let PVSKIP = 0;

function openPrevScreen() {
  const PAL = ["#EC5DA8", "#B98AF0", "#4DB6F7", "#E2B93B", "#FF8A65", "#7FA7FF", "#F07EC0", "#C9A6F5"];
  let focus = null;

  const draw = s => {
    if (Date.now() - PVSKIP < 1500 && $("[data-pvsl]", s.el)) {
      PVSKIP = 0;
      paintFocus(s.el);
      return;
    }
    const list = prevSorted(),
      tot = prevTotal(),
      n = prevDiv();
    if (!list.length) {
      s.setBody(
        `<div class="sempty"><button class="circ" data-addprev aria-label="adicionar gasto">${I.plus}</button><span>sem gastos por aqui.<br>toque no botão acima para criar.</span></div>`
      );
      return;
    }
    const old = $(".pvx", s.el);
    MV.run(
      s.el,
      { k: ".pvx-list .srow, .pvx-days", id: x => x.dataset.editprev || "days", w: ".pvx-bar button", tid: x => list[+x.dataset.pvk]?.id || "", box: ".scr:last-of-type .pvx" },
      () => s.setBody(`<div class="pvx ${old ? "" : "casc"}"><div class="pvx-top"><small data-pvl>você pode gastar por dia</small><div class="amt num" aria-live="polite"><sup>R$</sup><span data-pvv></span></div><small class="pvx-sub num">${brl(tot)} por mês</small></div>
      <div class="pvx-bar" role="group" aria-label="gastos por categoria">${list.map((p, k) => `<button data-pvk="${k}" style="flex-grow:${Math.max(p.value, tot * 0.02)};background:${PAL[k % PAL.length]}" aria-label="${esc(p.desc)}: ${brl(p.value)}"></button>`).join("")}</div>
      <div class="slist2 pvx-list">${list.map((p, k) => `<button class="srow" data-editprev="${p.id}" data-pvk="${k}"><span class="sico"><i class="pvx-dot" style="background:${PAL[k % PAL.length]}"></i></span><span class="grow"><span class="srow-main ellip">${esc(p.desc)}</span></span><span class="srow-val num">${brl(p.value)}</span>${I.chev}</button>`).join("")}</div>
      <div class="pvx-days"><div class="pvx-dl"><span>dividido por</span><b class="num" data-pvd>${n} dias</b></div>
        <div class="pvx-sl" data-pvsl role="slider" tabindex="0" aria-label="dias do mês" aria-valuemin="28" aria-valuemax="31" aria-valuenow="${n}"><i class="tr"></i><i class="fi"></i><i class="kn"></i></div>
        <div class="pvx-tick num">${[28, 29, 30, 31].map((d, k) => `<span data-pvt="${d}" style="left:${(k / 3) * 100}%">${d}</span>`).join("")}</div>
        <div class="pvx-chips">${[28, 29, 30, 31].map(d => `<button data-pvn="${d}" class="${d === n ? "on" : ""}">${d} dias</button>`).join("")}</div></div></div>`)
    );
    s.el._pvn = null;
    setDays(s.el, n, false);
    paintFocus(s.el);
  };

  const paintFocus = el => {
    const list = prevSorted(),
      n = el._pvn || prevDiv(),
      on = focus != null && list[focus];
    $$("[data-pvk]", el).forEach(b => {
      b.classList.toggle("sel", on && +b.dataset.pvk === focus);
      b.classList.toggle("dim", on && +b.dataset.pvk !== focus);
    });
    const v = $("[data-pvv]", el),
      l = $("[data-pvl]", el);
    if (!v) return;
    odoPut(v, fmt(r2((on ? list[focus].value : prevTotal()) / n)));
    l.textContent = on ? `${list[focus].desc} por dia` : "você pode gastar por dia";
  };

  const show = (el, n) => {
    const sl = $("[data-pvsl]", el);
    sl.setAttribute("aria-valuenow", n);
    odoPut($("[data-pvd]", el), `${n} dias`);
    $$("[data-pvn]", el).forEach(b => b.classList.toggle("on", +b.dataset.pvn === n));
    $$("[data-pvt]", el).forEach(t => t.classList.toggle("on", +t.dataset.pvt === n));
    if (el._pvn !== n) {
      el._pvn = n;
      paintFocus(el);
    }
  };

  const setPos = (el, p) => {
    const sl = $("[data-pvsl]", el);
    if (!sl) return;
    $(".kn", sl).style.left = p * 100 + "%";
    $(".fi", sl).style.width = p * 100 + "%";
  };

  const setDays = (el, n, save) => {
    if (!$("[data-pvsl]", el)) return;
    setPos(el, (n - 28) / 3);
    show(el, n);
    if (save && n !== prevDiv()) {
      PVSKIP = Date.now();
      saveProfile({ prevDias: n });
    }
  };

  const s = openScreen({
    title: "previsão de diário",
    right: `<button class="icon-btn flat" data-addprev aria-label="adicionar gasto">${I.plus}</button>`,
    onMount: el => {
      el.addEventListener("click", e => {
        if (e.target.closest("[data-addprev]")) return openPrevForm(null);
        const c = e.target.closest("[data-pvn]");
        if (c) return setDays(el, +c.dataset.pvn, true);
        const k = e.target.closest(".pvx-bar [data-pvk]");
        if (k) {
          focus = focus === +k.dataset.pvk ? null : +k.dataset.pvk;
          return paintFocus(el);
        }
        const r = e.target.closest("[data-editprev]");
        if (r) return openPrevForm(r.dataset.editprev);
        if (focus != null && !e.target.closest("[data-pvsl]")) {
          focus = null;
          paintFocus(el);
        }
      });
      let drag = false;
      const frac = e => {
        const sl = $("[data-pvsl]", el),
          r = sl.getBoundingClientRect();
        return Math.max(0, Math.min(1, (e.clientX - r.left) / r.width));
      };
      const follow = e => {
        const p = frac(e);
        setPos(el, p);
        show(el, 28 + Math.round(p * 3));
      };
      el.addEventListener("pointerdown", e => {
        const sl = e.target.closest("[data-pvsl]");
        if (!sl) return;
        drag = true;
        sl.classList.add("drag");
        try {
          sl.setPointerCapture(e.pointerId);
        } catch {}
        requestAnimationFrame(() => {
          if (drag) sl.classList.add("live");
        });
        follow(e);
      });
      el.addEventListener("pointermove", e => {
        if (drag) follow(e);
      });
      const up = () => {
        if (!drag) return;
        drag = false;
        const sl = $("[data-pvsl]", el);
        sl?.classList.remove("drag", "live");
        setDays(el, el._pvn, true);
      };
      el.addEventListener("pointerup", up);
      el.addEventListener("pointercancel", up);
      el.addEventListener("keydown", e => {
        if (!e.target.closest("[data-pvsl]")) return;
        const d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
        if (d) {
          e.preventDefault();
          setDays(el, Math.min(31, Math.max(28, prevDiv() + d)), true);
        }
      });
    },
    refresh: () => draw(s)
  });

  draw(s);
}

function openPrevDays() {
  let n = prevDiv();

  const m = openSheet({
    title: "dias do mês",
    body: `<div class="stepper" role="group" aria-label="dias do mês"><button class="st-b" data-st="-1" aria-label="menos um dia"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M5 12h14"/></svg></button><span class="st-n num" aria-live="polite"></span><button class="st-b" data-st="1" aria-label="mais um dia">${I.plus}</button></div><button class="sbtn solid st-save" data-stsave>salvar</button>`
  });

  const draw = () => {
    $(".st-n", m.el).textContent = n;
    $('[data-st="-1"]', m.el).disabled = n <= 28;
    $('[data-st="1"]', m.el).disabled = n >= 31;
  };

  draw();

  m.el.addEventListener("click", e => {
    const b = e.target.closest("[data-st]");
    if (b && !b.disabled) {
      const was = String(n);
      n = Math.min(31, Math.max(28, n + +b.dataset.st));
      draw();
      MV.digits($(".st-n", m.el), was, 200);
    }
    if (e.target.closest("[data-stsave]")) {
      saveProfile({ prevDias: n });
      m.close();
    }
  });
}

function openPrevForm(id) {
  const p = id && S.prev.find(x => x.id === id);

  openScreen({
    title: p ? "editar gasto" : "novo gasto",
    body: `${lfield("pv-v", "valor por mês", p ? fmt(p.value) : "", 'class="num" inputmode="numeric" placeholder="0,00"')}${lfield("pv-d", "descrição", p ? p.desc : "", 'maxlength="60" placeholder="ex.: mercado"')}
      <div class="sbtns">${p ? `<button class="sbtn is-danger" data-delprev><span class="hold-lbl">apagar</span></button>` : ""}<button class="sbtn solid" data-saveprev>salvar</button></div>`,
    onMount: (el, s) => {
      bindMoney(el, "pv-v");
      if (p)
        bindHold($("[data-delprev]", el), async () => {
          s.close();
          await new Promise(r => setTimeout(r, 240));
          await backend.del("prev", p.id);
        });
      el.addEventListener("click", async e => {
        if (e.target.closest("[data-saveprev]")) {
          const value = parseMoney($("#pv-v", el).value),
            desc = $("#pv-d", el).value.trim();
          if (!(value > 0)) return fieldErr($("#pv-v", el), "informe um valor maior que zero");
          if (
            await busyBtn(e.target.closest("[data-saveprev]"), () =>
              backend.put("prev", p ? p.id : uid("p"), {
                value,
                desc: desc || "gasto do dia a dia",
                createdAt: p ? p.createdAt || Date.now() : Date.now()
              })
            )
          )
            s.close();
        }
      });
    }
  });
}

const CC_COLORS = [
  ["preto", "preto", "#2a2a30", "#050506"],
  ["grafite", "grafite", "#5b5b66", "#2a2a31"],
  ["prata", "prata", "#ECECF0", "#B4B4BE", 1],
  ["dourado", "dourado", "#F0D58E", "#C09A4A", 1],
  ["roxo", "roxo", "#9B4BEB", "#4C1A8C"],
  ["lilas", "lilás", "#C6A2F5", "#7448BF"],
  ["azul", "azul", "#3A72EA", "#14307A"],
  ["ceu", "céu", "#5CC0FA", "#1F72B8"],
  ["laranja", "laranja", "#FF9A4D", "#E0561A"],
  ["vermelho", "vermelho", "#F2585C", "#9B1F25"],
  ["rosa", "rosa", "#F073B6", "#A62A6C"],
  ["vinho", "vinho", "#8E2A3A", "#2C0E13"]
];

const CC_OLD = ["roxo", "preto", "azul", "vinho", "lilas", "grafite"];

const ccKey = c => {
  const k = c && c.color;
  if (CC_COLORS.some(x => x[0] === k)) return k;
  const i = cardsSorted().findIndex(x => x.id === (c && c.id));
  return CC_OLD[(i < 0 ? 0 : i) % CC_OLD.length];
};

const ccC = k => CC_COLORS.find(x => x[0] === k) || CC_COLORS[4];

const ccGrad = k => {
  const c = ccC(k);
  return `linear-gradient(135deg,${c[2]},${c[3]})`;
};

const ccDark = k => !!ccC(k)[4];

const CC_WAVE =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M8 8.5a5 5 0 0 1 0 7M11.5 6a8.5 8.5 0 0 1 0 12M15 3.5a12 12 0 0 1 0 17"/></svg>';

const bigMoney = v => {
  const [a, b] = fmt(Math.abs(v)).split(",");
  return `${v < -0.004 ? "- " : ""}R$ ${a}<small>,${b}</small>`;
};

function cardMonth(id) {
  let v = 0,
    n = 0;

  for (const x of occs(miFirst(CUR), miLast(CUR)))
    if (x.tx.type === "cartao" && x.tx.cardId === id) {
      v += x.value;
      n++;
    }

  return { v: r2(v), n };
}

function ccFace(c, { tag = "div", attrs = "", val = null } = {}) {
  const k = ccKey(c),
    v = val != null ? val : cardMonth(c.id).v;

  return `<${tag} class="ccf ${ccDark(k) ? "dk" : ""}" ${attrs}><i class="ccf-bg on" style="background:${ccGrad(k)}"></i><i class="ccf-bg"></i>
    <span class="ccf-top"><b class="ellip ${c.name ? "" : "ccph"}" data-ccn>${esc(c.name || "seu cartão")}</b>${CC_WAVE}</span><i class="ccf-chip"></i>
    <span class="ccf-bot"><span class="ccf-l"><small>${c.id && c.id === defCardId() ? "cartão padrão · " : ""}gasto em ${MONTHS[miM(CUR)]}</small><b class="num">${bigMoney(v)}</b></span></span></${tag}>`;
}

function ccPaint(el, k) {
  if (!el) return;

  const [a, b] = $$(".ccf-bg", el),
    on = a.classList.contains("on") ? a : b,
    off = on === a ? b : a;

  off.style.background = ccGrad(k);
  on.classList.remove("on");
  off.classList.add("on");
  el.classList.toggle("dk", ccDark(k));
}

function openCards() {
  let open = null;

  const place = el => {
    const cs = $$(".wal .ccf", el),
      STEP = 64,
      H = 200,
      k = cs.findIndex(c => c.dataset.cid === open);
    const info = $(".wal-info", el),
      c = S.cards.find(x => x.id === open);
    let rest = H + 150;
    if (info) {
      if (!c) info.classList.remove("on");
      else {
        const m = cardMonth(c.id);
        info.innerHTML = `<div class="wi-r"><span>gasto em ${MONTHS[miM(CUR)]}</span><b class="num">${brl(m.v)}</b></div><div class="wi-r"><span>movimentações no mês</span><b class="num">${m.n}</b></div><div class="wi-r"><span>cartão padrão</span><b>${c.id === defCardId() ? "sim" : "não"}</b></div><button class="sbtn" data-editcard="${c.id}">editar cartão</button>`;
        info.style.top = H + 16 + "px";
        info.classList.add("on");
        rest = H + 16 + info.offsetHeight + 20;
      }
    }
    const wal = $(".wal", el),
      body = $(".scr-body", el),
      n = cs.length;
    const pileTop = Math.max(rest, (body ? body.clientHeight : 700) - 12 - 62 - Math.max(0, n - 2) * 10);
    let j = 0;
    cs.forEach((cd, i) => {
      let top,
        sc = 1,
        br = 1,
        dl = 0;
      if (k < 0) {
        top = i * STEP;
        dl = i * 30;
      } else if (i === k) top = 0;
      else {
        top = pileTop + j * 10;
        sc = 0.94 - (n - 2 - j) * 0.02;
        br = 0.72 + j * 0.09;
        dl = 40 + j * 45;
        j++;
      }
      cd.style.transitionDelay = `${dl}ms,0ms,0ms`;
      cd.style.transform = `translateY(${top}px) scale(${sc})`;
      cd.style.zIndex = i === k ? 50 : i;
      cd.style.filter = br < 1 ? `brightness(${Math.min(1, br).toFixed(2)})` : "";
      cd.setAttribute("aria-expanded", i === k);
    });
    if (wal) {
      wal.classList.toggle("open", k >= 0);
      wal.style.height = (k < 0 ? (n - 1) * STEP + H : pileTop + Math.max(0, n - 2) * 10 + 62) + "px";
    }
  };

  const draw = s => {
    if (!S.cards.length) {
      s.setBody(
        `<div class="sempty"><button class="circ" data-addcard aria-label="adicionar cartão">${SI.cardAdd}</button><span>sem cartões por aqui.<br>toque no botão acima para criar.</span></div>`
      );
      return;
    }
    if (open && !S.cards.some(c => c.id === open)) open = null;
    MV.run(s.el, { k: ".wal .ccf", id: x => x.dataset.cid }, () => {
      s.setBody(
      `<div class="wal">${cardsSorted()
        .map(c =>
          ccFace(c, {
            tag: "button",
            attrs: `data-cid="${c.id}" aria-label="${esc(c.name)}, gasto em ${MONTHS[miM(CUR)]}: ${brl(cardMonth(c.id).v)}"`
          })
        )
        .join("")}<div class="wal-info"></div></div>`
      );
      place(s.el);
    });
  };

  const s = openScreen({
    title: "cartões",
    right: `<button class="icon-btn flat" data-addcard aria-label="adicionar cartão">${SI.cardAdd}</button>`,
    onMount: el =>
      el.addEventListener("click", e => {
        if (e.target.closest("[data-addcard]")) return openCardForm(null);
        const ed = e.target.closest("[data-editcard]");
        if (ed) return openCardForm(ed.dataset.editcard);
        const c = e.target.closest(".wal .ccf");
        if (c) {
          open = open ? null : c.dataset.cid;
          place(el);
        }
      }),
    refresh: () => draw(s)
  });

  draw(s);
}

function openCardForm(id, { onCreate = null, pick = false } = {}) {
  const c = id && S.cards.find(x => x.id === id);
  const only = c ? S.cards.length === 1 : S.cards.length === 0;
  let def = only || (c && c.id === defCardId());
  const D = { id: c ? c.id : "", name: c ? c.name : "", color: c ? ccKey(c) : "roxo" };

  const defRow = () =>
    `<button class="srow" role="switch" aria-checked="${def}" data-defcc ${only ? "disabled" : ""}><span class="grow"><span class="srow-main">cartão padrão</span></span><span class="sw ${def ? "on" : ""}" aria-hidden="true"></span></button>`;

  openScreen({
    title: c ? "editar cartão" : "novo cartão",
    body: `<div class="ccp">${ccFace(D, { attrs: "data-ccprev", val: c ? cardMonth(c.id).v : 0 })}</div>
      ${lfield("cc-name", "nome do cartão", D.name, 'maxlength="24" placeholder="exemplo: nubank"')}
      <div class="cc-lbl"><span>cor do cartão</span><b data-ccln>${ccC(D.color)[1]}</b></div>
      <div class="ccpal" role="radiogroup" aria-label="cor do cartão">${CC_COLORS.map(x => `<button class="ccsw ${x[0] === D.color ? "on" : ""}" role="radio" aria-checked="${x[0] === D.color}" data-ccol="${x[0]}" style="background:${ccGrad(x[0])}" aria-label="${x[1]}"></button>`).join("")}</div>
      <div class="slist2 cc-def">${defRow()}</div>
      <div class="sbtns">${c ? `<button class="sbtn is-danger" data-delcard><span class="hold-lbl">apagar</span></button>` : ""}<button class="sbtn solid" data-savecc>salvar</button></div>`,
    onMount: (el, s) => {
      const prev = () => $("[data-ccprev]", el);
      $("#cc-name", el).addEventListener("input", e => {
        D.name = e.target.value;
        const n = $("[data-ccn]", prev());
        n.textContent = D.name || "seu cartão";
        n.classList.toggle("ccph", !D.name);
      });
      if (c)
        bindHold($("[data-delcard]", el), async () => {
          s.close();
          await new Promise(r => setTimeout(r, 240));
          if (prof().defCard === c.id) saveProfile({ defCard: "" });
          await backend.del("cards", c.id);
        });
      el.addEventListener("click", async e => {
        const sw = e.target.closest("[data-ccol]");
        if (sw) {
          if (sw.dataset.ccol === D.color) return;
          D.color = sw.dataset.ccol;
          $$("[data-ccol]", el).forEach(b => {
            b.classList.toggle("on", b === sw);
            b.setAttribute("aria-checked", b === sw);
          });
          $("[data-ccln]", el).textContent = ccC(D.color)[1];
          ccPaint(prev(), D.color);
          return;
        }
        if (e.target.closest("[data-defcc]") && !only) {
          def = !def;
          const row = $("[data-defcc]", el);
          row.setAttribute("aria-checked", def);
          $(".sw", row).classList.toggle("on", def);
          return;
        }
        if (e.target.closest("[data-savecc]")) {
          const name = $("#cc-name", el).value.trim();
          if (!name) {
            $("#cc-name", el).focus();
            return fieldErr($("#cc-name", el), "informe um nome para o cartão");
          }
          if (S.cards.some(x => x.id !== id && x.name.toLowerCase() === name.toLowerCase()))
            return fieldErr($("#cc-name", el), "já tem um cartão com esse nome");
          const cid = c ? c.id : uid("c");
          const ok = await busyBtn(e.target.closest("[data-savecc]"), async () => {
            if (def && !only) saveProfile({ defCard: cid });
            else if (!def && prof().defCard === cid) saveProfile({ defCard: "" });
            await backend.put("cards", cid, {
              name,
              color: D.color,
              createdAt: c ? c.createdAt || Date.now() : Date.now()
            });
          });
          if (ok) {
            s.close();
            if (!c && pick && onCreate) onCreate(cid);
          }
        }
      });
      el.addEventListener("keydown", e => {
        if (e.key === "Enter" && e.target.matches("#cc-name")) {
          e.preventDefault();
          $("[data-savecc]", el).click();
        }
      });
    }
  });
}

const THEMES = [
  ["light", "claro", "sun"],
  ["dark", "escuro", "moon"],
  ["system", "sistema", "sys"]
];

const curTheme = () => prof().theme || lsGet("ae.theme", null) || "dark";

const AP_IC = {
  sun: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="12" cy="12" r="4.2" fill="currentColor" stroke="none"/><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4"/></svg>',
  moon: '<svg viewBox="0 0 24 24"><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z" fill="currentColor"/></svg>',
  sys: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="12" rx="2.5"/><path d="M9 20h6M12 16v4"/></svg>'
};

function apMini(light) {
  const rows = [
    [14, 4800],
    [15, 4670.84],
    [16, 3040.84]
  ];

  return `<div class="apm ${light ? "l" : ""}" aria-hidden="true"><div class="apm-t"><i class="apm-cal"></i><b>${MON3[miM(CUR)]}/${String(miY(CUR)).slice(2)}</b><i class="apm-hz"></i></div>
    ${rows.map(([d, v], k) => `<div class="apm-r"><span class="${k === 1 ? "td" : ""}">${d}</span><i></i><span class="apm-p">${brl(v)}</span></div>`).join("")}<div class="apm-nav"><i></i><i></i><i class="p"></i><i></i><i></i></div></div>`;
}

function openAppearance() {
  const draw = s => {
    const th = curTheme(),
      k = THEMES.findIndex(t => t[0] === th);
    const show = th === "system" ? (matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark") : th;
    s.setBody(`<div class="ap-prev" data-show="${show}"><div class="ap-d">${apMini(false)}<span>escuro</span></div><div class="ap-l">${apMini(true)}<span>claro</span></div></div>
      <div class="ap-seg" role="radiogroup" aria-label="aparência"><i class="ap-lens" style="transform:translateX(${k * 100}%)"></i>${THEMES.map(
        ([key, l, ic]) =>
          `<button role="radio" aria-checked="${th === key}" class="${th === key ? "on" : ""}" data-theme-k="${key}">${AP_IC[ic]}<span>${l}</span></button>`
      ).join("")}</div>`);
  };

  const s = openScreen({
    title: "aparência",
    onMount: el =>
      el.addEventListener("click", e => {
        const b = e.target.closest("[data-theme-k]");
        if (!b || b.classList.contains("on")) return;
        const k = THEMES.findIndex(t => t[0] === b.dataset.themeK);
        $(".ap-lens", el).style.transform = `translateX(${k * 100}%)`;
        $$("[data-theme-k]", el).forEach(x => {
          x.classList.toggle("on", x === b);
          x.setAttribute("aria-checked", x === b);
        });
        const key = b.dataset.themeK,
          show = key === "system" ? (matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark") : key;
        $(".ap-prev", el).dataset.show = show;
        setTimeout(() => {
          lsSet("ae.theme", key);
          saveProfile({ theme: key });
        }, 250);
      }),
    refresh: () => draw(s)
  });

  draw(s);
}

function bindHold(btn, onDone, neutral = false, ms = 1500) {
  if (!btn) return;
  btn.classList.add("hold");
  if (neutral) btn.classList.add("neutral");
  const fill = document.createElement("span");
  fill.className = "hold-fill";
  fill.setAttribute("aria-hidden", "true");
  btn.prepend(fill);

  const lbl = $(".srow-main", btn) || $(".hold-lbl", btn),
    orig = lbl ? lbl.textContent : "";

  btn.setAttribute("aria-label", `${orig}: segure por ${ms === 1500 ? "um segundo e meio" : "3 segundos"}`);

  let raf = 0,
    t0 = 0,
    on = false,
    busy = false;

  const set = p => {
    fill.style.clipPath = `inset(0 ${(1 - p) * 100}% 0 0)`;
  };

  const back = () => {
    fill.style.transition = "clip-path .35s var(--ease-out)";
    set(0);
    MV.text(lbl, orig);
  };

  const step = t => {
    if (!t0) t0 = t;
    const p = Math.min(1, (t - t0) / ms);
    set(p);
    if (p < 1) {
      raf = requestAnimationFrame(step);
      return;
    }
    on = false;
    busy = true;
    try {
      navigator.vibrate && navigator.vibrate(25);
    } catch {}
    setTimeout(() => {
      busy = false;
      fill.style.transition = "none";
      set(0);
      if (lbl) lbl.textContent = orig;
    }, 700);
    onDone();
  };

  const start = e => {
    if (on || busy || btn.disabled || (e.button || 0) > 0) return;
    on = true;
    t0 = 0;
    fill.style.transition = "none";
    MV.text(lbl, "continue segurando");
    raf = requestAnimationFrame(step);
  };

  const stop = () => {
    if (!on) return;
    on = false;
    cancelAnimationFrame(raf);
    back();
  };

  btn.addEventListener("pointerdown", e => {
    start(e);
    if (on)
      try {
        btn.setPointerCapture(e.pointerId);
      } catch {}
  });

  ["pointerup", "pointercancel", "lostpointercapture"].forEach(ev => btn.addEventListener(ev, stop));
  btn.addEventListener("contextmenu", e => e.preventDefault());

  btn.addEventListener("keydown", e => {
    if ((e.key === "Enter" || e.key === " ") && !e.repeat) {
      e.preventDefault();
      start(e);
    }
  });

  btn.addEventListener("keyup", e => {
    if (e.key === "Enter" || e.key === " ") stop();
  });
}

function accountRowsHTML() {
  return `<div class="slist2 pf-acc">${srow({ attr: "data-zerar", ico: SI.reset, main: "zerar minha conta", chev: false })}
      ${srow({ attr: "data-apagar", ico: I.trash, main: "apagar minha conta", chev: false, cls: "danger-row" })}</div>`;
}

function bindAccountHold(el) {
  bindHold($("[data-zerar]", el), () => accountAction("zerar"), true, 3000);
  bindHold($("[data-apagar]", el), () => accountAction("apagar"), false, 3000);
}

async function accountAction(kind) {
  if (kind === "zerar") {
    await wipe(["tx"]);
    S.checkins = {};
    backend.putCheckins({});
  }

  if (kind === "apagar") {
    if (S.mode === "supabase" && (!SB || !isOnline())) {
      toast("sem internet. conecte-se para apagar a conta", true);
      return;
    }
    while (SCREENS.length) SCREENS[SCREENS.length - 1].close();
    if (S.mode === "supabase") {
      if (!(await backend.wipeAccount())) {
        toast("não deu para apagar a conta agora. tente de novo", true);
        return;
      }
      applyData(null);
      lsSet(CACHE_KEY, null);
      await SB.auth.signOut({ scope: "local" });
      return;
    }
    await wipe(["tx", "cards", "prev"]);
    backend.putCheckins({});
    await backend.putProfile({ ...DEFAULT_PROFILE, deleted: true });
    UI.signedOut = "deleted";
    render();
  }
}

async function wipe(colls) {
  const K = { tx: "txs", tags: "tags", cards: "cards", prev: "prev" };
  for (const c of colls) for (const x of [...S[K[c]]]) await backend.del(c, x.id);
}

async function signOut() {
  if (
    !(await confirmBox({
      title: "sair da conta",
      text: "você pode entrar de novo quando quiser.",
      ok: "sair",
      danger: false
    }))
  )
    return;

  closePanel();
  while (SCREENS.length) SCREENS[SCREENS.length - 1].close();

  if (backend.signOut) {
    await backend.signOut();
    return;
  }

  UI.signedOut = "out";
  render();
}

I.help =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M9.6 9.3a2.5 2.5 0 1 1 3.4 2.6c-.6.3-1 .8-1 1.5v.4"/><path d="M12 17h.01"/></svg>';

function tuSlides() {
  const mob = isMobile();

  const PEN =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/></svg>';

  const REP =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4.5" width="15" height="15" rx="2.5"/><path d="M3 9h15M7.5 2.5v4M13.5 2.5v4"/><path d="M21 15a4 4 0 1 1-1.2-2.8M21 11.5V14h-2.5"/></svg>';

  const sal = (from, to) => `<span class="tu-s ${mSaldoCls(to)} num" data-cnt="${from}|${to}">${brl(to)}</span>`;

  const row = (ico, desc, v, sub = "") =>
    `<div class="tu-row">${ico}<b>${desc}${sub ? `<span class="tu-sub">${sub}</span>` : ""}</b>${v != null ? `<span class="num">${brl(v)}</span>` : ""}</div>`;

  const dias = [5, 6, 7],
    saldos = [3000, 1800, 1760];

  const cols = [
    ["entrada", [3000, 0, 0]],
    ["saida", [0, 1200, 0]],
    ["diario", [0, 0, 40]]
  ];

  const tab = `<div class="tu-tab tu-pop">
    <div class="tu-c tu-dd"><span class="h">dia</span>${dias.map((d, k) => `<span class="num ${k === 2 ? "td" : ""}">${d}</span>`).join("")}</div>
    <div class="tu-mid"><div class="tu-strip">${cols.map(([t, vs]) => `<div class="tu-c tu-pane"><span class="h"><span class="tu-pill">${ti(t)}${TYPES[t].col}</span></span>${vs.map(v => `<span class="num ${v ? "" : "z"}">${ti(t)}<span>${brl(v)}</span></span>`).join("")}</div>`).join("")}</div><span class="tu-finger" aria-hidden="true"></span></div>
    <div class="tu-c tu-ss"><span class="h">saldos</span>${saldos.map(v => `<span><span class="tu-s ${mSaldoCls(v)} num">${brl(v)}</span></span>`).join("")}</div></div>`;

  const futuro = [
    [2400, "hoje"],
    [850, "dia 15"],
    [0, "dia 22"],
    [-320, "dia 28"]
  ];

  return [
    {
      t: "saiba antes quanto vai ter",
      art: `<span class="tu-logo">${logoSVG(72, true)}</span>
        <div class="tu-list tu-leg">${futuro.map(([v, l], k) => `<div class="tu-row tu-pop" style="--d:${k + 2}"><b>${l}</b><span class="tu-s ${mSaldoCls(v)} num">${brl(v)}</span></div>`).join("")}</div>`,
      p: [
        "o FLUX mostra o saldo de cada dia antes dele chegar. você descobre com antecedência se vai sobrar ou faltar dinheiro.",
        "assim fica fácil decidir quando dá para gastar, quando segurar e quanto dá para guardar."
      ]
    },
    {
      t: "saldos",
      art: tab,
      p: [
        "cada linha é um dia. na direita, fica o saldo no fim dele: <b>azul</b> sobra, <b>amarelo</b> zera, <b>vermelho</b> falta.",
        mob
          ? "deslize para trocar de coluna e segure um dia para lançar nele."
          : "clique num valor para ver os detalhes ou use o botão direito para lançar naquele dia."
      ]
    },
    {
      t: "entradas e saídas",
      art: `<div class="tu-list tu-pop">${row(ti("entrada"), "salário", 3000)}${row(ti("saida"), "aluguel", 1200)}<div class="tu-row mut"><b>saldo do dia</b>${sal(3000, 1800)}</div></div>`,
      p: [
        "<b>entradas:</b> aqui você lança o que entra, como salário, freela e pix recebido.",
        "<b>saídas:</b> aqui vão as contas com data, como aluguel, luz, internet e boleto."
      ]
    },
    {
      t: "diário e previsão",
      art: `<div class="tu-list tu-pop">${row(ti("diario"), "ontem", 58, "gasto lançado")}${row(ti("diario"), "hoje", 23, "gasto lançado")}${row(ti("prev"), "amanhã", 40, "previsão")}${row(ti("prev"), "depois de amanhã", 40, "previsão")}</div>`,
      p: [
        "<b>diário:</b> aqui você lança o que já gastou no dia a dia, como mercado, padaria e transporte.",
        "<b>previsão de diário:</b> no menu, você diz quanto costuma gastar por mês. o FLUX divide e desconta dos dias que ainda vão chegar."
      ]
    },
    {
      t: "economias e cartões",
      art: `<div class="tu-list tu-pop">${row(ti("economia"), "reserva", 500)}${row(ti("cartao"), "jantar", 120, "nubank")}</div>`,
      p: [
        "<b>economias:</b> aqui você lança o que já guardou ou pretende guardar. o valor aparece no economizado, em totais.",
        "<b>cartão:</b> aqui vão os gastos no cartão de crédito. cadastre os cartões no menu ou na hora de lançar."
      ]
    },
    {
      t: "como lançar",
      art: `<div class="tu-money tu-pop"><span>R$</span><b class="num" data-cnt="0|3000|fmt">${fmt(3000)}</b></div>
      <div class="tu-list tu-pop" style="--d:1">${row(ti("entrada"), "entrada")}${row(PEN, "salário")}<div class="tu-row">${I.cal}<b>data</b><em class="num">${pad(5)}/${pad(NOW.getMonth() + 1)}/${NOW.getFullYear()}</em></div>${row(REP, "mensalmente")}</div>`,
      p: [
        mob
          ? "toque no +, escolha o tipo e digite o valor. em detalhes, você muda a data."
          : "clique em adicionar, escolha o tipo e digite o valor. em detalhes, você muda a data.",
        "se repete, como salário ou aluguel, escolha a repetição. dá para parcelar também."
      ]
    }
  ];
}

function tuCount(el) {
  const [a, b, m] = el.dataset.cnt.split("|"),
    from = +a,
    to = +b;

  const show = v => {
    el.textContent = m === "fmt" ? fmt(v) : brl(v);
    if (el.classList.contains("tu-s")) {
      el.classList.remove("m-pos", "m-zero", "m-neg");
      el.classList.add(mSaldoCls(v));
    }
  };

  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return show(to);
  show(from);

  setTimeout(() => {
    const t0 = performance.now();
    const step = now => {
      if (!el.closest(".tu-slide.on")) return show(to);
      const k = Math.min(1, (now - t0) / 900),
        e = 1 - Math.pow(1 - k, 3);
      show(Math.round((from + (to - from) * e) * 100) / 100);
      if (k < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }, 450);
}

function stSlides() {
  const mob = isMobile(),
    ic = (t, sz) =>
      `<span class="st-ic" style="--c:var(--c-${t})">${(DI[t] || "").replace("<svg", `<svg style="width:${sz}px;height:${sz}px"`)}</span>`;

  return [
    {
      t: "saiba antes quanto vai ter",
      p: "o FLUX mostra o saldo de cada dia antes dele chegar.",
      art: `<div class="st-list">${[
        ["hoje", 2400],
        ["dia 15", 850],
        ["dia 22", 0],
        ["dia 28", -320]
      ]
        .map(
          ([l, v], k) =>
            `<div class="st-r" style="--d:${k}"><span>${l}</span><span class="tu-s ${mSaldoCls(v)} num">${brl(v)}</span></div>`
        )
        .join("")}</div>`
    },
    {
      t: "cada linha é um dia",
      p: "na direita fica o saldo no fim do dia: azul sobra, amarelo zera, vermelho falta.",
      art: `<div class="st-row3">${[
        ["m-pos", "sobra"],
        ["m-zero", "zera"],
        ["m-neg", "falta"]
      ]
        .map(([c, l], k) => `<span class="st-sq ${c}" style="--d:${k}">${l}</span>`)
        .join("")}</div>`
    },
    {
      t: "entradas e saídas",
      p: "entradas é o que entra; saídas são as contas com data, como aluguel e luz.",
      art: `<div class="st-row3">${["entrada", "saida"].map((t, k) => `<span class="st-big" style="--d:${k}">${ic(t, 40)}</span>`).join("")}</div>`
    },
    {
      t: "o diário",
      p: "o que você gasta no dia a dia, como mercado e padaria.",
      art: `<span class="st-big xl">${ic("diario", 54)}</span>`
    },
    {
      t: "comece agora",
      p: mob ? "toque no +, escolha o tipo e digite o valor." : "clique em adicionar, escolha o tipo e digite o valor.",
      art: `<button class="st-plus" data-tuadd aria-label="adicionar movimentação">${I.plus}</button>`,
      tap: true
    }
  ];
}

function openTutorial(first) {
  const list = stSlides(),
    n = list.length,
    DUR = 5000;

  let i = 0,
    timer = 0,
    t0 = 0,
    left = DUR,
    paused = false;

  const s = openScreen({
    title: "como funciona",
    body: `<div class="st-top"><div class="st-bars" aria-hidden="true">${list.map(() => "<i><b></b></i>").join("")}</div><button class="st-x" data-tuskip aria-label="fechar">${I.x || "×"}</button></div>
      <div class="tu-view"><div class="tu-track">${list.map(x => `<section class="tu-slide st-s"><div class="st-art"${x.tap ? "" : ' aria-hidden="true"'}>${x.art}</div><div class="st-txt"><h3>${x.t}</h3><p>${x.p}</p></div></section>`).join("")}</div></div>
      <span class="sr-only" aria-live="polite" data-tustep></span>`
  });

  const el = s.el,
    view = $(".tu-view", el),
    track = $(".tu-track", el),
    slides = $$(".tu-slide", el),
    bars = $$(".st-bars i", el);

  el.classList.add("tu", "story");

  const close = () => {
    clearTimeout(timer);
    s.close();
  };

  const run = ms => {
    clearTimeout(timer);
    t0 = performance.now();
    left = ms;
    timer = setTimeout(() => go(i + 1), ms);
  };

  const go = k => {
    if (k >= n) return close();
    i = Math.max(0, k);
    track.style.setProperty("--i", i);
    slides.forEach((x, j) => {
      x.classList.remove("on");
      x.inert = j !== i;
      x.setAttribute("aria-hidden", j !== i);
    });
    void track.offsetWidth;
    slides[i].classList.add("on");
    slides[i].scrollTop = 0;
    bars.forEach((b, j) => {
      b.className = j < i ? "done" : "";
    });
    void el.offsetWidth;
    bars[i].style.setProperty("--dur", DUR + "ms");
    bars[i].className = "run";
    $("[data-tustep]", el).textContent = `passo ${i + 1} de ${n}: ${list[i].t}`;
    $$("[data-cnt]", slides[i]).forEach(tuCount);
    paused = false;
    el.classList.remove("paused");
    run(DUR);
  };

  const pause = () => {
    if (paused) return;
    paused = true;
    clearTimeout(timer);
    left = Math.max(300, left - (performance.now() - t0));
    el.classList.add("paused");
  };

  const resume = () => {
    if (!paused) return;
    paused = false;
    el.classList.remove("paused");
    run(left);
  };

  go(0);

  el.addEventListener("click", e => {
    if (e.target.closest("[data-tuskip]")) close();
    if (e.target.closest("[data-tuadd]")) {
      clearTimeout(timer);
      openAddMenu();
      el.style.transition = "opacity .3s ease";
      el.style.opacity = "0";
      setTimeout(() => {
        el.style.transform = "none";
        s.close();
      }, 320);
    }
  });

  el.addEventListener("keydown", e => {
    if (e.key === "ArrowRight") {
      e.preventDefault();
      go(i + 1);
    }
    if (e.key === "ArrowLeft") {
      e.preventDefault();
      go(i - 1);
    }
  });

  let drag = null;

  view.addEventListener("pointerdown", e => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    if (isMobile() && e.clientX < EDGE_W) return;
    if (e.target.closest("[data-tuadd]")) return;
    drag = { x: e.clientX, y: e.clientY, dx: 0, ax: null, t: performance.now(), id: e.pointerId };
    pause();
  });

  view.addEventListener("pointermove", e => {
    if (!drag) return;
    const dx = e.clientX - drag.x,
      dy = e.clientY - drag.y;
    if (!drag.ax) {
      if (Math.abs(dx) + Math.abs(dy) < 8) return;
      drag.ax = Math.abs(dx) > Math.abs(dy) ? "x" : "y";
      if (drag.ax === "x") {
        track.classList.add("drag");
        try {
          view.setPointerCapture(drag.id);
        } catch {}
      }
    }
    if (drag.ax !== "x") return;
    drag.dx = (i === 0 && dx > 0) || (i === n - 1 && dx < 0) ? dx * 0.3 : dx;
    track.style.setProperty("--dx", drag.dx + "px");
  });

  const end = e => {
    const D = drag;
    drag = null;
    if (!D) return;
    if (D.ax === "x") {
      track.classList.remove("drag");
      track.style.setProperty("--dx", "0px");
      const w = view.clientWidth,
        v = D.dx / Math.max(1, performance.now() - D.t);
      if (D.dx < -w * 0.2 || (v < -0.35 && D.dx < -30)) return go(i + 1);
      if (D.dx > w * 0.2 || (v > 0.35 && D.dx > 30)) return go(i - 1);
      return resume();
    }
    if (!D.ax && performance.now() - D.t < 280 && e && e.type === "pointerup") {
      const r = view.getBoundingClientRect();
      return e.clientX - r.left < r.width * 0.35 ? (i === 0 ? go(0) : go(i - 1)) : go(i + 1);
    }
    resume();
  };

  view.addEventListener("pointerup", end);
  view.addEventListener("pointercancel", end);
  const tuWheel = wheelStepper(dir => go(i + dir));
  view.addEventListener("wheel", e => tuWheel(e, () => !drag), { passive: false });
  const api = s.close;

  s.close = () => {
    clearTimeout(timer);
    api();
  };

  return s;
}

function maybeTutorial() {
  if (!S.loaded || UI.signedOut || $("#auth")) return;
  const key = S.mode === "supabase" ? (SB_USER && SB_USER.id) || "" : S.mode;
  if (!key || UI.tuKey === key) return;
  UI.tuKey = key;
  if (S.txs.length || S.cards.length || S.prev.length) return;

  const app =
    (window.matchMedia && matchMedia("(display-mode: standalone)").matches) || navigator.standalone ? "app" : "web";

  const seen = "flux.tutorial." + app + "." + key;
  if (lsGet(seen, false)) return;
  lsSet(seen, true);

  setTimeout(
    () => {
      if (!$("#auth") && !UI.signedOut) openTutorial(true);
    },
    Math.max(0, SPLASH_MIN - performance.now()) + 500
  );
}

let AUTH = "login";

function hideAuth() {
  const el = $("#auth");
  if (el) el.remove();
  $("#app").style.display = "";
  const f = $("#fab");
  if (f) placeFab();
}

function showAuth(mode, opt) {
  opt = opt || {};
  if (mode === "loading") return;
  hideSplash();
  AUTH = mode;
  closePanel();
  while (modals.length) modals[modals.length - 1].close();
  $("#app").style.display = "none";
  const fab = $("#fab");
  if (fab) fab.hidden = true;
  let el = $("#auth");

  if (!el) {
    el = document.createElement("div");
    el.id = "auth";
    el.className = "auth";
    document.body.appendChild(el);
    bindAuth(el);
  }

  const pw = (id, label, ac) =>
    `<div class="field"><label for="${id}">${label}</label><div class="input-wrap"><input class="input" id="${id}" type="password" autocomplete="${ac}"><button class="eye" type="button" data-eye="${id}" aria-label="mostrar senha">${I.eye}</button></div></div>`;

  const T = {
    login: [
      "entrar",
      "entre com seu e-mail e senha.",
      `<div class="field"><label for="au-e">e-mail</label><input class="input" id="au-e" type="email" autocomplete="email" inputmode="email"></div>${pw("au-p", "senha", "current-password")}
      <button class="btn primary block" data-au="login">entrar</button>
      <div class="auth-links"><button data-go="forgot">esqueci minha senha</button>${opt.back ? `<button data-back>voltar para o app</button>` : `<button data-go="signup">criar conta</button>`}</div>`
    ],
    signup: [
      "criar conta",
      "leva menos de um minuto.",
      `<div class="field"><label for="au-n">nome</label><input class="input" id="au-n" autocomplete="given-name"></div>
      <div class="field"><label for="au-e">e-mail</label><input class="input" id="au-e" type="email" autocomplete="email" inputmode="email"></div>${pw("au-p", "senha", "new-password")}${pw("au-p2", "confirmar senha", "new-password")}
      <button class="btn primary block" data-au="signup">criar conta</button>
      <div class="auth-links"><button data-go="login">já tenho conta</button></div>`
    ],
    forgot: [
      "esqueci minha senha",
      "enviamos um link para o seu e-mail para você criar uma senha nova.",
      `<div class="field"><label for="au-e">e-mail</label><input class="input" id="au-e" type="email" autocomplete="email" inputmode="email"></div>
      <button class="btn primary block" data-au="forgot">enviar link</button>
      <div class="auth-links"><button data-go="login">voltar para entrar</button></div>`
    ],
    newpass: [
      "nova senha",
      "escolha a senha nova da sua conta.",
      `${pw("au-p", "nova senha", "new-password")}${pw("au-p2", "confirmar senha", "new-password")}
      <button class="btn primary block" data-au="newpass">salvar senha</button>`
    ]
  }[mode];

  el.innerHTML = `<form class="auth-card" novalidate>${logoSVG(64, true)}<h2>${T[0]}</h2>${T[1] ? `<p class="muted">${T[1]}</p>` : ""}${T[2]}<p class="auth-msg" id="au-msg" role="alert"></p><button class="auth-aj" type="button" data-ajuda>precisa de ajuda? <b>fale conosco</b></button></form>`;

  if (opt.email) {
    const e = $("#au-e", el);
    if (e) {
      e.value = opt.email;
      const p = $("#au-p", el);
      setTimeout(() => p && p.focus(), 60);
    }
  }
}

function bindAuth(el) {
  el.addEventListener("submit", e => {
    e.preventDefault();
    const b = $("[data-au]", el);
    if (b) b.click();
  });

  el.addEventListener("click", async e => {
    const eye = e.target.closest("[data-eye]");
    if (eye) {
      e.preventDefault();
      const i = $("#" + eye.dataset.eye, el);
      const show = i.type === "password";
      i.type = show ? "text" : "password";
      MV.an(i, [{ color: "transparent" }, { color: getComputedStyle(i).color }], 150);
      MV.icon(eye, show ? I.eyeOff : I.eye);
      eye.setAttribute("aria-label", show ? "esconder senha" : "mostrar senha");
      return;
    }
    const back = e.target.closest("[data-back]");
    if (back) {
      e.preventDefault();
      hideAuth();
      render();
      return;
    }
    if (e.target.closest("[data-ajuda]")) {
      const m = $("#au-msg", el);
      contatoJanela(m.dataset.erro ? m.textContent : "", ($("#au-e", el)?.value || "").trim());
      return;
    }
    const go = e.target.closest("[data-go]");
    if (go) {
      e.preventDefault();
      showAuth(go.dataset.go);
      return;
    }
    const b = e.target.closest("[data-au]");
    if (!b) return;
    e.preventDefault();
    const msg = (t, bom) => {
      const m = $("#au-msg", el);
      m.textContent = t;
      m.dataset.erro = t && !bom ? "1" : "";
    };
    const email = ($("#au-e", el)?.value || "").trim(),
      pass = $("#au-p", el)?.value || "",
      pass2 = $("#au-p2", el)?.value || "";
    const mode = b.dataset.au;
    if (mode !== "newpass" && !/^\S+@\S+\.\S+$/.test(email)) return msg("verifique o e-mail");
    if ((mode === "login" || mode === "signup" || mode === "newpass") && pass.length < 6)
      return msg("a senha precisa ter pelo menos 6 caracteres");
    if ((mode === "signup" || mode === "newpass") && pass !== pass2) return msg("as senhas não são iguais");
    b.disabled = true;
    msg("");
    try {
      if (mode === "login") {
        const { error } = await SB.auth.signInWithPassword({ email, password: pass });
        if (error) throw error;
      }
      if (mode === "signup") {
        const { data, error } = await SB.auth.signUp({
          email,
          password: pass,
          options: {
            data: { nome: ($("#au-n", el).value || "").trim() },
            emailRedirectTo: DESTINO()
          }
        });
        if (error) throw error;
        if (data.user && Array.isArray(data.user.identities) && !data.user.identities.length) {
          showHasAccount(email);
          return;
        }
        if (!data.session) {
          showAuth("login", { email });
          confirmaJanela(email, pass, true);
        }
      }
      if (mode === "forgot") {
        const { error } = await SB.auth.resetPasswordForEmail(email, { redirectTo: location.href.split("#")[0] });
        if (error) throw error;
        msg("se esse e-mail tiver conta no FLUX, você vai receber um link para criar a senha nova. olhe também o spam.", true);
      }
      if (mode === "newpass") {
        const { error } = await SB.auth.updateUser({ password: pass });
        if (error) throw error;
        msg("senha salva. entrando…", true);
        setTimeout(() => location.replace(location.href.split("#")[0]), 800);
      }
    } catch (err) {
      console.warn(err);
      const m = String(err.message || "");
      if (/not confirmed/i.test(m)) {
        confirmaJanela(email, pass);
        $("[data-de-novo]").disabled = false;
        $("[data-de-novo]").click();
        return;
      }
      if (mode === "signup" && /after \d+ seconds/i.test(m)) return confirmaJanela(email, pass, true);
      msg(
        navigator.onLine === false || /fetch|network/i.test(m)
          ? "sem internet. conecte e tente de novo."
          : /invalid login/i.test(m)
            ? "e-mail ou senha errados. cada app tem a própria conta: se você ainda não tem uma no FLUX, toque em criar conta."
            : /already registered/i.test(m)
              ? "esse e-mail já tem conta. é só entrar."
              : /invalid.*email|email.*invalid/i.test(m)
                ? "esse e-mail não existe ou está escrito errado. confira e tente de novo."
                : /email rate limit/i.test(m)
                  ? "muita gente criou conta agora há pouco. tente de novo em uma hora ou fale conosco."
                  : /rate|seconds|too many/i.test(m)
                    ? "muitas tentativas. espere um minuto e tente de novo."
                    : /same|different from the old/i.test(m)
                      ? "a senha nova precisa ser diferente da atual."
                      : /weak|at least/i.test(m)
                        ? "senha muito fraca. use pelo menos 6 caracteres, com letras e números."
                        : /session|jwt|token|expired/i.test(m)
                          ? "esse link venceu. peça outro em esqueci minha senha."
                          : "algo deu errado do nosso lado. tente de novo ou fale conosco."
      );
    } finally {
      const bb = $("[data-au]", el);
      if (bb) bb.disabled = false;
    }
  });
}

const MAIL_IC = d => `<div class="mail-ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${d}</svg></div>`;
const MAIL_ENV = '<rect x="3" y="5" width="18" height="14" rx="3"/><path d="m4 7 8 6 8-6"/>';

function mailCaixa(html) {
  const ov = document.createElement("div");
  ov.className = "mail-ov";
  ov.innerHTML = `<div class="mail-box" role="dialog" aria-modal="true" aria-labelledby="mail-t">${html}</div>`;
  const fechar = depois => {
    if (ov.classList.contains("out")) return;
    ov.classList.add("out");
    document.removeEventListener("keydown", tecla, true);
    setTimeout(() => {
      ov.remove();
      if (depois) depois();
    }, 200);
  };
  const tecla = e => {
    if (e.key !== "Escape" || ov !== [...document.querySelectorAll(".mail-ov")].pop()) return;
    e.preventDefault();
    e.stopPropagation();
    fechar();
  };
  document.addEventListener("keydown", tecla, true);
  document.body.appendChild(ov);
  return { ov, q: s => ov.querySelector(s), fechar };
}

function confirmaJanela(email, senha, nova) {
  const j = mailCaixa(`${MAIL_IC(MAIL_ENV)}
    <h2 id="mail-t">confirme seu e-mail</h2>
    <p>${nova ? "falta só um passo. você vai receber um e-mail em" : "falta confirmar sua conta. você vai receber um e-mail em"}<span class="mail-to">${esc(email)}</span>toque no botão que está nele e pronto: sua conta abre sozinha.</p>
    <div class="mail-f">
      <p class="mail-msg" role="alert"></p>
      <button class="btn primary block" type="button" data-ja>já confirmei</button>
    </div>
    <p class="mail-tip">não chegou? espere um minuto e olhe também o spam ou lixo eletrônico.</p>
    <div class="mail-lk"><button type="button" data-de-novo></button><button type="button" data-ajuda>fale conosco</button></div>
    <button class="mail-sair" type="button" data-sair>usar outro e-mail</button>`);
  const novo = j.q("[data-de-novo]"),
    ja = j.q("[data-ja]");
  const msg = (t, bom) => {
    j.q(".mail-msg").textContent = t;
    j.q(".mail-msg").classList.toggle("ok", !!bom);
  };
  const semNet = m => navigator.onLine === false || /fetch|network/i.test(m);
  let falta = 60,
    passou = 0,
    vendo = false;
  const conta = () => {
    novo.disabled = falta > 0;
    novo.textContent = falta > 0 ? `reenviar em ${falta}s` : "reenviar e-mail";
  };
  const tenta = async toque => {
    if (vendo || !j.ov.isConnected) return;
    vendo = true;
    if (toque) {
      ja.disabled = true;
      msg("");
    }
    try {
      const { error } = await SB.auth.signInWithPassword({ email, password: senha });
      if (error) throw error;
      j.fechar();
    } catch (err) {
      const m = String(err.message);
      if (toque)
        msg(
          semNet(m)
            ? "sem internet. conecte e tente de novo."
            : /not confirmed/i.test(m)
              ? "ainda falta confirmar. abra o e-mail e toque no botão que está nele."
              : /rate|too many|seconds/i.test(m)
                ? "muitas tentativas. espere um minuto e tente de novo."
                : "não deu para entrar agora. tente de novo ou fale conosco."
        );
    } finally {
      vendo = false;
      ja.disabled = false;
    }
  };
  const volta = () => document.visibilityState === "visible" && tenta();
  document.addEventListener("visibilitychange", volta);
  const relogio = setInterval(() => {
    if (!j.ov.isConnected) {
      clearInterval(relogio);
      document.removeEventListener("visibilitychange", volta);
      return;
    }
    passou++;
    if (passou % 15 === 0 && passou <= 900) volta();
    if (falta > 0) {
      falta--;
      conta();
    }
  }, 1000);
  conta();
  ja.onclick = () => tenta(true);
  novo.onclick = async () => {
    falta = 60;
    conta();
    msg("");
    try {
      const { error } = await SB.auth.resend({ type: "signup", email, options: { emailRedirectTo: DESTINO() } });
      if (error) throw error;
      msg("mandamos outro e-mail. use sempre o último.", true);
    } catch (err) {
      console.warn(err);
      const m = String(err.message);
      falta = +(/after (\d+) seconds/i.exec(m) || [0, 0])[1];
      conta();
      msg(
        semNet(m)
          ? "sem internet. conecte e tente de novo."
          : falta
            ? "acabamos de mandar um e-mail. espere um pouco antes de pedir outro."
            : "não deu para mandar o e-mail agora. tente mais tarde ou fale conosco."
      );
    }
  };
  j.q("[data-ajuda]").onclick = () => contatoJanela(j.q(".mail-msg:not(.ok)")?.textContent || "e-mail de confirmação", email);
  j.q("[data-sair]").onclick = () => j.fechar();
}

function mailTela(html) {
  const s = openScreen({ title: "fale conosco", body: `<div class="mail-tela">${html}</div>` });
  return { ov: s.el, q: x => $(x, s.el), fechar: () => s.close() };
}

function contatoJanela(erro, email, tela) {
  let tipo = erro ? "problema" : "duvida";
  const TIPOS = [
    ["duvida", "dúvida"],
    ["problema", "problema"],
    ["sugestao", "sugestão"]
  ];
  const j = (tela ? mailTela : mailCaixa)(`${tela ? "" : `<h2 id="mail-t">fale conosco</h2>`}
    <p>escreva sua mensagem. a resposta chega no seu e-mail.</p>
    <form class="mail-f" novalidate>
      <div class="mail-tp" role="radiogroup" aria-label="assunto">${TIPOS.map(([k, t]) => `<button type="button" role="radio" aria-checked="${k === tipo}" class="${k === tipo ? "on" : ""}" data-tipo="${k}">${t}</button>`).join("")}</div>
      <label>seu e-mail<input name="email" type="email" inputmode="email" autocomplete="email" autocapitalize="off" spellcheck="false" maxlength="200" value="${esc(email || (SB_USER && SB_USER.email) || "")}"></label>
      <label>mensagem<textarea name="mensagem" rows="4" maxlength="3000"></textarea></label>
      ${erro ? `<p class="mail-tip">o erro que apareceu na tela vai junto.</p>` : ""}
      <p class="mail-msg" role="alert"></p>
      <button class="btn primary block" type="submit">enviar</button>
    </form>
    ${tela ? "" : `<button class="mail-sair" type="button" data-sair>voltar</button>`}`);
  if (!tela) j.ov.classList.add("mail-cheia");
  const f = j.q("form"),
    ok = j.q("[type=submit]");
  const msg = t => {
    j.q(".mail-msg").textContent = t;
  };
  f.addEventListener("input", () => msg(""));
  f.addEventListener("click", e => {
    const b = e.target.closest("[data-tipo]");
    if (!b) return;
    tipo = b.dataset.tipo;
    f.querySelectorAll("[data-tipo]").forEach(x => {
      x.classList.toggle("on", x === b);
      x.setAttribute("aria-checked", x === b);
    });
  });
  f.addEventListener("submit", async e => {
    e.preventDefault();
    const de = f.email.value.trim(),
      mensagem = f.mensagem.value.trim();
    if (!/^\S+@\S+\.\S+$/.test(de)) return msg("confira o e-mail.");
    if (!mensagem) return msg("escreva a mensagem.");
    ok.disabled = true;
    msg("");
    try {
      const r = await fetch(SUPABASE_URL + "/functions/v1/contato", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ app: "flux", tipo, email: de, mensagem, erro, aparelho: navigator.userAgent })
      });
      if (!r.ok) throw r.status;
      const cx = j.q(".mail-box, .mail-tela");
      cx.classList.add("fim");
      cx.innerHTML = `${MAIL_IC('<path d="M5 12.5l4.5 4.5L19 7.5"/>')}<h2 id="mail-t">mensagem enviada</h2><p>a resposta vai chegar em<span class="mail-to">${esc(de)}</span></p><button class="btn primary block" type="button">pronto</button>`;
      cx.querySelector("button").onclick = () => j.fechar();
      cx.querySelector("button").focus();
    } catch (err) {
      console.warn(err);
      ok.disabled = false;
      msg(
        err === 429
          ? "você já mandou várias mensagens. tente de novo mais tarde."
          : err === 400
            ? "confira o e-mail e a mensagem."
            : navigator.onLine === false
              ? "sem internet. conecte e tente de novo."
              : "não deu para enviar agora. tente de novo em alguns minutos."
      );
    }
  });
  if (!tela) j.q("[data-sair]").onclick = () => j.fechar();
  setTimeout(() => (f.email.value ? f.mensagem : f.email).focus(), 60);
}

function showHasAccount(email) {
  const old = $(".mail-ov");
  if (old) old.remove();
  const ov = document.createElement("div");
  ov.className = "mail-ov";

  ov.innerHTML = `<div class="mail-box" role="dialog" aria-modal="true" aria-labelledby="has-t">
    <div class="mail-ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="4"/><path d="M4 20c1.5-3.5 4.5-5 8-5s6.5 1.5 8 5"/></svg></div>
    <h2 id="has-t">esse e-mail já tem conta</h2>
    <p>já existe uma conta com<span class="mail-to">${esc(email)}</span>entre com a sua senha para continuar.</p>
    <button class="btn primary block" type="button" data-has="login">entrar</button>
    <button class="mail-alt" type="button" data-has="forgot">esqueci minha senha</button>
  </div>`;

  document.body.appendChild(ov);

  const close = then => {
    if (ov.classList.contains("out")) return;
    ov.classList.add("out");
    document.removeEventListener("keydown", onKey, true);
    setTimeout(() => {
      ov.remove();
      if (then === "login") showAuth("login", { email });
      else if (then === "forgot") {
        showAuth("forgot");
        const e = $("#au-e");
        if (e) {
          e.value = email;
          e.focus();
        }
      } else {
        const e = $("#au-e");
        if (e) e.focus();
      }
    }, 200);
  };

  const onKey = e => {
    if (e.key === "Escape" || e.key === "Enter") {
      e.preventDefault();
      e.stopPropagation();
      close(e.key === "Enter" ? "login" : null);
    }
  };

  document.addEventListener("keydown", onKey, true);

  ov.addEventListener("click", e => {
    const b = e.target.closest("[data-has]");
    if (b) close(b.dataset.has);
  });

  setTimeout(() => $('[data-has="login"]', ov)?.focus(), 60);
}

function renderSignedOut() {
  $("#app").style.display = "none";
  let el = $("#signed");

  if (!el) {
    el = document.createElement("div");
    el.id = "signed";
    el.className = "full-screen";
    el.style.background = "var(--bg)";
    document.body.appendChild(el);
  }

  const del = UI.signedOut === "deleted";

  el.innerHTML = `${logoSVG(64, true)}
    <h2 style="margin:0;font-size:24px">${del ? "sua conta foi apagada" : "você saiu da sua conta"}</h2>
    <p class="muted" style="margin:0;max-width:34ch">${del ? "tudo foi apagado. se quiser, dá para começar do zero agora." : "até logo! seus dados continuam salvos."}</p>
    <button class="btn primary" id="relog">${del ? "começar do zero" : "entrar de novo"}</button>`;

  $("#relog").onclick = () => {
    if (del) {
      backend.putProfile({ ...DEFAULT_PROFILE });
      UI.tuKey = null;
    }
    UI.signedOut = false;
    el.remove();
    $("#app").style.display = "";
    UI.tab = "saldos";
    $("#view").dataset.tab = "";
    render();
  };
}

if ("ontouchstart" in window || navigator.maxTouchPoints > 0) {
  const stop = e => e.preventDefault();
  ["gesturestart", "gesturechange", "gestureend"].forEach(ev =>
    document.addEventListener(ev, stop, { passive: false })
  );
  document.addEventListener(
    "touchstart",
    e => {
      if (e.touches.length > 1) e.preventDefault();
    },
    { passive: false }
  );
  document.addEventListener(
    "touchmove",
    e => {
      if (e.touches.length > 1 || (e.scale && e.scale !== 1)) e.preventDefault();
    },
    { passive: false }
  );
  let lastTap = 0;
  document.addEventListener(
    "touchend",
    e => {
      const t = Date.now();

      if (t - lastTap < 350 && !e.target.closest("button,a,input,textarea,select,label,[role=button]"))
        e.preventDefault();

      lastTap = t;
    },
    { passive: false }
  );
  document.addEventListener("dblclick", stop, { passive: false });
}

(() => {
  let st = null;
  const CLICKABLE = "button,a[href],label,[role=button],[data-act],.frow,.sitem,.lrow,.row,.pop-item";

  document.addEventListener(
    "touchstart",
    e => {
      if (e.touches.length !== 1) {
        st = null;
        return;
      }
      const el = e.target.closest(CLICKABLE);
      st =
        el && !e.target.closest("input,textarea,.m-cell[data-t]")
          ? { el, x: e.touches[0].clientX, y: e.touches[0].clientY, t: Date.now(), moved: false }
          : null;
    },
    { passive: true }
  );

  document.addEventListener(
    "touchmove",
    e => {
      if (st && Math.hypot(e.touches[0].clientX - st.x, e.touches[0].clientY - st.y) > 10) st.moved = true;
    },
    { passive: true }
  );

  document.addEventListener(
    "touchend",
    e => {
      const s = st;
      st = null;
      if (!s || s.moved || Date.now() - s.t < 450) return;
      if (!s.el.isConnected || s.el.disabled) return;
      e.preventDefault();
      s.el.click();
    },
    { passive: false }
  );

  document.addEventListener("contextmenu", e => {
    if (!e.target.closest("input,textarea")) e.preventDefault();
  });

  document.addEventListener("selectstart", e => {
    if (!e.target.closest || !e.target.closest("input,textarea")) e.preventDefault();
  });
})();

function bsGoTo(g) {
  if (!g) return;
  if (g.calc) return openCalcScreen(g.calc, NOW.getFullYear());
  if (g.item) return openPanel(g.item.date);
  if (g.month) return openMonthScreen(CUR, g.month);
  if (g.day) return goToDay(g.day);

  if (g.tab) {
    if (g.tab === "totais") UI.tMonth = CUR;
    return goTab(g.tab);
  }
}

function goToDay(ds) {
  UI.tMonth = miOf(parse(ds));
  UI.flash = { d: ds, t: null, scroll: true };
  goTab("saldos");
}

function bsDate(q) {
  const ok = d => (d && !isNaN(d) && ymd(d) >= miFirst(MIN_MI) && ymd(d) <= miLast(MAX_MI) ? ymd(d) : null);
  let m = q.match(/(^|\s)(hoje|ontem|anteontem|amanh[ãa])(?=\s|$)/i);

  if (m) {
    const n = { hoje: 0, ontem: -1, anteontem: -2 }[bsNorm(m[2])] ?? 1;
    return { q: q.replace(m[0], " "), date: ymd(addDays(NOW, n)) };
  }

  m = q.match(/(^|\s)dia\s+(\d{1,2})(?=\s|$)/i);

  if (m) {
    const d = +m[2],
      y = NOW.getFullYear(),
      mo = NOW.getMonth();
    if (d < 1 || d > dim(y, mo)) return null;
    return { q: q.replace(m[0], " "), date: ok(new Date(y, mo, d)) };
  }

  m = q.match(/(^|\s)(\d{1,2})\/(\d{1,2})(?:\/(\d{2}|\d{4}))?(?=\s|$)/);

  if (m) {
    const d = +m[2],
      mo = +m[3] - 1,
      y = m[4] ? (m[4].length === 2 ? 2000 + +m[4] : +m[4]) : NOW.getFullYear();
    if (mo < 0 || mo > 11 || d < 1 || d > dim(y, mo)) return null;
    return { q: q.replace(m[0], " "), date: ok(new Date(y, mo, d)) };
  }

  return { q, date: TODAY };
}

const bsDateTxt = ds =>
  ds === TODAY ? "hoje" : ds === ymd(addDays(NOW, -1)) ? "ontem" : ds === ymd(addDays(NOW, 1)) ? "amanhã" : ddmm(ds);

function bsQuick() {
  const bd = bsDate((UI.bsQ || "").trim());
  if (!bd || !bd.date) return null;
  const q = bd.q.replace(/\s+/g, " ").trim();
  const mm = q.match(/^(.*?)\s*(?:r\$\s*)?(\d{1,3}(?:\.\d{3})+(?:,\d{1,2})?|\d+(?:,\d{1,2})?)$/i);
  if (!mm) return null;
  const value = r2(parseFloat(mm[2].replace(/\./g, "").replace(",", ".")));
  if (!(value > 0)) return null;

  const desc = mm[1].trim(),
    key = bsNorm(desc);

  let ref = null;

  if (key)
    for (const t of S.txs) if (bsNorm(t.desc) === key && (!ref || (t.createdAt || 0) >= (ref.createdAt || 0))) ref = t;

  const type = UI.bsQT || (ref ? ref.type : "diario");
  const cardId = type === "cartao" ? (ref && ref.type === "cartao" && ref.cardId) || defCardId() : "";
  return { desc, value, type, cardId, date: bd.date };
}

function bsQuickHTML(k) {
  const card = k.type === "cartao" && cardName(k.cardId) ? `, ${esc(cardName(k.cardId))}` : "";

  return `<h2 class="section-title bs-sec">lançar</h2><div class="lrows"><div class="lrow px-quick">
    <span class="lrow-top"><button class="pq-type" data-bsqtype aria-haspopup="menu" aria-label="tipo: ${TYPES[k.type].label}. mudar">${ti(k.type, true)}</button><b class="ellip">${esc(k.desc || TYPES[k.type].label)}</b><span class="lrow-val num">${brl(k.value)}</span></span>
    <span class="lrow-sub"><span>${bsDateTxt(k.date)}, ${TYPES[k.type].label}${card}</span><button class="pq-add btn-t-${k.type}" data-bsqadd>lançar</button></span></div></div>`;
}

async function bsQuickAdd(btn) {
  const k = bsQuick();
  if (!k) return;

  if (k.type === "cartao" && !(k.cardId && cardName(k.cardId))) {
    cardSheet("", id => {
      UI.bsQCard = id;
      bsQuickSave({ ...k, cardId: id }, btn);
    });
    return;
  }

  bsQuickSave(k, btn);
}

async function bsQuickSave(k, btn) {
  const id = uid("t");
  const row = btn && btn.closest(".px-quick");
  if (row) row.classList.add("pq-done");
  await new Promise(r => setTimeout(r, row ? 380 : 0));
  UI.bsQ = "";
  UI.bsQT = null;
  const i = $("#bs-q");
  if (i) i.value = "";

  await saveTx(id, {
    type: k.type,
    desc: k.desc || TYPES[k.type].label,
    value: k.value,
    date: k.date,
    rep: "none",
    until: "forever",
    count: 2,
    installments: 2,
    tags: [],
    cardId: k.type === "cartao" ? k.cardId : "",
    skip: [],
    endBefore: null,
    mday: "same",
    nth: null,
    aday: null,
    createdAt: Date.now()
  });

  updateBusca();
  undoPill("movimentação lançada", () => delTx(id));
}

function pxTrail(ds, t) {
  if (PANEL.open || !["saldos", "horizonte"].includes(UI.tab)) return;
  if (isMobile() && UI.tab === "saldos") UI.tMonth = miOf(parse(ds));
  UI.flash = { d: ds, t, scroll: true };
}

function pxApplyFlash() {
  const f = UI.flash;
  if (!f) return;
  UI.flash = null;
  const v = $("#view");

  requestAnimationFrame(() =>
    requestAnimationFrame(() => {
      const live = el => !el.closest(".m-nb") && !el.closest(".pane:not(.cur)");
      const els = $$(
        `[data-act="saldo"][data-d="${f.d}"]${f.t ? `, [data-act="cell"][data-d="${f.d}"][data-t="${f.t}"]` : ""}`,
        v
      ).filter(live);
      if (!els.length) return;
      if (f.scroll && isMobile()) {
        const sc = $(".page", v),
          r = els[0].getBoundingClientRect(),
          b = sc && sc.getBoundingClientRect();
        if (sc && (r.top < b.top + 80 || r.bottom > b.bottom - 120)) {
          const top = sc.scrollTop + r.top - b.top - b.height / 2 + r.height / 2,
            far = Math.abs(top - sc.scrollTop) > sc.clientHeight * 1.5;
          if (far) sc.scrollTop = top;
          else sc.scrollTo({ top, behavior: "smooth" });
        }
      }
    })
  );
}

const offNow = () => S.mode === "supabase" && (!isOnline() || NET.offline || NET.relogin);

async function deleteUndo(tx, date) {
  const old = JSON.parse(JSON.stringify(tx));
  const restore = () => saveTx(old.id, stripId(old));

  if ((tx.rep || "none") === "none") {
    await delTx(tx.id);
    afterDelete();
    undoPill("movimentação apagada", restore, offNow());
    return;
  }

  const nd = nextOccDate(tx, date);
  const s = await chooseDelScope(!!nd, tx, date);
  if (!s) return;
  const first = occInfo(tx, date)?.n === 1;

  if (s === "all" || (s === "from" && first)) await delTx(tx.id);
  else if (s === "one") await saveTx(tx.id, { ...stripId(tx), skip: [...(tx.skip || []), date] });
  else if (s === "from") await saveTx(tx.id, { ...stripId(tx), endBefore: date });

  afterDelete();
  undoPill(s === "one" ? "repetição apagada" : "repetições apagadas", restore, offNow());
}

let UNDO_T = null;

const CLOUD_OFF =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m2 2 20 20"/><path d="M5.8 5.8A7 7 0 0 0 9 19h8.5a4.5 4.5 0 0 0 1.3-.2"/><path d="M21.5 16.5A4.5 4.5 0 0 0 17.5 10h-1.8A7 7 0 0 0 10 5.1"/></svg>';

const UNDO_ICO =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M9 14L4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/></svg>';

const UNDO_MS = 3000;

function undoPill(msg, fn, cloud) {
  let el = $("#px-undo");
  if (el) el.remove();
  clearTimeout(UNDO_T);
  el = document.createElement("div");
  el.id = "px-undo";
  el.setAttribute("role", "status");

  const R = 9,
    C = 2 * Math.PI * R;

  el.innerHTML = `<svg class="ur" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="${R}" class="ur-b"/><circle cx="12" cy="12" r="${R}" class="ur-f" stroke-dasharray="${C} ${C}"/></svg><span class="ut ellip">${esc(msg)}</span>${cloud ? `<span class="uc" aria-label="sem internet">${CLOUD_OFF}</span>` : ""}<button class="ub">desfazer</button>`;
  document.body.appendChild(el);
  const nav = $("#bottom-nav");

  if (isMobile() && nav && nav.offsetHeight)
    el.style.bottom = Math.round(innerHeight - nav.getBoundingClientRect().top + 10) + "px";

  const f = $(".ur-f", el);

  requestAnimationFrame(() =>
    requestAnimationFrame(() => {
      f.style.transition = `stroke-dashoffset ${UNDO_MS}ms linear`;
      f.style.strokeDashoffset = C;
    })
  );

  const hide = () => {
    clearTimeout(UNDO_T);
    el.classList.add("out");
    setTimeout(() => el.remove(), 300);
  };

  $(".ub", el).onclick = async () => {
    hide();
    await fn();
  };

  UNDO_T = setTimeout(hide, UNDO_MS);
}

const DU = (...p) => `<svg viewBox="0 0 24 24" class="duo" aria-hidden="true">${p.join("")}</svg>`;
const Lf = d => `<path class="L" d="${d}"/>`;
const Sf = d => `<path class="S" d="${d}"/>`;

const Ls = (d, w = 2.6) =>
  `<path class="Lk" d="${d}" fill="none" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;

const Ss = (d, w = 2.6) =>
  `<path class="Sk" d="${d}" fill="none" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;

const TL = pts =>
  `<path class="L Lk" d="M${pts.map(p => p.join(" ")).join("L")}Z" stroke-width="1.6" stroke-linejoin="round"/>`;

const TS = pts =>
  `<path class="S Sk" d="M${pts.map(p => p.join(" ")).join("L")}Z" stroke-width="1.6" stroke-linejoin="round"/>`;

const RR = (x, y, w, h, r) =>
  `M${x + r} ${y}H${x + w - r}A${r} ${r} 0 0 1 ${x + w} ${y + r}V${y + h - r}A${r} ${r} 0 0 1 ${x + w - r} ${y + h}H${x + r}A${r} ${r} 0 0 1 ${x} ${y + h - r}V${y + r}A${r} ${r} 0 0 1 ${x + r} ${y}Z`;

const CI = (cx, cy, r) => `M${cx - r} ${cy}A${r} ${r} 0 1 0 ${cx + r} ${cy}A${r} ${r} 0 1 0 ${cx - r} ${cy}Z`;

const DIARIO = DU(
  Ls("M8.5 5.5v8.5"),
  TL([
    [4.5, 14],
    [12.5, 14],
    [8.5, 19]
  ]),
  Ss("M15.5 18.5V10"),
  TS([
    [11.5, 10],
    [19.5, 10],
    [15.5, 5]
  ])
);

const DI = {
  entrada: DU(
    TL([
      [5, 6],
      [19, 6],
      [12, 12]
    ]),
    Ss("M6.03 11.89L12 17.0 17.97 11.89", 2.8)
  ),
  saida: DU(
    TL([
      [5, 18],
      [19, 18],
      [12, 12]
    ]),
    Ss("M6.03 12.11L12 7.0 17.97 12.11", 2.8)
  ),
  diario: DIARIO,
  previsao: DIARIO.replace('class="duo"', 'class="duo prevg"'),
  contato: DU(Lf(RR(2.5, 5, 19, 14, 3.5)), Ss("M6 9.5l6 4.2 6-4.2")),
  instalar: DU(Lf(RR(3, 3, 18, 18, 5.5)), Ss("M12 8v8M8 12h8", 2.8)),
  ia: DU(
    Lf("M6.5 3h11A3.5 3.5 0 0 1 21 6.5v7a3.5 3.5 0 0 1-3.5 3.5H11l-5 4v-4h.5A3.5 3.5 0 0 1 3 13.5v-7A3.5 3.5 0 0 1 6.5 3z"),
    Sf("M12 5.2l1.15 3.1 3.1 1.15-3.1 1.15L12 13.7l-1.15-3.1-3.1-1.15 3.1-1.15z")
  ),
  cartao: DU(Lf(RR(2.5, 5, 19, 14, 4)), Sf("M21.5 9.5h-4.25a2.75 2.75 0 0 0 0 5.5h4.25z"), Ss("M6.5 9h3.5", 2.2)),
  economia: DU(
    Lf("M3 13.5h18v3A3.5 3.5 0 0 1 17.5 20h-11A3.5 3.5 0 0 1 3 16.5z"),
    Ss("M12 3.5v5.5"),
    TS([
      [8.4, 9],
      [15.6, 9],
      [12, 13.4]
    ])
  ),
  saldos: DU(
    ...[4, 10, 16].map(y => Sf(RR(3, y, 4.5, 4.5, 1.6))),
    ...[4, 10, 16].map(y => Lf(RR(9.5, y, 11.5, 4.5, 2.25)))
  ),
  buscar: DU(Lf(CI(10.5, 10.5, 7)), Ss("M15.8 15.8l4.7 4.7", 3)),
  totais: DU(Lf(RR(3, 11, 4.5, 9.5, 2.25)), Lf(RR(15.5, 8, 4.5, 12.5, 2.25)), Sf(RR(9.5, 3.5, 4.5, 17, 2.25))),
  menu: DU(Sf(RR(3, 3, 8, 8, 2.6)), Lf(RR(13, 3, 8, 8, 2.6)), Lf(RR(3, 13, 8, 8, 2.6)), Lf(RR(13, 13, 8, 8, 2.6))),
  perfil: DU(Lf("M4.5 20.5c0-4.2 3.4-7 7.5-7s7.5 2.8 7.5 7z"), Sf(CI(12, 7.5, 4))),
  aparencia: DU(Lf(CI(12, 12, 9)), Sf("M12 3a9 9 0 0 1 0 18z")),
  ajuda: DU(
    Lf(CI(12, 12, 9.5)),
    Ss("M9.4 9.3a2.7 2.7 0 1 1 3.7 2.5c-.7.3-1.1.9-1.1 1.6v.4", 2.4),
    Sf(CI(12, 17.2, 1.4))
  ),
  sair: DU(
    Lf("M5 3.5h6v17H5A2 2 0 0 1 3 18.5v-13A2 2 0 0 1 5 3.5z"),
    Ss("M10 12h6.5"),
    TS([
      [16.2, 8.4],
      [16.2, 15.6],
      [21, 12]
    ])
  ),
  saldo: DU(Lf(RR(2.5, 5, 19, 14, 4)), Sf("M21.5 9.5h-4.25a2.75 2.75 0 0 0 0 5.5h4.25z"), Ss("M6.5 9h3.5", 2.2)),
  aviso: DU(
    Lf("M10.2 4.2a2.1 2.1 0 0 1 3.6 0l7.6 13.2a2.1 2.1 0 0 1-1.8 3.1H4.4a2.1 2.1 0 0 1-1.8-3.1z"),
    Ss("M12 9.5v4", 2.6),
    Sf(CI(12, 17, 1.4))
  ),
  sobe: DU(
    Ls("M4 20h16", 2.6),
    Ss("M4 16l5-5 3.5 3.5 3.5-3.5"),
    TS([
      [14, 6.5],
      [20, 6.5],
      [20, 12.5]
    ])
  ),
  desce: DU(
    Ls("M4 20h16", 2.6),
    Ss("M4 6l5 5 3.5-3.5 3.5 3.5"),
    TS([
      [14, 15.5],
      [20, 15.5],
      [20, 9.5]
    ])
  ),
  recibo: DU(
    Lf("M6 2.5h12a1.5 1.5 0 0 1 1.5 1.5v17l-2.5-1.6-2.5 1.6-2.5-1.6-2.5 1.6-2.5-1.6L4.5 21V4A1.5 1.5 0 0 1 6 2.5z"),
    Ss("M8.5 8h7M8.5 12.5h7", 2.4)
  ),
  descricao: DU(Lf("M15.2 4.3a2.4 2.4 0 0 1 3.4 3.4L8 18.3 3.5 19.5 4.7 15z"), Ss("M13 20h7.5", 2.6)),
  data: DU(Lf(RR(3, 5, 18, 15.5, 4)), Ss("M3.5 10h17M8 3v4M16 3v4", 2.4)),
  repete: DU(
    Ss("M4.5 11.5v-1A3.5 3.5 0 0 1 8 7h7.5"),
    TS([
      [15, 3.6],
      [15, 10.4],
      [19.6, 7]
    ]),
    Ls("M19.5 12.5v1A3.5 3.5 0 0 1 16 17H8.5"),
    TL([
      [9, 13.6],
      [9, 20.4],
      [4.4, 17]
    ])
  )
};

GLYPH.all = DU(
  Lf("M12 13.2 3.6 9.1a.8.8 0 0 1 0-1.4L11.3 3.9a1.6 1.6 0 0 1 1.4 0l7.7 3.8a.8.8 0 0 1 0 1.4z"),
  Ss("M4 12.6l8 4 8-4M4 16.6l8 4 8-4", 2.2)
);

Object.assign(GLYPH, {
  entrada: DI.entrada,
  saida: DI.saida,
  diario: DI.diario,
  economia: DI.economia,
  cartao: DI.cartao
});

ti = function (type, lg) {
  const c = "ti ti-" + type + (lg ? " lg" : "");
  const lbl = type === "prev" ? "previsão de diário" : type === "all" ? "todas" : TYPES[type].label;
  const inner = type === "prev" ? DI.previsao : GLYPH[type];
  return `<span class="${c}" role="img" aria-label="${lbl}">${inner}</span>`;
};

Object.assign(I, {
  horizonte: DI.sobe,
  saldos: DI.saldos,
  buscar: DI.buscar,
  totais: DI.totais,
  menu: DI.menu,
  user: DI.perfil,
  card: DI.cartao,
  help: DI.ajuda,
  out: DI.sair,
  cal: DI.data
});

SI.moon = DI.aparencia;

Object.assign(BI, {
  wallet: DI.saldo,
  warn: DI.aviso,
  up: DI.sobe,
  down: DI.desce,
  receipt: DI.recibo,
  guardar: DI.economia,
  inc: DI.entrada
});

if ("serviceWorker" in navigator && /^https?:$/.test(location.protocol) && !(window.claude && window.claude.use)) {
  window.addEventListener("load", () => navigator.serviceWorker.register("sw.js").catch(e => console.warn(e)));
  (() => {
    const sw = navigator.serviceWorker;

    let minha = null,
      nova = false;

    const visivel = sel => [...document.querySelectorAll(sel)].some(x => x.getClientRects().length);

    const ocupado = () =>
      visivel('[role="dialog"], [aria-modal="true"], .full-screen, .mail-ov, .crop, .qk, .ovl') ||
      [...document.querySelectorAll("input:not([type=hidden]):not([type=checkbox]):not([type=radio]), textarea")].some(
        i => i.value && i.getClientRects().length
      ) ||
      !!(
        document.activeElement &&
        document.activeElement.matches &&
        document.activeElement.matches("input, textarea, select, [contenteditable]")
      );

    const aplica = () => {
      if (nova && !ocupado()) {
        try {
          sessionStorage.setItem("app.upd", "1");
        } catch {}
        location.reload();
      }
    };

    let mexeu = false;

    ["pointerdown", "keydown"].forEach(ev =>
      document.addEventListener(
        ev,
        () => {
          mexeu = true;
        },
        { capture: true, passive: true }
      )
    );

    sw.addEventListener("message", e => {
      const d = e.data || {};
      if (d.tipo !== "versao") return;
      if (!minha) minha = d.minha || d.guardada;
      if (d.nova && minha && d.nova !== minha) {
        nova = true;
        if (document.visibilityState === "hidden" || !mexeu) aplica();
      }
    });

    const checa = () => {
      if (navigator.onLine === false || !sw.controller) return;
      sw.controller.postMessage({ tipo: "versao" });
      sw.getRegistration()
        .then(r => r && r.update())
        .catch(() => {});
    };

    if (document.readyState === "complete") checa();
    else window.addEventListener("load", checa);

    window.addEventListener("online", checa);
    sw.addEventListener("controllerchange", () => setTimeout(checa, 500));

    document.addEventListener("visibilitychange", () => {
      if (nova) aplica();
      else if (document.visibilityState === "visible") {
        mexeu = false;
        checa();
      }
    });
  })();
}

function navMouse(A) {
  const fino = matchMedia("(hover:hover) and (pointer:fine)"),
    K = A.chave;
  let abertos = [],
    volta = [],
    frente = [],
    prof = A.prof(),
    aba = A.aba(),
    nosso = false,
    clique = null,
    feito = { t: -1e9, f: "" },
    armado = false,
    agenda = 0;
  const texto = el => (el.textContent || "").trim().slice(0, 80);
  const caminho = el => {
    const p = [];
    for (let n = el; n && n.parentElement && n !== document.body; n = n.parentElement) p.unshift([...n.parentElement.children].indexOf(n));
    return { el, p, tx: texto(el) };
  };
  const acha = c => {
    if (c.el.isConnected) return c.el;
    let n = document.body;
    for (const i of c.p) if (!(n = n.children[i])) return null;
    return texto(n) === c.tx ? n : null;
  };
  const sync = () => {
    agenda = 0;
    const d = A.prof(),
      t = A.aba();
    if (d > prof) {
      const c = clique && performance.now() - clique.t < 4000 ? clique.c : null;
      for (let i = prof; i < d; i++) abertos[i] = c;
      if (!nosso) frente = [];
    } else if (d < prof) {
      if (nosso) for (let i = prof - 1; i >= d; i--) if (abertos[i]) frente.push({ c: abertos[i] });
      abertos.length = d;
    }
    prof = d;
    if (t !== aba) {
      if (!nosso) {
        volta.push(aba);
        frente = [];
      }
      aba = t;
    }
  };
  const voltar = () => {
    sync();
    nosso = true;
    if (prof > 0) return A.voltar();
    if (!volta.length) return;
    frente.push({ aba });
    A.irAba(volta.pop());
  };
  const avancar = () => {
    sync();
    const x = frente.pop();
    if (!x) return;
    nosso = true;
    if (x.aba !== undefined) {
      volta.push(aba);
      return A.irAba(x.aba);
    }
    const el = acha(x.c);
    if (el) el.click();
  };
  const agir = (ir, f) => {
    const agora = performance.now();
    if (feito.f !== f && agora - feito.t < (feito.f === "g" ? 1500 : 700)) return;
    feito = { t: agora, f };
    ir ? avancar() : voltar();
  };
  const armar = () => {
    if (armado || !fino.matches) return;
    armado = true;
    const s = history.state;
    if (s && s[K] !== undefined) return;
    try {
      history.replaceState({ ...(s || {}), [K]: 0 }, "");
      history.pushState({ [K]: 1 }, "");
      history.pushState({ [K]: 2 }, "");
      history.back();
    } catch (e) {}
  };
  document.addEventListener(
    "click",
    e => {
      if (e.target instanceof Element && e.target.isConnected) clique = { c: caminho(e.target), t: performance.now() };
    },
    true
  );
  ["pointerdown", "mousedown", "pointerup", "mouseup", "auxclick"].forEach(n =>
    addEventListener(
      n,
      e => {
        if (e.button !== 3 && e.button !== 4) return;
        if (n[0] !== "p") e.preventDefault();
        e.stopImmediatePropagation();
        armar();
        if (n === "mouseup") agir(e.button === 4, "m");
      },
      true
    )
  );
  ["pointerdown", "keydown"].forEach(n =>
    addEventListener(
      n,
      e => {
        if (!e.isTrusted) return;
        nosso = false;
        armar();
      },
      true
    )
  );
  addEventListener("popstate", e => {
    const p = e.state && e.state[K];
    if (p !== 0 && p !== 2) return;
    history.go(p === 0 ? 1 : -1);
    agir(p === 2, "h");
  });
  let gesto = null;
  const rola = (el, dx) => {
    for (let n = el instanceof Element ? el : null; n && n !== document.documentElement; n = n.parentElement) {
      if (A.livre && n.matches(A.livre)) return true;
      const max = n.scrollWidth - n.clientWidth;
      if (max > 1 && /auto|scroll/.test(getComputedStyle(n).overflowX) && (dx < 0 ? n.scrollLeft > 0.5 : n.scrollLeft < max - 0.5)) return true;
    }
    return false;
  };
  addEventListener(
    "wheel",
    e => {
      if (!fino.matches || e.ctrlKey || e.deltaMode) return;
      const agora = performance.now();
      if (!gesto || agora - gesto.t > 350) gesto = { x: 0, y: 0, feito: false, livre: null };
      gesto.t = agora;
      gesto.x += e.deltaX;
      gesto.y += e.deltaY;
      if (gesto.feito) return;
      if (gesto.livre === null && Math.abs(gesto.x) + Math.abs(gesto.y) >= 6) gesto.livre = Math.abs(gesto.y) >= Math.abs(gesto.x) || rola(e.target, gesto.x);
      if (gesto.livre !== false || Math.abs(gesto.x) < 90 || Math.abs(gesto.x) < Math.abs(gesto.y) * 2) return;
      gesto.feito = true;
      agir(gesto.x > 0, "g");
    },
    { passive: true, capture: true }
  );
  new MutationObserver(() => {
    if (!agenda) agenda = requestAnimationFrame(sync);
  }).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["class"] });
}

navMouse({
  chave: "fluxNav",
  prof: () => (popClose ? 1 : 0) + (QK ? 1 : 0) + modals.length + (PANEL.open ? 1 : 0),
  voltar: () => {
    const b = backTarget();
    b && b.go();
  },
  aba: () => UI.tab,
  irAba: goTab,
  livre: ".pager"
});

renderAll();
if (SUPABASE_URL && SUPABASE_ANON_KEY && !(window.claude && window.claude.use)) showAuth("loading");

initStore().then(() => {
  if (S.profile && S.profile.deleted) UI.signedOut = "deleted";
  render();
});

document.addEventListener(
  "focusin",
  e => {
    const t = e.target;

    if (
      t &&
      t.tagName === "INPUT" &&
      !t.hasAttribute("autocomplete") &&
      /^(text|number|search|tel|)$/.test(t.getAttribute("type") || "")
    )
      t.setAttribute("autocomplete", "off");
  },
  true
);
