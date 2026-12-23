/* Aguanta el tipo — portátil y móvil de los casos (Center Stage, React Bits).
   El portátil se abre nada más entrar en el proyecto, el móvil se gira al llegar a él, y en los dos casos la página no se desplaza hasta que termina. A 60 imágenes por segundo, y se queda en la portada de la web con su vídeo en marcha.
   No va atado a la rueda del ratón: así el movimiento es siempre continuo. La web real se carga dentro de la pantalla solo si se pide. */
import { scene } from "./scene.js";
// pantalla y recorte del aparato, en % de la caja
const RECT = { d: [17.656, 15.556, 64.688, 71.778], m: [5.375, 23.25, 89.25, 55.75], p: [26.01, 14.077, 47.981, 77.615] };
const CROP = { d: [15.139, 1.728, 76.111, 98.272], m: [0, 10, 100, 90], p: [23.409, 5.818, 54.091, 87.636] };
const put = (el, r) => Object.assign(el.style, { left: r[0] + "%", top: r[1] + "%", width: r[2] + "%", height: r[3] + "%" });

export function device(sec, { RM, FINE }) {
  const $ = (s) => sec.querySelector(s), phone = sec.dataset.dev === "p", box = $(".dv-box"), scr = $(".dv-scr"), mark = $(".dv-mark"), rest = $(".dv-0"), vid = $(".dv-v"),
    act = $(".dv-act"), lab = $(".dv-act span"), base = sec.dataset.base, scn = scene($(".scn"), { RM, FINE });
  let seq = "", state = 0, frame = null, live = false, near = false, guard = 0; // 0 cerrado · 1 en movimiento · 2 de frente

  const load = () => { if (RM || vid.dataset.k === seq) return; vid.dataset.k = seq; pics.forEach((i) => { i.loading = "eager"; }); vid.preload = "auto"; vid.src = `${base}/${seq}/abre.mp4`; vid.load(); };
  const layout = () => {
    const s = phone ? "p" : innerWidth / innerHeight < 1 ? "m" : "d";
    if (s !== seq) {
      seq = s; box.dataset.seq = s; put(scr, RECT[s]); [mark, rest, vid].forEach((el) => put(el, CROP[s]));
      mark.src = `${base}/${s}/marco.webp`; rest.src = `${base}/${s}/00.webp`; if (near) load();
    }
    if (frame) fit();
  };
  // mientras se mueve, la página espera: se acomoda con suavidad en su sitio y no atiende a la rueda, al dedo ni a las teclas
  const no = (e) => { if (e.cancelable) e.preventDefault(); }, keys = (e) => { if ([" ", "ArrowDown", "ArrowUp", "PageDown", "PageUp", "End", "Home"].includes(e.key) && !(e.target.closest && e.target.closest("a,button,input,textarea"))) e.preventDefault(); };
  let held = false, glide = 0;
  const hold = (v) => {
    if (v === held) return; held = v; cancelAnimationFrame(glide);
    const f = v ? addEventListener : removeEventListener; f("wheel", no, { passive: false }); f("touchmove", no, { passive: false }); f("keydown", keys);
    if (phone) document.documentElement.classList.toggle("hold-m", v);
    if (!FINE) document.documentElement.classList.toggle("hold", v); // en táctil, además, corta la inercia del dedo
    if (!v) return;
    const r = box.getBoundingClientRect(), a = scrollY, z = phone ? Math.max(0, a + r.top + (r.height - innerHeight) / 2) : 0, t0 = performance.now();
    const move = (now) => { const k = Math.min(1, Math.max(0, now - t0) / 750), y = a + (z - a) * k * k * (3 - 2 * k); if (Math.abs(scrollY - y) > 1) scrollTo({ top: y, behavior: "instant" }); glide = requestAnimationFrame(move); };
    glide = requestAnimationFrame(move);
  };
  // el relevo del vídeo al aparato fijo espera a que el marco y la portada estén listos: sin parpadeo
  const pics = [mark, ...scr.querySelectorAll("img[src]")], ready = () => Promise.race([Promise.all(pics.map((i) => i.decode().catch(() => {}))), new Promise((r) => setTimeout(r, 900))]);
  const front = () => { clearTimeout(guard); if (state === 2) return; state = 2; ready().then(() => { sec.classList.add("front"); hold(false); scn.play(); }); };
  const go = () => {
    state = 1; load(); guard = setTimeout(front, 3000); // si la conexión no da para la animación, directamente de frente
    vid.play().then(() => { if (state !== 1) return; clearTimeout(guard); guard = setTimeout(front, 4500); sec.classList.add("moving"); if (phone) hold(true); }).catch(() => { if (state === 1) front(); }); // sin permiso para animar, directamente de frente
  };
  vid.addEventListener("ended", front);

  const run = (vh) => {
    const r = box.getBoundingClientRect(), mid = r.top + r.height * 0.5;
    // se mueve una sola vez; si se ha pasado de largo, se queda ya de frente
    if (state === 0 && r.bottom > 0 && mid < vh * 0.68) { if (r.bottom < vh * 0.4) front(); else go(); }
    else if (state === 1 && r.bottom < vh * 0.2) front();
    if (state === 2) { const seen = r.bottom > 0 && r.top < vh; if (seen) { if (!live) scn.play(); } else { scn.stop(); if (live) stop(); } }
  };

  // la web real dentro de la pantalla, solo si se pide
  const fit = () => { const w = phone ? 402 : 1440, s = scr.clientWidth / w; Object.assign(frame.style, { width: w + (phone ? 0 : 15) + "px", height: scr.clientHeight / s + "px", transform: `scale(${s})` }); };
  const start = () => {
    live = true; frame = document.createElement("iframe"); frame.title = act.dataset.title; frame.setAttribute("credentialless", ""); frame.referrerPolicy = "no-referrer-when-downgrade";
    frame.onload = () => { if (frame) frame.style.background = "#fff"; }; frame.src = act.dataset.url; scr.append(frame); fit();
    scr.removeAttribute("role"); sec.classList.add("live"); lab.textContent = act.dataset.close; scn.stop();
  };
  const stop = () => { live = false; if (frame) frame.remove(); frame = null; scr.setAttribute("role", "img"); sec.classList.remove("live"); lab.textContent = act.dataset.act; };
  if (FINE) { act.addEventListener("click", () => (live ? stop() : start())); addEventListener("keydown", (e) => { if (e.key === "Escape" && live) { stop(); act.focus(); } }); }
  else { lab.textContent = act.dataset.open; act.addEventListener("click", () => open(act.dataset.url, "_blank", "noopener")); }

  layout();
  if (RM) { sec.classList.add("front"); return () => {}; }
  sec.classList.add("is-live");
  new IntersectionObserver((es, io) => { if (es.some((e) => e.isIntersecting)) { io.disconnect(); near = true; load(); } }, { rootMargin: "120% 0px" }).observe(sec);
  addEventListener("resize", layout);
  if (!phone && scrollY < 40 && !location.hash) { near = true; hold(true); go(); }
  return run;
}
