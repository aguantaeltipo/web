/* Aguanta el tipo — portada: el símbolo de cristal en su hueco del titular.
   Gira muy despacio y mira hacia el cursor (en móvil, responde al scroll); los paréntesis nunca se separan. */
import { createSymbol, sway } from "./symbol.js";

export function initStage(hero, { RM, FINE }) {
  const title = hero.querySelector(".hero-h"), slot = hero.querySelector(".hero-slot"), lines = Array.from(hero.querySelectorAll(".hl"));
  const silkCv = hero.querySelector(".hero-silk canvas"), cv = hero.querySelector(".sym-cv");
  if (RM) return;

  let W = 1, H = 1, fs = 100, sl = { x: 0, y: 0, h: 100, rz: 0 }, texts = [], fontOK = false, on = true, raf = 0, last = 0, turn = 0;
  // lo que el cristal refracta: la seda y el titular
  const sym = createSymbol(cv, (c) => {
    c.fillStyle = "#12060a"; c.fillRect(0, 0, W, H);
    if (silkCv && silkCv.width > 1) c.drawImage(silkCv, 0, 0, W, silkCv.clientHeight);
    if (!fontOK) return;
    c.fillStyle = "#fff"; c.font = `700 ${fs}px "InterD"`; if ("letterSpacing" in c) c.letterSpacing = (-0.035 * fs).toFixed(2) + "px";
    c.textBaseline = "alphabetic";
    texts.forEach((t) => c.fillText(t.s, t.x, t.y));
  });
  if (!sym) { document.documentElement.classList.add("no-gl"); return; }
  hero.classList.add("gl");
  document.fonts.load('700 100px "InterD"').then(() => { fontOK = true; layout(); }).catch(() => {});

  function layout() {
    W = hero.clientWidth; H = hero.clientHeight;
    const o = hero.getBoundingClientRect(), r = slot.getBoundingClientRect();
    sl = { x: r.left - o.left + r.width / 2, y: r.top - o.top + r.height / 2, h: r.height, rz: (parseFloat(getComputedStyle(slot).getPropertyValue("--rz")) || 0) * Math.PI / 180 }; // en móvil va inclinado, entre las dos palabras
    sym.frame(sl.x, sl.y, sl.h);
    fs = parseFloat(getComputedStyle(title).fontSize);
    texts = lines.map((l) => {
      const q = l.getBoundingClientRect();
      // Inter Display: ascendente 0,969 y descendente 0,241 dentro de la caja de línea
      return { s: l.dataset.t, x: q.left - o.left, y: q.top - o.top + (q.height - fs * 1.21) / 2 + fs * 0.969 };
    });
    ask();
  }

  const p = { x: 0, y: 0, tx: 0, ty: 0 }, lim = (v) => Math.min(1, Math.max(-1, v));
  if (FINE) addEventListener("pointermove", (e) => {
    const o = hero.getBoundingClientRect(), x = e.clientX - o.left - sl.x, y = e.clientY - o.top - sl.y;
    p.tx = lim(x / (W * 0.5)); p.ty = lim(y / (H * 0.5));
  }, { passive: true });

  function frame(now) {
    raf = 0;
    if (!on || document.hidden) return;
    const dt = Math.min(0.05, (now - last) / 1000 || 0.016), k = 1 - Math.exp(-dt * 3), t = now / 1000; last = now;
    p.x += (p.tx - p.x) * k; p.y += (p.ty - p.y) * k;
    turn += ((FINE ? 0 : Math.min(1, scrollY / H)) * 1.1 - turn) * (1 - Math.exp(-dt * 5));
    const w = sway(t, turn);
    sym.render({ x: sl.x + p.x * sl.h * 0.025, y: sl.y + p.y * sl.h * 0.025, h: sl.h, sep: 0, rz: sl.rz, red: 0, ry: p.x * 0.34 + w.ry, rx: p.y * 0.2 + w.rx, env: w.env });
    ask();
  }
  function ask() { if (!raf) raf = requestAnimationFrame(frame); }

  new IntersectionObserver((es) => { on = es[0].isIntersecting; if (on) { last = performance.now(); ask(); } }).observe(hero);
  document.addEventListener("visibilitychange", ask);
  new ResizeObserver(layout).observe(hero);
  layout();
  requestAnimationFrame(() => hero.classList.add("lit"));
}
