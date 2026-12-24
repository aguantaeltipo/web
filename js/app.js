/* Aguanta el tipo — v7: movimiento de toda la web */
import { silk } from "./silk.js";
import { specular } from "./specular.js";
import { device } from "./device.js";
import { scenes } from "./scene.js";

const d = document, html = d.documentElement;
const RM = html.classList.contains("rm") || matchMedia("(prefers-reduced-motion: reduce)").matches;
const FINE = matchMedia("(hover:hover) and (pointer:fine)").matches;
const TALL = matchMedia("(max-width:820px) and (min-height:521px),(max-width:560px)"), LOW = matchMedia("(max-height:520px) and (min-width:561px)"); // los mismos cortes que en estil.css
const GL2 = (() => { try { return !!d.createElement("canvas").getContext("webgl2"); } catch (e) { return false; } })();
const $ = (s, c) => (c || d).querySelector(s);
const $$ = (s, c) => Array.from((c || d).querySelectorAll(s));
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

/* ── un solo bucle de scroll ── */
const fns = [];
let tick = false;
const run = () => { tick = false; const vh = innerHeight; fns.forEach((f) => f(vh)); };
const ask = () => { if (!tick) { tick = true; requestAnimationFrame(run); } };
addEventListener("scroll", ask, { passive: true });
addEventListener("resize", ask);

if (!GL2) html.classList.add("no-gl");

/* ── seda (React Bits · Silk): la misma de la portada en todas partes ── */
$$("[data-silk]").forEach((el) => {
  const cv = $("canvas", el);
  if (!GL2 || !cv) { el.classList.add("off"); return; }
  if (silk(el, cv, { color: "#A80A14", sheenColor: "#e0444c", speed: RM ? 0 : 2.4, scale: 0.9, rotation: -0.35, depth: 0.5, sheen: 0.3, glow: 0.15, noiseIntensity: 0.6, ripple: 0.8, wave: 1,
    dpr: FINE ? 0.55 : 1.1, mouseInteraction: true, interactionStrength: 0.9, clickRipple: false, melt: el.matches(".ct-silk") ? [0.44, 0.44] : el.matches(".cta-silk") ? [0.5, 0.5] : [0, 0], preserve: !!el.closest("[data-stage],[data-glass]") }) !== false) el.classList.add("on"); else el.classList.add("off");
});

/* ── botones con canto de luz (React Bits · SpecularButton) ── */
const spec = $$("[data-spec]");
if (GL2 && spec.length) specular(spec, FINE ? {} : { touch: !RM, idle: 0.3, intensity: 1.25, glow: 1.9, thickness: 1.7, size: 20, fade: 58 });

/* ── la cabecera se aparta al bajar y vuelve al subir ── */
let yOld = scrollY;
fns.push((vh) => { const y = scrollY, v = y - yOld; if (html.classList.contains("hold-m")) { yOld = y; return; } if (Math.abs(v) < 6) return; html.classList.toggle("nav-off", v > 0 && y > vh * 0.04); yOld = y; });

/* ── portada ── */
const stage = $("[data-stage]");
if (stage) import("./stage.js" + (new URL(import.meta.url)).search).then((m) => m.initStage(stage, { RM: RM, FINE })).catch((e) => { console.error(e); html.classList.add("rm"); });

/* ── titulares: suben desde detrás de una máscara, línea a línea ── */
const splitLines = (el) => {
  const words = [];
  const walk = (n) => Array.from(n.childNodes).forEach((c) => {
    if (c.nodeType === 3) {
      const f = d.createDocumentFragment();
      c.textContent.split(/(\s+)/).forEach((w) => { if (!w) return; if (/^\s+$/.test(w)) { f.append(" "); return; } const o = d.createElement("span"), i = d.createElement("span"); o.className = "wd"; i.textContent = w; o.append(i); f.append(o); words.push(o); });
      c.replaceWith(f);
    } else if (c.nodeName !== "BR") walk(c);
  });
  walk(el);
  let top = null, k = -1;
  words.forEach((w) => { const t = w.offsetTop; if (top === null || Math.abs(t - top) > 4) { top = t; k++; } w.style.setProperty("--l", k); });
};
const rises = $$("[data-rise]");
if (!RM && "IntersectionObserver" in window) {
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("is-in"); io.unobserve(e.target); setTimeout(() => e.target.classList.add("done"), 1700); } }), { rootMargin: "0px 0px -12% 0px" });
  (d.fonts ? d.fonts.ready : Promise.resolve()).then(() => rises.forEach((el) => { splitLines(el); el.classList.add("split"); requestAnimationFrame(() => io.observe(el)); }));
}

/* ── porfolio: la ruleta (React Bits · CircularCarousel), despacio ── */
const ring = $("[data-ring]");
if (ring) import("./carousel.js" + (new URL(import.meta.url)).search).then(({ circularCarousel }) => {
  const holder = ring.parentElement, blank = ring.cloneNode(false), tabs = $$(".wk-tabs button"), go = $("[data-ring-go]"), act = $(".wk-act"), lab = $("span", act);
  let box = ring, items = [], cc = null, W0 = 0, small = false;
  const width = () => (TALL.matches ? Math.min(innerWidth * 0.62, innerHeight * 0.58 * 0.4933) : Math.min(innerWidth * 0.6, box.clientHeight * 0.86 * 1.6, 1180));
  let cur = 0, on = false, still = false;
  // la web no responde hasta que se pulsa el botón; en táctil, el botón la abre en otra pestaña
  const paint = () => {
    act.hidden = false; act.classList.toggle("show", still);
    const web = !!items[cur].live; act.classList.toggle("brand", !web); act.classList.toggle("use", on);
    lab.textContent = !web ? act.dataset.view : FINE ? (on ? act.dataset.close : act.dataset.act) : act.dataset.open;
    box.classList.toggle("nav-on", on);
  };
  const film = () => $$(".scn", box).forEach((s) => { if (!s._scn) return; if (on) s._scn.stop(); else s._scn.play(); }); // con la web real abierta, los vídeos descansan
  const use = (v) => { if (v === on) return; on = v; cc.live(cur, v); film(); paint(); };
  // al acercarse al botón se prepara la conexión, para que la web responda al momento
  act.addEventListener("pointerenter", () => { const u = items[cur].live; if (u && !$(`link[href="${u}"]`)) { const l = d.createElement("link"); l.rel = "preconnect"; l.href = u; d.head.append(l); } });
  const build = () => {
  small = TALL.matches; const w = W0 = width();
  items = JSON.parse(blank.dataset.items).map((it) => (small && it.tplm ? Object.assign(it, { src: it.srcm, tpl: it.tplm }) : it));
  cc = circularCarousel(box, items, {
    preset: "orbit", intro: "assemble", cardWidth: Math.round(w), aspectRatio: small ? 0.4933 : 1.6, gap: small ? 18 : 40, tilt: 0, zoom: small ? 1.7 : 1.35,
    autoplay: "step", interval: 6, parallax: 0, stretch: 0, depthFade: 0.8, fadeColor: "#0c0c0c", cornerRadius: small ? 18 : 10, captions: false,
    label: blank.getAttribute("aria-label"),
    onChange: (i) => { if (on) use(false); cur = i; tabs.forEach((b, k) => b.setAttribute("aria-current", k === i ? "true" : "false")); go.href = items[i].href; go.setAttribute("aria-label", items[i].go); },
    onStill: (v, box) => { still = v; if (box) { act.style.setProperty("--y", box.y.toFixed(0) + "px"); act.style.setProperty("--ch", box.h.toFixed(0) + "px"); } paint(); },
  });
  scenes($$(".scn", box), { RM, FINE });
  };
  build();
  // al girar el dispositivo o cambiar el tamaño de la ventana, la ruleta se vuelve a montar a su medida en el mismo proyecto
  let late = 0; addEventListener("resize", () => { clearTimeout(late); late = setTimeout(() => {
    if (small === TALL.matches && Math.abs(width() / W0 - 1) < 0.12) return;
    const i = cur, n = blank.cloneNode(false); use(false); cc.destroy(); box.replaceWith(n); box = n; build(); if (i) cc.focus(i);
  }, 220); });
  act.addEventListener("click", () => { if (!items[cur].live) location.href = items[cur].href; else if (FINE) use(!on); else open(items[cur].live, "_blank", "noopener"); });
  holder.addEventListener("pointerleave", (e) => { if (e.pointerType === "mouse") use(false); });
  addEventListener("keydown", (e) => { if (e.key === "Escape") use(false); });
  fns.push((vh) => { if (!on) return; const r = box.getBoundingClientRect(); if (r.bottom < vh * 0.3 || r.top > vh * 0.7) use(false); });
  tabs.forEach((b, i) => b.addEventListener("click", () => { use(false); cc.focus(i); }));
});

/* ── servicios: el trazo del logotipo cruza la pantalla con el scroll. ")" abre Branding, "(" abre Web Design ── */
const sp = $("[data-split]");
if (sp && !RM) {
  const pin = $(".sp-pin", sp), A = $(".sp-a", sp), B = $(".sp-b", sp), svg = $(".sp-line", sp), path = $("path", svg), glow = $(".sp-glow", sp), S = [A, B];
  const hs = S.map((p) => $(".sp-h", p)), more = S.map((p) => $(".sp-more", p)), btn = S.map((p) => $(".btn", p));
  // el texto entra palabra a palabra, de borroso a nítido (React Bits · ScrollReveal)
  const words = S.map((p) => $$("[data-words]", p).flatMap((el) => {
    if (el.tagName === "UL") return $$("li", el).map((li) => { const w = d.createElement("span"); w.className = "w"; w.textContent = li.textContent; li.replaceChildren(w); return w; });
    const f = d.createDocumentFragment(), out = []; el.textContent.trim().split(/\s+/).forEach((x, i) => { const w = d.createElement("span"); w.className = "w"; w.textContent = x; if (i) f.append(" "); f.append(w); out.push(w); }); el.replaceChildren(f); return out;
  }).concat(btn[S.indexOf(p)]));
  let W = 1, H = 1, tall = false, sN = 0, s = 0, eN = 0, e0 = 0, raf = 0, last = 0;
  let live = true; const mode = () => {
    live = !LOW.matches; sp.classList.toggle("is-live", live); if (live) return;
    [A, B, ...hs].forEach((x) => { x.style.clipPath = x.style.transform = ""; }); more.forEach((x) => { x.style.pointerEvents = x.style.opacity = ""; }); words.flat().forEach((w) => { w.style.opacity = w.style.filter = w.style.visibility = ""; w._k = null; });
  };
  mode(); LOW.addEventListener("change", () => { mode(); size(); });
  const smooth = (v) => v * v * (3 - 2 * v), mix = (a, b, k) => a + (b - a) * k;
  const reveal = (list, k) => list.forEach((w, i) => {
    const n = list.length, o = clamp((k * (n + 7) - i) / 7), key = o.toFixed(2); if (w._k === key) return; w._k = key;
    // a cero, ni desenfoque ni palabra: así el navegador no puede dejar un resto de luz pintado. El botón solo se vuelve transparente, para que el teclado llegue a él
    const no = key === "0.00", b = w.classList.contains("btn");
    w.style.opacity = key; w.style.filter = no || o > 0.99 ? "none" : `blur(${((1 - o) * 9).toFixed(1)}px)`; if (!b) w.style.visibility = no ? "hidden" : "";
  });
  const draw = () => {
    const L = tall ? H : W, C = tall ? W : H, x = L * mix(tall ? 0.72 : 0.67, tall ? 0.28 : 0.33, s), b = mix(1, -1, s);
    const c = C * 1.12, D = Math.min(0.213 * c, L * 0.17), sw = D * 0.8, e = x - b * D / 2, k = x + b * D * 1.5, a = -(c - C) / 2, z = C - a;
    const q = tall ? `M${a} ${e.toFixed(1)} Q${C / 2} ${k.toFixed(1)} ${z} ${e.toFixed(1)}` : `M${e.toFixed(1)} ${a} Q${k.toFixed(1)} ${C / 2} ${e.toFixed(1)} ${z}`;
    path.setAttribute("d", q); path.setAttribute("stroke-width", sw.toFixed(1));
    A.style.clipPath = tall ? `path("${q} L${z} -9 L${a} -9 Z")` : `path("${q} L-9 ${z} L-9 ${a} Z")`;
    B.style.clipPath = tall ? `path("${q} L${z} ${H + 9} L${a} ${H + 9} Z")` : `path("${q} L${W + 9} ${z} L${W + 9} ${a} Z")`;
    glow.style.transform = tall ? `translate3d(${W / 2}px,${(x - H * 0.5).toFixed(1)}px,0)` : `translate3d(${x.toFixed(1)}px,0,0)`;
    sp.style.setProperty("--edge", x.toFixed(1) + "px"); sp.style.setProperty("--pad", (D / 2 + sw / 2).toFixed(1) + "px");
    const m = tall ? 0.6 : 0.42;
    hs[0].style.transform = `scale(${mix(1, m, s).toFixed(4)})`; hs[1].style.transform = `scale(${mix(m, 1, s).toFixed(4)})`;
    reveal(words[0], Math.min(e0, 1 - clamp(s / 0.42))); reveal(words[1], clamp((s - 0.56) / 0.44));
    more.forEach((x, i) => { const no = i ? s < 0.55 : s > 0.45; x.style.pointerEvents = no ? "none" : ""; x.style.opacity = no ? "0" : ""; }); // invisible, pero al alcance del teclado y de los lectores de pantalla
  };
  const step = (now) => {
    raf = 0; const dt = Math.min(0.05, (now - last) / 1000 || 0.016), k = 1 - Math.exp(-dt * 9); last = now;
    s += (sN - s) * k; e0 += (eN - e0) * k; if (Math.abs(sN - s) < 0.0004) s = sN; if (Math.abs(eN - e0) < 0.002) e0 = eN;
    draw(); if (s !== sN || e0 !== eN) raf = requestAnimationFrame(step);
  };
  const go = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(step); } };
  fns.push((vh) => {
    if (!live) return; const r = sp.getBoundingClientRect(); if (r.top > vh * 1.2 || r.bottom < -vh * 0.2) return;
    const q = clamp(-r.top / Math.max(1, r.height - pin.offsetHeight)); sN = smooth(clamp((q - 0.34) / 0.36)); eN = clamp((vh * 0.7 - r.top) / (vh * 0.72));
    if (sN !== s || eN !== e0) go();
  });
  const size = () => { if (!live) return; W = pin.clientWidth; H = pin.clientHeight; tall = TALL.matches; svg.setAttribute("viewBox", `0 0 ${W} ${H}`); draw(); ask(); };
  // también se puede ir a una disciplina pulsando su título o con el teclado
  const jump = (i) => { if (!live) return; const r = sp.getBoundingClientRect(), room = r.height - pin.offsetHeight; if ((i ? 1 - sN : sN) > 0.5) scrollTo({ top: scrollY + r.top + room * (i ? 0.84 : 0.12), behavior: "smooth" }); };
  hs.forEach((h, i) => { h.style.cursor = "pointer"; h.addEventListener("click", () => jump(i)); }); S.forEach((p, i) => p.addEventListener("focusin", () => jump(i)));
  new ResizeObserver(size).observe(pin); size();
}

/* ── frases que entran palabra a palabra con el scroll, de borroso a nítido (React Bits · ScrollReveal) ── */
if (!RM) $$("[data-say]").forEach((el) => {
  const f = d.createDocumentFragment(), ws = el.textContent.trim().split(/\s+/).map((x, i) => { const w = d.createElement("span"); w.className = "w"; w.textContent = x; if (i) f.append(" "); f.append(w); return w; }); el.replaceChildren(f);
  let old = -1; fns.push((vh) => {
    const r = el.getBoundingClientRect(), k = clamp((vh * 0.92 - r.top) / (vh * 0.36 + r.height * 0.5)); if (k === old) return; old = k;
    ws.forEach((w, i) => { const o = clamp((k * (ws.length + 6) - i) / 6); w.style.opacity = (0.12 + 0.88 * o).toFixed(2); w.style.filter = o > 0.99 ? "none" : `blur(${((1 - o) * 6).toFixed(1)}px)`; });
  });
});

/* ── alcance (React Bits · OptionWheel): las fases del encargo giran en una rueda con el scroll; a la derecha, lo que incluye la que está de frente ── */
$$("[data-ow]").forEach((sec) => {
  if (RM) return;
  const pin = $(".alc-pin", sec), li = $$(".ow li", sec), hs = li.map((l) => $("h3", l)), ps = li.map((l) => $("p", l)), n = li.length, T = 6 * Math.PI / 180;
  let tall = false, row = 90, pos = 0, to = 0, raf = 0, last = 0, live = true;
  const mode = () => { live = !LOW.matches; sec.classList.toggle("is-live", live); if (!live) hs.concat(ps).forEach((x) => { x.style.transform = x.style.opacity = x.style.filter = x.style.pointerEvents = ""; }); };
  mode(); LOW.addEventListener("change", () => { mode(); size(); });
  const draw = () => live && li.forEach((l, i) => {
    // en vertical, del revés: la fase de frente queda abajo, junto a su texto; las siguientes esperan encima; las leídas se desvanecen y vuelven a la cola
    const p = tall ? ((i - pos + 0.5) % n + n) % n - 0.5 : i - pos, q = tall ? -p : p, a = Math.abs(q), R = row / T, g = Math.max(-1.5, Math.min(1.5, q * T)), k = Math.max(0, 1 - a * 2.3);
    hs[i].style.transform = `translate3d(${(-R * (1 - Math.cos(g))).toFixed(1)}px,calc(${(R * Math.sin(g)).toFixed(1)}px - 50%),0) rotate(${(g * 180 / Math.PI).toFixed(2)}deg) scale(${(1 - 0.16 * Math.min(1, a)).toFixed(4)})`;
    hs[i].style.opacity = Math.max(0, tall && p < 0 ? 1 - a * 2.6 : a < 1 ? 1 - 0.66 * a : (0.34 - 0.15 * (a - 1)) * (tall ? Math.min(1, (n - 0.5 - a) * 2) : 1)).toFixed(3); hs[i].style.filter = a < 0.03 ? "none" : `blur(${Math.min(3.4, a * 1.1).toFixed(2)}px)`;
    ps[i].style.opacity = k.toFixed(3); ps[i].style.pointerEvents = k < 0.01 ? "none" : ""; ps[i].style.transform = `translate3d(0,calc(${(q * (tall ? 26 : 70)).toFixed(1)}px - var(--c,50%)),0)`;
  });
  const step = (now) => { raf = 0; const dt = Math.min(0.05, (now - last) / 1000 || 0.016); last = now; pos += (to - pos) * (1 - Math.exp(-dt / 0.16)); if (Math.abs(to - pos) < 0.001) pos = to; draw(); if (pos !== to) raf = requestAnimationFrame(step); };
  const size = () => { tall = TALL.matches; row = parseFloat(getComputedStyle(hs[0]).fontSize) * 1.62; draw(); };
  hs.forEach((h, i) => h.addEventListener("click", () => { if (!live) return; const r = sec.getBoundingClientRect(), room = r.height - pin.offsetHeight; scrollTo({ top: scrollY + r.top + room * (i + 0.5) / n, behavior: "smooth" }); }));
  fns.push((vh) => {
    if (!live) return; const r = sec.getBoundingClientRect(); if (r.top > vh * 1.2 || r.bottom < -vh * 0.2) return;
    // cada fase se queda quieta de frente el tiempo de leerla
    const z = Math.min(n - 1, Math.floor(clamp(-r.top / Math.max(1, r.height - pin.offsetHeight), 0, 0.999) * n));
    if (z !== to) { to = z; if (!raf) { last = performance.now(); raf = requestAnimationFrame(step); } }
  });
  new ResizeObserver(size).observe(pin); size();
});

/* ── proceso: las cuatro fases siempre a la vista; se encienden de una en una y su título se pinta de rojo al bajar ── */
const pr = $("[data-pr]");
if (pr && !RM) {
  const li = $$(".pr-step", pr), reel = $(".pr-reel", pr), pin = $(".pr-pin", pr), n = li.length, hd = li.map((l) => $("h3", l)), was = [];
  let cur = -1;
  pr.classList.add("is-live");
  fns.push((vh) => {
    const r = pr.getBoundingClientRect(), room = r.height - pin.offsetHeight;
    // con sitio para clavarse, según el recorrido; en móvil, según la altura a la que está cada fase
    const pinned = room > 40, at = clamp(-r.top / room, 0, 1) * n, tops = pinned ? [] : li.map((l) => l.getBoundingClientRect().top);
    const i = pinned ? Math.min(n - 1, Math.floor(at)) : Math.max(0, tops.filter((y) => y < vh * 0.62).length - 1);
    hd.forEach((h, k) => {
      const p = (pinned ? clamp((at - k) / 0.82) : clamp((vh * 0.62 - tops[k]) / (vh * 0.27))).toFixed(3);
      if (p !== was[k]) h.style.setProperty("--p", was[k] = p);
    });
    if (i === cur) return;
    cur = i;
    li.forEach((l, k) => l.classList.toggle("on", k <= i));
    reel.style.transform = `translateY(${(-i * 100) / n}%)`;
  });
}

/* ── páginas de servicio: el símbolo entero, de cristal, sobre la seda ── */
const hs = $("[data-glass]");
if (hs && GL2) import("./symbol.js" + (new URL(import.meta.url)).search).then(({ createSymbol, sway }) => {
  const cv = $(".sym-cv", hs), sk = $(".hero-silk canvas", hs), lead = $(".lead", hs);
  const sym = createSymbol(cv, (c) => { c.fillStyle = "#12060a"; c.fillRect(0, 0, W, H); if (sk && sk.width > 1) c.drawImage(sk, 0, 0, W, sk.clientHeight); });
  if (!sym) return;
  let W = 1, H = 1, on = true, raf = 0, px = 0, py = 0, tx = 0, ty = 0, cxy = [0, 0, 1], turn = 0;
  const size = () => { W = hs.clientWidth; H = hs.clientHeight; go(); };
  const f = (now) => {
    raf = 0; if (!on || d.hidden) return;
    px += (tx - px) * 0.055; py += (ty - py) * 0.055;
    // en horizontal, a la derecha del titular; en móvil, debajo del texto
    const t = RM ? 0 : now / 1000, tall = TALL.matches, top = tall ? lead.getBoundingClientRect().bottom - hs.getBoundingClientRect().top : 0, room = H - top;
    const h = tall ? Math.min(room * 0.74, W * 0.8) : Math.min(H * 0.6, W * 0.4);
    cxy = [tall ? W / 2 : W * 0.775, tall ? top + room / 2 : H * 0.49, h];
    turn += ((FINE || RM ? 0 : clamp(scrollY / H)) * 1.1 - turn) * 0.08; const w = sway(t, turn); sym.frame(cxy[0], cxy[1], h);
    sym.render({ x: cxy[0] + px * h * 0.02, y: cxy[1] + py * h * 0.02, h, sep: 0, red: 0, ry: px * 0.32 + w.ry, rx: py * 0.2 + w.rx, env: w.env, rz: 0 });
    if (!RM) go();
  };
  const go = () => { if (!raf) raf = requestAnimationFrame(f); };
  if (FINE) addEventListener("pointermove", (e) => {
    // mira hacia el cursor, sin separarse
    const r = hs.getBoundingClientRect(), x = e.clientX - r.left - cxy[0], y = e.clientY - r.top - cxy[1];
    tx = clamp(x / (W * 0.5), -1, 1); ty = clamp(y / (H * 0.5), -1, 1);
  }, { passive: true });
  new IntersectionObserver((es) => { on = es[0].isIntersecting; if (on) go(); }).observe(hs);
  d.addEventListener("visibilitychange", go);
  new ResizeObserver(size).observe(hs); size(); requestAnimationFrame(() => hs.classList.add("lit"));
});

/* ── casos: portátil y móvil ── */
$$("[data-dev]").forEach((el) => fns.push(device(el, { RM, FINE })));
scenes($$(".dv-still .scn"), { RM, FINE });

/* ── casos: versiones del logotipo ── */
$$("[data-logos]").forEach((el) => {
  const bs = $$(".lgs-t button", el), vs = $$(".lv", el), inp = $("input", el), out = $("output", el), last = vs[vs.length - 1], th = $(".lgs-th", el);
  const slide = () => { const b = bs[+(el.dataset.on || 0)], p = th.parentElement.getBoundingClientRect(), r = b.getBoundingClientRect(); Object.assign(th.style, { left: r.left - p.left + "px", top: r.top - p.top + "px", width: r.width + "px", height: r.height + "px" }); };
  new ResizeObserver(slide).observe(th.parentElement); d.fonts && d.fonts.ready.then(slide);
  const show = (i) => { el.dataset.on = i; slide(); $$(".orb", vs[i]).forEach((o) => o.getAnimations().forEach((a) => { a.currentTime = 0; })); // el isotipo empieza siempre en su postura original
    bs.forEach((b, k) => b.setAttribute("aria-pressed", k === i ? "true" : "false")); vs.forEach((v, k) => v.classList.toggle("on", k === i)); };
  bs.forEach((b, i) => b.addEventListener("click", () => show(i)));
  const max = () => Math.round(Math.min(320, innerWidth * 0.46));
  const size = () => { last.style.setProperty("--s", inp.value + "px"); out.textContent = inp.value + " px"; };
  inp.max = max(); inp.value = inp.max; size(); inp.addEventListener("input", size);
  addEventListener("resize", () => { inp.max = max(); size(); });
});

/* ── casos: en vertical, el color que pasa por el centro de la pantalla se agranda, como con el cursor en el ordenador ── */
$$("[data-pal]").forEach((el) => {
  const li = $$("li", el); let old = -1;
  fns.push((vh) => {
    const r = el.getBoundingClientRect(), i = !TALL.matches ? -1 : Math.min(li.length - 1, Math.floor(clamp((vh * 0.56 - r.top) / r.height, 0, 0.999) * li.length));
    if (i === old) return; old = i; li.forEach((l, k) => l.classList.toggle("on", k === i));
  });
});

/* ── casos: la paleta copia el color; la tipografía enseña cada letra ── */
$$("[data-pal] button").forEach((b) => b.addEventListener("click", () => {
  const sp = $("span", b); (navigator.clipboard ? navigator.clipboard.writeText(b.dataset.hex) : Promise.reject()).then(() => { sp.textContent = b.dataset.ok; clearTimeout(b._t); b._t = setTimeout(() => { sp.textContent = b.dataset.hex; }, 1400); }).catch(() => {});
}));
$$("[data-ty]").forEach((el) => {
  const g = $(".ty-g", el), ls = $$(".ty-a i", el), pick = (i) => { g.textContent = i.textContent; ls.forEach((x) => x.classList.toggle("on", x === i)); };
  ls.forEach((i) => ["pointerenter", "click"].forEach((n) => i.addEventListener(n, () => pick(i)))); (ls.find((i) => i.textContent === g.textContent) || ls[0]).classList.add("on");
});

/* ── pie: los paréntesis se abren y la luz sigue al cursor ── */
const fl = $(".foot-logo");
if (fl && FINE) {
  const w = $(".fl-w", fl);
  fl.addEventListener("pointermove", (e) => { fl.classList.add("open"); w.style.setProperty("--x", (e.clientX - w.getBoundingClientRect().left).toFixed(0) + "px"); });
  fl.addEventListener("pointerleave", () => { fl.classList.remove("open"); w.style.setProperty("--x", "-60%"); });
} else if (fl && !RM) {
  // sin cursor, la luz va y viene sola por todo el logotipo, paréntesis incluidos
  const w = $(".fl-w", fl), br = $$(".fl-br", fl); let on = false, raf = 0, t0 = 0;
  const f = (now) => {
    raf = 0; if (!on || d.hidden) { t0 = 0; return; } if (!t0) t0 = now;
    const W = fl.clientWidth, H = fl.clientHeight, k = 0.5 - 0.5 * Math.cos((now - t0) / 1000 * Math.PI * 2 / 8.5), x = W * k, R = H * 1.9;
    w.style.setProperty("--x", (x - w.offsetLeft).toFixed(1) + "px");
    br.forEach((b, i) => b.style.setProperty("--k", clamp(1 - Math.abs(x - (i ? W - H * 0.15 : H * 0.15)) / R).toFixed(3)));
    raf = requestAnimationFrame(f);
  };
  const go = () => { if (on && !raf) raf = requestAnimationFrame(f); };
  new IntersectionObserver((es) => { on = es[0].isIntersecting; fl.classList.toggle("open", on); go(); }, { rootMargin: "0px 0px -6% 0px" }).observe(fl);
  d.addEventListener("visibilitychange", go);
}

/* ── menú ── */
const menu = $("#menu"), mBtn = $(".menu-btn");
if (menu && mBtn) {
  $$(".sm-lab", menu).forEach((s, i) => s.style.setProperty("--i", i));
  menu.addEventListener("click", (e) => { if (!e.target.closest(".sm-panel")) mBtn.click(); });
}
ask();
