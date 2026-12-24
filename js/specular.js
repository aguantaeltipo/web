/* Aguanta el tipo — botón con canto de luz. Portado de React Bits · SpecularButton (David Haz, MIT + Commons Clause), sin React.
   Un solo contexto WebGL dibuja todos los botones de la página y copia cada uno a su lienzo. */
const PAD = 24, TAU = Math.PI * 2;
const VS = `#version 300 es
in vec2 a;void main(){gl_Position=vec4(a,0.,1.);}`;
const FS = `#version 300 es
precision highp float;
uniform vec2 uCenter;uniform vec2 uHalf;uniform float uRadius;uniform float uPx;uniform float uSpot;uniform vec2 uEntry;
uniform vec3 uLine;uniform vec3 uBase;uniform float uIntensity;uniform vec2 uWindow;uniform float uThickness;uniform float uGlow;
out vec4 outColor;
float roundedBox(vec2 p,vec2 b,float r){vec2 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}
float loopPosition(vec2 p,vec2 b,float r){
  vec2 inner=b-r;float arc=1.5707963*r;float quarter=inner.x+inner.y+arc;vec2 a=abs(p);vec2 q=a-inner;
  float s=q.x>0.&&q.y>0.?inner.y+atan(q.y,q.x)*r:(q.x>q.y?min(a.y,inner.y):inner.y+arc+inner.x-min(a.x,inner.x));
  if(p.x<0.)s=p.y>=0.?2.*quarter-s:2.*quarter+s;else if(p.y<0.)s=4.*quarter-s;
  return s/max(4.*quarter,.0001);}
float lobe(float position,float center){float gap=abs(fract(position-center+.5)-.5);return 1.-smoothstep(uWindow.x,uWindow.x+uWindow.y,gap);}
void main(){
  vec2 p=gl_FragCoord.xy-uCenter;float d=roundedBox(p,uHalf,uRadius);float position=loopPosition(p,uHalf,uRadius);
  float key=lobe(position,uSpot);float back=lobe(position,uSpot+.5);float streak=key+back*.45;
  float width=max(uThickness*uPx*mix(1.,max(key,back),.6),.35);
  float band=smoothstep(-width-.6,-width+.6,d)*(1.-smoothstep(-.6,.6,d));
  float hair=smoothstep(-uPx-.6,-uPx+.6,d)*(1.-smoothstep(-.6,.6,d));
  float inside=1.-smoothstep(-.6,.6,d);vec2 pool=(p-uEntry)/(uHalf.y*vec2(1.6,1.1));
  float glow=streak*.2*exp(-abs(d+width*.5)/(5.*uPx))+inside*.08*exp(-dot(pool,pool));
  float light=clamp((band*streak+glow*uGlow)*uIntensity,0.,1.);
  vec4 base=vec4(uBase,1.)*hair*.6;
  outColor=vec4(uLine,1.)*light+base*(1.-light);}`;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), wrap = (v) => v - Math.floor(v);

const loopAt = (x, y, hx, hy, r) => {
  const ix = hx - r, iy = hy - r, arc = Math.PI / 2 * r, q = ix + iy + arc, ax = Math.abs(x), ay = Math.abs(y), qx = ax - ix, qy = ay - iy;
  let s = qx > 0 && qy > 0 ? iy + Math.atan2(qy, qx) * r : qx > qy ? Math.min(ay, iy) : iy + arc + ix - Math.min(ax, ix);
  if (x < 0) s = y >= 0 ? 2 * q - s : 2 * q + s; else if (y < 0) s = 4 * q - s;
  return wrap(s / Math.max(4 * q, 0.0001));
};
const rimPoint = (pos, hx, hy, r) => {
  const ix = hx - r, iy = hy - r, arc = Math.PI / 2 * r, q = ix + iy + arc; let s = wrap(pos) * 4 * q, sx = 1, sy = 1;
  if (s > 3 * q) { s = 4 * q - s; sy = -1; } else if (s > 2 * q) { s -= 2 * q; sx = sy = -1; } else if (s > q) { s = 2 * q - s; sx = -1; }
  let x = ix - (s - iy - arc), y = hy;
  if (s <= iy) { x = hx; y = s; } else if (s <= iy + arc) { const a = (s - iy) / Math.max(r, 0.0001); x = ix + Math.cos(a) * r; y = iy + Math.sin(a) * r; }
  return [x * sx, y * sy];
};

export function specular(buttons, opts) {
  const o = Object.assign({ line: [1, 1, 1], base: [0.55, 0.52, 0.52], intensity: 1, idle: 0.42, size: 14, fade: 40, thickness: 1.5, glow: 1.3, proximity: 260, touch: false }, opts || {});
  const gc = document.createElement("canvas"), gl = gc.getContext("webgl2", { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false, preserveDrawingBuffer: true });
  if (!gl) return;
  const U = {}; let lost = false;
  const init = () => {
  const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); return x; }, pr = gl.createProgram();
  gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.bindAttribLocation(pr, 0, "a"); gl.linkProgram(pr);
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return false;
  ["uCenter", "uHalf", "uRadius", "uPx", "uSpot", "uEntry", "uLine", "uBase", "uIntensity", "uWindow", "uThickness", "uGlow"].forEach((n) => { U[n] = gl.getUniformLocation(pr, n); });
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.useProgram(pr); return true;
  };
  if (!init()) return;
  const ptr = { x: 0, y: 0, known: false }, wakes = [];

  buttons.forEach((el) => {
    const cv = document.createElement("canvas"), cx = cv.getContext("2d"), v = { w: 1, h: 1, k: 1 }, st = { spot: 0, level: o.idle, press: 0, ready: false };
    cv.className = "sp-light"; cv.setAttribute("aria-hidden", "true"); el.prepend(cv); el.classList.add("sp-on");
    let raf = 0, last = 0, vis = false;
    const rad = () => Math.min(v.w, v.h) / 2;
    const rest = () => { const r = rad(), i = r * (1 - Math.SQRT1_2); return loopAt(i - v.w / 2, v.h / 2 - i, v.w / 2, v.h / 2, r); };
    // en táctil no hay cursor: el botón se enciende al acercarse al centro de la pantalla y la luz recorre su canto con el scroll
    const drift = () => {
      const b = el.getBoundingClientRect(), vh = innerHeight, t = clamp(1.28 - Math.abs(b.top + b.height / 2 - vh * 0.54) / (vh * 0.36), 0, 1);
      return { spot: wrap(rest() + scrollY / vh * 0.62), near: t * t * (3 - 2 * t) };
    };
    const aim = () => {
      if (!ptr.known) return o.touch ? drift() : null;
      const b = el.getBoundingClientRect(), hx = v.w / 2, hy = v.h / 2, x = ptr.x - b.left - b.width / 2, y = b.top + b.height / 2 - ptr.y;
      const dist = Math.hypot(Math.max(Math.abs(x) - hx, 0), Math.max(Math.abs(y) - hy, 0)), t = clamp(1 - dist / o.proximity, 0, 1), near = t * t * (3 - 2 * t), n = loopAt(x, y, hx, hy, rad());
      if (dist > 0) return { spot: n, near };
      const dep = clamp(Math.min(hx - Math.abs(x), hy - Math.abs(y)) / (hy * 0.8), 0, 1), sway = rest() - x / hx * 0.06 - y / hy * 0.02, off = sway - n - Math.round(sway - n);
      return { spot: wrap(n + off * dep * dep * (3 - 2 * dep)), near };
    };
    const draw = () => {
      if (lost) return;
      const W = cv.width, H = cv.height;
      if (gc.width < W) gc.width = W; if (gc.height < H) gc.height = H;
      gl.viewport(0, 0, W, H); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      const sx = W / (v.w + PAD * 2), sy = H / (v.h + PAD * 2), r = rad(), [rx, ry] = rimPoint(st.spot, v.w / 2, v.h / 2, r), l = Math.max(Math.hypot(rx, ry), 0.0001), pull = 1 - Math.min(0.35 * v.h / 2, l) / l;
      gl.uniform2f(U.uCenter, (PAD + v.w / 2) * sx, (PAD + v.h / 2) * sy); gl.uniform2f(U.uHalf, v.w / 2 * sx, v.h / 2 * sy); gl.uniform1f(U.uRadius, r * sx); gl.uniform1f(U.uPx, v.k);
      gl.uniform1f(U.uSpot, st.spot); gl.uniform2f(U.uEntry, rx * pull * sx, ry * pull * sy); gl.uniform3fv(U.uLine, o.line); gl.uniform3fv(U.uBase, o.base);
      gl.uniform1f(U.uIntensity, o.intensity * (st.level + st.press * 0.8)); gl.uniform2f(U.uWindow, o.size / 360 + st.press * 0.06, o.fade / 360 + 0.0001);
      gl.uniform1f(U.uThickness, o.thickness); gl.uniform1f(U.uGlow, o.glow); gl.drawArrays(gl.TRIANGLES, 0, 3);
      cx.clearRect(0, 0, W, H); cx.drawImage(gc, 0, gc.height - H, W, H, 0, 0, W, H);
    };
    const frame = (now) => {
      raf = 0; if (!vis) return;
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 1 / 60, a = aim(); last = now;
      if (!st.ready) { st.spot = rest(); st.ready = true; }
      let df = (a && a.near > 0 ? a.spot : rest()) - st.spot; df -= Math.round(df); st.spot = wrap(st.spot + df * (1 - Math.exp(-dt * 8)));
      const lv = o.idle + (1 - o.idle) * (a ? a.near : 0); st.level += (lv - st.level) * (1 - Math.exp(-dt * 7)); st.press *= Math.exp(-dt * 5);
      draw();
      if (Math.abs(df) > 0.0002 || Math.abs(lv - st.level) > 0.001 || st.press > 0.002) raf = requestAnimationFrame(frame); else last = 0;
    };
    const wake = () => { if (!raf && vis) raf = requestAnimationFrame(frame); };
    new ResizeObserver(() => { v.w = Math.max(1, el.offsetWidth); v.h = Math.max(1, el.offsetHeight); v.k = Math.min(devicePixelRatio || 1, 3); cv.width = Math.round((v.w + PAD * 2) * v.k); cv.height = Math.round((v.h + PAD * 2) * v.k); if (st.ready) draw(); wake(); }).observe(el);
    new IntersectionObserver((es) => { vis = es[es.length - 1].isIntersecting; if (vis) { last = 0; wake(); } }).observe(el);
    el.addEventListener("pointerdown", (e) => { ptr.x = e.clientX; ptr.y = e.clientY; ptr.known = true; st.press = 1; wake(); });
    wakes.push(wake);
  });
  const all = () => wakes.forEach((f) => f());
  // sin memoria gráfica, cada botón conserva su último dibujo hasta que se recupera
  gc.addEventListener("webglcontextlost", (e) => { e.preventDefault(); lost = true; });
  gc.addEventListener("webglcontextrestored", () => { lost = false; if (init()) all(); });
  addEventListener("pointermove", (e) => { if (e.pointerType !== "mouse") return; ptr.x = e.clientX; ptr.y = e.clientY; ptr.known = true; all(); }, { passive: true });
  ["pointerup", "pointercancel"].forEach((n) => addEventListener(n, (e) => { if (e.pointerType !== "mouse") { ptr.known = false; all(); } }, { passive: true }));
  if (o.touch) { addEventListener("scroll", all, { passive: true }); addEventListener("resize", all); }
  document.documentElement.addEventListener("pointerleave", () => { ptr.known = false; all(); });
}
