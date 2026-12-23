/* Aguanta el tipo — la portada de cada web dentro de su pantalla: una captura nítida y, encima, su vídeo en bucle.
   No es la web real: no roba el scroll ni el cursor. La real se abre solo al pulsar el botón. */
export function scene(el, { RM, FINE }) {
  const v = el.querySelector("video"), c = el.querySelector("[data-capa]"); let want = false;
  if (!v || RM) return { play() {}, stop() {} };
  const load = () => { if (v.src) return; v.src = (!FINE && v.dataset.s) || v.dataset.src; if (c) c.src = c.dataset.capa; };
  return {
    play() { if (want) return; want = true; load(); Promise.all([v.play(), c && c.decode ? c.decode().catch(() => {}) : 0]).then(() => { if (want) el.classList.add("play"); }).catch(() => { want = false; }); },
    stop(reset) { if (!want) return; want = false; v.pause(); if (reset) { el.classList.remove("play"); v.currentTime = 0; } },
  };
}
/* las que no dependen de un aparato en movimiento se ponen en marcha al verse */
export function scenes(els, o) {
  const io = new IntersectionObserver((es) => es.forEach((e) => (e.isIntersecting ? e.target._scn.play() : e.target._scn.stop())), { rootMargin: "10% 0px" });
  els.forEach((el) => { el._scn = scene(el, o); io.observe(el); });
}
