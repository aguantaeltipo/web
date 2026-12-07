/* Aguanta el tipo — escenas 3D (Three.js r169, local)
   1) Portada: el símbolo )( en vidrio rojo, delante del titular, que se refracta a través.
   2) Proceso: un metro rojo que se estira al deslizar y va enseñando los pasos. */
import * as THREE from "./vendor/three.module.min.js";

const html = document.documentElement;
const RM = html.classList.contains("rm");
const FINE = matchMedia("(hover:hover) and (pointer:fine)").matches;
// en táctil (móvil) se renderiza a menos resolución: la memoria del iPhone es justa y el texto ya es HTML nítido
const PXR = Math.min(window.devicePixelRatio || 1, FINE ? 2 : 1.5);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const RED = "#DD0C19";

function canGL() {
  try { return !!document.createElement("canvas").getContext("webgl2"); } catch (e) { return false; }
}

// ── el símbolo: dos trazos cuadráticos del logotipo original ─────────────
const PL = [[160, 144.7], [925, 1034.5], [160, 1938.9]];
const PR = [[1451, 144.7], [686, 1034.5], [1451, 1938.9]];
const SW = 311.1, CX = 806, CY = 1041.8, U = 1 / 1998;

function quad(P, t) {
  const m = 1 - t;
  return [m * m * P[0][0] + 2 * m * t * P[1][0] + t * t * P[2][0], m * m * P[0][1] + 2 * m * t * P[1][1] + t * t * P[2][1]];
}
function quadD(P, t) {
  const m = 1 - t;
  return [2 * m * (P[1][0] - P[0][0]) + 2 * t * (P[2][0] - P[1][0]), 2 * m * (P[1][1] - P[0][1]) + 2 * t * (P[2][1] - P[1][1])];
}

/* Barrido de una sección superelíptica a lo largo del trazo: de frente la silueta
   es exactamente el logotipo; de lado, un canto redondeado que refracta como el vidrio. */
function sweep(P, depth, N = 110, M = 48, n = 3.2) {
  const pos = [], idx = [];
  const w = SW * U / 2, h = depth / 2;
  const ring = [];
  for (let j = 0; j < M; j++) {
    const th = (j / M) * Math.PI * 2, c = Math.cos(th), s = Math.sin(th);
    ring.push([Math.sign(c) * Math.pow(Math.abs(c), 2 / n) * w, Math.sign(s) * Math.pow(Math.abs(s), 2 / n) * h]);
  }
  const frames = [];
  for (let i = 0; i <= N; i++) {
    const t = i / N, p = quad(P, t), d = quadD(P, t);
    const x = (p[0] - CX) * U, y = -(p[1] - CY) * U;
    let tx = d[0], ty = -d[1]; const l = Math.hypot(tx, ty); tx /= l; ty /= l;
    const nx = -ty, ny = tx;
    frames.push([x, y, nx, ny, tx, ty]);
    for (let j = 0; j < M; j++) pos.push(x + nx * ring[j][0], y + ny * ring[j][0], ring[j][1]);
  }
  for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) {
    const a = i * M + j, b = i * M + ((j + 1) % M), c = (i + 1) * M + j, d = (i + 1) * M + ((j + 1) % M);
    idx.push(a, b, c, b, d, c);
  }
  // tapas planas (corte recto, como el trazo original)
  [[0, -1], [N, 1]].forEach(([i, dir]) => {
    const [x, y, nx, ny] = frames[i], base = pos.length / 3;
    pos.push(x, y, 0);
    for (let j = 0; j < M; j++) pos.push(x + nx * ring[j][0], y + ny * ring[j][0], ring[j][1]);
    for (let j = 0; j < M; j++) {
      const a = base + 1 + j, b = base + 1 + ((j + 1) % M);
      if (dir > 0) idx.push(base, a, b); else idx.push(base, b, a);
    }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}
function symbolGeometry(depth = 0.13) {
  const a = sweep(PL, depth), b = sweep(PR, depth);
  const pa = a.attributes.position.array, pb = b.attributes.position.array;
  const pos = new Float32Array(pa.length + pb.length); pos.set(pa); pos.set(pb, pa.length);
  const na = a.attributes.normal.array, nb = b.attributes.normal.array;
  const nor = new Float32Array(na.length + nb.length); nor.set(na); nor.set(nb, na.length);
  const off = pa.length / 3, ia = Array.from(a.index.array), ib = Array.from(b.index.array, (v) => v + off);
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.BufferAttribute(nor, 3));
  g.setIndex(ia.concat(ib));
  return g;
}

// ── estudio de luz (entorno) para reflejos limpios ───────────────────────
function studioEnv(renderer, warm = false) {
  const s = new THREE.Scene();
  const room = new THREE.Mesh(new THREE.BoxGeometry(12, 12, 12), new THREE.MeshBasicMaterial({ color: 0x9a9a9a, side: THREE.BackSide }));
  s.add(room);
  const panel = (w, h, x, y, z, k, col) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(col || 0xffffff).multiplyScalar(k), side: THREE.DoubleSide }));
    m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m);
  };
  panel(8, 2.4, 0, 5.6, 1, 7);          // cenital
  panel(2.2, 7, -5.6, 0.5, 2, 4.5);     // lateral izq.
  panel(2.2, 7, 5.6, 0.5, -1, 3);       // lateral der.
  panel(6, 1.2, 0, 1.5, 5.8, 2.5);      // frontal suave
  panel(5, 3, 0, -5.6, 0, 0.04, 0x000000); // suelo oscuro: da contraste a los cantos
  panel(3, 6, 0, 0, -5.8, 0.06, 0x000000);
  if (warm) panel(3, 3, 4, -2, 4, 1.2, 0xffe6e6);
  const pm = new THREE.PMREMGenerator(renderer);
  const tex = pm.fromScene(s, 0.035).texture;
  pm.dispose();
  return tex;
}

function viewSize(cam, dist) {
  const h = 2 * dist * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
  return [h * cam.aspect, h];
}

function visible(el, cb) {
  if (!("IntersectionObserver" in window)) { cb(true); return; }
  new IntersectionObserver((es) => es.forEach((e) => cb(e.isIntersecting)), { rootMargin: "120px 0px" }).observe(el);
}

/* ═════════════════════════ 1 · PORTADA ═════════════════════════ */
async function heroScene(hero) {
  const cv = hero.querySelector(".hero-cv");
  const h1 = hero.querySelector(".hero-h, .lh");
  const intro = hero.querySelector(".hero-intro");
  // lienzo transparente encima del titular: el texto que se ve es el de la página (nítido a cualquier
  // resolución) y el lienzo solo pinta el vidrio, que refracta una copia del titular
  const renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(PXR);
  renderer.setClearColor(0xffffff, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 1.0;

  const scene = new THREE.Scene();
  scene.environment = studioEnv(renderer, true);

  const cam = new THREE.PerspectiveCamera(22, 1, 0.1, 100);
  cam.position.set(0, 0, 14);

  // copia del titular en una textura: solo existe para la refracción (pasada de transmisión);
  // en la pasada principal no pinta color, así que fuera del vidrio se ve el texto real
  const tc = document.createElement("canvas"), ctx = tc.getContext("2d");
  const tex = new THREE.CanvasTexture(tc);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  const plane = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }));
  plane.onBeforeRender = (r) => { plane.material.colorWrite = r.getRenderTarget() !== null; };
  scene.add(plane);

  try { await document.fonts.load('700 100px "InterD"'); } catch (e) {}

  const glass = new THREE.MeshPhysicalMaterial({
    color: 0xffeef0, metalness: 0, roughness: 0.04,
    transmission: 1, thickness: 0.22, ior: 1.5,
    attenuationColor: new THREE.Color("#f0121f"), attenuationDistance: 0.5,
    specularIntensity: 1, specularColor: new THREE.Color(0xffffff),
    clearcoat: 1, clearcoatRoughness: 0.05,
    envMapIntensity: 1.5, dispersion: 0.35
  });
  const geo = symbolGeometry(0.12);

  // composición: posición (fracción de pantalla), altura (fracción del alto), giros y profundidad
  const LAYS = {
    home: {
      wide: [
        { x: 0.64, y: 0.45, h: 0.56, rz: -0.62, ry: 0.26, rx: 0.08, z: 1.6 },
        { x: 0.875, y: 0.66, h: 0.36, rz: 0.06, ry: -0.32, rx: -0.06, z: 2.2 }
      ],
      tall: [
        { x: 0.60, y: 0.58, h: 0.32, rz: -0.55, ry: 0.26, rx: 0.08, z: 1.6 },
        { x: 0.30, y: 0.80, h: 0.17, rz: 0.06, ry: -0.32, rx: -0.06, z: 2.2 }
      ]
    },
    // páginas legales: un solo símbolo, a la derecha del titular
    legal: {
      wide: [{ x: 0.76, y: 0.54, h: 0.56, rz: -0.42, ry: 0.28, rx: 0.06, z: 1.6 }],
      tall: [{ x: 0.72, y: 0.4, h: 0.4, rz: -0.42, ry: 0.28, rx: 0.06, z: 1.6 }]
    },
    // páginas de servicio: solo el símbolo grande, a la derecha
    svc: {
      wide: [{ x: 0.76, y: 0.5, h: 0.6, rz: -0.5, ry: 0.26, rx: 0.08, z: 1.6 }],
      tall: [{ x: 0.66, y: 0.26, h: 0.3, rz: -0.45, ry: 0.26, rx: 0.08, z: 1.6 }]
    }
  };
  const LAY = LAYS[hero.dataset.glass] || LAYS.home;
  // sombra: el mismo símbolo, desenfocado y teñido, como la luz que atraviesa el vidrio
  const shc = document.createElement("canvas"); shc.width = 512; shc.height = 640;
  const sx = shc.getContext("2d");
  sx.filter = "blur(22px)";
  sx.translate(256 - 806 * 0.24, 320 - 1041.8 * 0.24); sx.scale(0.24, 0.24);
  sx.strokeStyle = "rgba(221,12,25,.9)"; sx.lineWidth = SW;
  sx.stroke(new Path2D("M160 144.7 Q925 1034.5 160 1938.9")); sx.stroke(new Path2D("M1451 144.7 Q686 1034.5 1451 1938.9"));
  const shTex = new THREE.CanvasTexture(shc); shTex.colorSpace = THREE.SRGBColorSpace;
  const shGeo = new THREE.PlaneGeometry(512 / (1998 * 0.24), 640 / (1998 * 0.24));
  const objs = LAY.wide.map((L, i) => {
    const m = new THREE.Mesh(geo, glass.clone());
    const sh = new THREE.Mesh(shGeo, new THREE.MeshBasicMaterial({ map: shTex, transparent: true, depthWrite: false, toneMapped: false, opacity: 0.22 }));
    scene.add(sh); scene.add(m);
    return { m, sh, i, ph: i * 2.1, cur: { x: 0, y: 0, rx: 0, ry: 0 }, spin: 0, sv: 0, tilt: 0, tv: 0, pr: 0, base: null };
  });

  let W = 1, H = 1, lay = LAY.wide;

  function drawText() {
    const r = hero.getBoundingClientRect();
    // escala uniforme con tope de 4096 px: si solo se recortara el ancho, la parte de abajo quedaría vacía (negra)
    const s = Math.min(PXR, 4096 / r.width, 4096 / r.height);
    const cw = Math.round(r.width * s), ch = Math.round(r.height * s);
    tc.width = cw; tc.height = ch;
    const k = cw / r.width;
    ctx.setTransform(k, 0, 0, k, 0, 0);
    ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, r.width, r.height);
    const fs = parseFloat(getComputedStyle(h1).fontSize);
    ctx.font = `700 ${fs}px "InterD"`;
    if ("letterSpacing" in ctx) ctx.letterSpacing = (-0.02 * fs).toFixed(2) + "px";
    ctx.textBaseline = "alphabetic";
    const m = ctx.measureText("Hg");
    const fa = m.fontBoundingBoxAscent || fs * 0.97, fd = m.fontBoundingBoxDescent || fs * 0.24;
    h1.querySelectorAll(".hl").forEach((hl) => {
      const rr = hl.getBoundingClientRect();
      const base = rr.top - r.top + (rr.height - (fa + fd)) / 2 + fa;
      hl.childNodes.forEach((n) => {
        const txt = n.textContent; if (!txt.trim()) return;
        const range = document.createRange(); range.selectNodeContents(n);
        const nr = range.getBoundingClientRect();
        ctx.fillStyle = n.nodeType === 1 && n.classList.contains("amp") ? RED : "#000";
        ctx.fillText(txt.replace(/\s+$/, ""), nr.left - r.left, base);
      });
    });
    tex.needsUpdate = true;
  }

  function layout() {
    const r = hero.getBoundingClientRect();
    W = r.width; H = r.height;
    renderer.setSize(W, H, false);
    cam.aspect = W / H; cam.updateProjectionMatrix();
    const [vw, vh] = viewSize(cam, cam.position.z);
    plane.scale.set(vw, vh, 1);
    lay = W / H > 1.05 ? LAY.wide : LAY.tall;
    // en vertical (móvil, tableta) los símbolos viven en el hueco entre el titular y la frase:
    // el grande pisa un poco el titular (para que se vea la refracción) y nunca toca la frase
    if (lay === LAY.tall && intro && h1) {
      const hr = h1.getBoundingClientRect(), ir = intro.getBoundingClientRect();
      const top = hr.bottom - r.top, band = Math.max(120, ir.top - r.top - top);
      const big = Math.min(band * 0.66, W * 0.82), small = band * 0.22;
      lay = [
        { x: 0.48, y: (top + band * 0.55) / H, h: big / H, rz: -0.3, ry: 0.22, rx: 0.08, z: 1.6 },
        { x: 0.83, y: (top + band * 0.12) / H, h: small / H, rz: 0.16, ry: -0.26, rx: -0.06, z: 2.2 }
      ];
    }
    // servicios en vertical: el vidrio ocupa el hueco que queda bajo la entradilla
    if (lay === LAY.tall && hero.dataset.glass === "svc") {
      const ld = hero.querySelector(".case-lead");
      const top = ld ? ld.getBoundingClientRect().bottom - r.top : 0, band = H - top;
      if (ld && band > 160) {
        const big = Math.min(band * 0.66, W * 0.6);  // de frente el símbolo ocupa casi tanto de ancho como de alto
        lay = [{ x: 0.5, y: (top + band * 0.5) / H, h: big / H, rz: -0.45, ry: 0.26, rx: 0.08, z: 1.6 }];
      }
    }
    objs.forEach((o) => {
      const L = lay[o.i], d = cam.position.z - L.z, [w2, h2] = viewSize(cam, d);
      o.base = { x: (L.x - 0.5) * w2, y: (0.5 - L.y) * h2, z: L.z, s: L.h * h2, rz: L.rz, ry: L.ry, rx: L.rx, w2, h2 };
    });
    // mismo rojo en todos: el color del vidrio depende del grosor, así que la absorción va en proporción al tamaño
    const sMax = Math.max(...objs.map((o) => o.base.s));
    objs.forEach((o) => { o.m.material.attenuationDistance = 0.5 * (o.base.s / sMax); });
    drawText();
  }

  // cursor: posición, y velocidad para dar impulso a los símbolos cercanos
  let px = 0, py = 0, tpx = 0, tpy = 0, hasPtr = false, vx = 0, vy = 0, lastE = 0, seen = false;
  const track = (e) => {
    const r = hero.getBoundingClientRect();
    const nx = ((e.clientX - r.left) / r.width) * 2 - 1, ny = ((e.clientY - r.top) / r.height) * 2 - 1;
    const now = performance.now(), dt = Math.max(8, now - lastE) / 1000;
    if (now - lastE < 120) { vx = lerp(vx, clamp((nx - tpx) / dt, -4, 4), 0.35); vy = lerp(vy, clamp((ny - tpy) / dt, -4, 4), 0.35); }
    lastE = now; tpx = nx; tpy = ny;
    // primer movimiento: el puntero parte de donde está el cursor (no del centro) y sin impulso
    if (!seen) { seen = true; px = tpx; py = tpy; vx = vy = 0; }
    hasPtr = e.clientY > r.top && e.clientY < r.bottom;
  };
  if (FINE) window.addEventListener("pointermove", track, { passive: true });
  // pantallas táctiles: deslizar para bajar NO mueve el vidrio (en iPhone cada gesto de scroll empieza con un toque);
  // solo un toque de verdad (sin arrastrar) le da un giro suave
  let kick = 0, touchT = 0, downX = 0, downY = 0, downT = 0;
  if (!FINE) {
    hero.addEventListener("pointerdown", (e) => { downX = e.clientX; downY = e.clientY; downT = performance.now(); }, { passive: true });
    hero.addEventListener("pointerup", (e) => {
      if (performance.now() - downT > 300 || Math.hypot(e.clientX - downX, e.clientY - downY) > 8) return;
      const r = hero.getBoundingClientRect(), nx = ((e.clientX - r.left) / r.width) * 2 - 1;
      objs.forEach((o) => { o.sv += (nx < (o.base ? o.base.x / (o.base.w2 / 2) : 0) ? -1 : 1) * 1.1; o.tv += 0.25; });
    }, { passive: true });
  }
  // con ratón, menos recorrido: el símbolo acompaña al cursor sin sobreactuar
  const AMP = FINE ? 0.5 : 1, IMP = FINE ? 0.3 : 1, VMAX = FINE ? 1.2 : 4;
  // suavizado: con ratón todo sigue al cursor con más retardo, sin tirones
  const SM = FINE ? 0.045 : 0.09, SR = FINE ? 0.035 : 0.07;

  const t0 = performance.now();
  let tPrev = t0;
  function frame(now) {
    const t = (now - t0) / 1000, dt = Math.min(0.05, Math.max(0.001, (now - tPrev) / 1000)); tPrev = now;
    const intro = RM ? 1 : ease(clamp((t - 0.15) / 1.6, 0, 1));
    const r = hero.getBoundingClientRect();
    const sp = clamp(-r.top / Math.max(1, r.height), 0, 1);
    px = lerp(px, tpx, 0.08); py = lerp(py, tpy, 0.08);
    vx *= 0.9; vy *= 0.9;
    if (!FINE && hasPtr && now - touchT > 900) hasPtr = false;
    // táctil: la velocidad del scroll da un empujón de giro (con tope, para que no se desboque)
    const sk = clamp(kick, -60, 60); kick = 0;
    // táctil: sin cursor que mirar, el vidrio se exhibe solo, girando despacio para enseñar volumen y brillos
    const show = FINE || RM ? 0 : 1;
    // al bajar, en táctil el vidrio apenas gira ni se desplaza: acompaña, no se mueve de golpe
    const SPK = show ? 0.3 : 1;
    objs.forEach((o) => {
      const b = o.base, k = 1 + o.i * 0.35;
      let ox = 0, oy = 0, lx = 0, ly = 0, tp = 0;
      // proximidad suavizada: al entrar o salir el cursor la reacción crece y se apaga poco a poco
      // (sin esto, el primer movimiento hacía saltar escala y giro de golpe: el «espasmo»)
      const step = 1 - Math.pow(1 - 0.06, dt * 60);
      if (hasPtr && !RM) {
        const wx = px * b.w2 / 2, wy = -py * b.h2 / 2, dx = b.x - wx, dy = b.y - wy, dist = Math.hypot(dx, dy);
        // proximidad: cada símbolo reacciona al cursor que tiene cerca, sea grande o pequeño
        const reach = Math.max(b.s * 1.5, b.h2 * 0.42);
        tp = Math.exp(-Math.pow(dist / reach, 2));
        o.pr = lerp(o.pr, tp, step);
        const prox = o.pr;
        const R = reach * 0.8;
        if (dist < R) { const f = Math.pow(1 - dist / R, 2) * b.s * 0.24 * AMP; ox = (dx / (dist || 1)) * f; oy = (dy / (dist || 1)) * f; }
        // mira hacia el cursor
        lx = clamp(-dx / reach, -1, 1); ly = clamp(-dy / reach, -1, 1);
        // impulso: al pasar rápido cerca, gira y luego vuelve con un rebote suave
        // con ratón el empujón tiene tope: pasar rápido no lo dispara, solo lo mece
        o.sv += clamp(vx, -VMAX, VMAX) * prox * dt * 1.6 * IMP; o.tv += -clamp(vy, -VMAX, VMAX) * prox * dt * 0.9 * IMP;
      } else o.pr = lerp(o.pr, 0, step);
      const prox = o.pr;
      if (show && sk) o.sv += sk * 0.0025 * (o.i ? -1 : 1);
      // muelle amortiguado hacia la posición de reposo (más suelto en táctil, para que el giro luzca)
      const kS = show ? 9 : 10, kD = show ? 2.2 : 5.2;
      o.sv += (-o.spin * kS - o.sv * kD) * dt; o.spin += o.sv * dt;
      o.tv += (-o.tilt * kS - o.tv * kD) * dt; o.tilt += o.tv * dt;
      const lim = FINE ? 0.22 : 0.35;
      o.spin = clamp(o.spin, -lim, lim); o.tilt = clamp(o.tilt, -lim * 0.5, lim * 0.5);
      o.cur.x = lerp(o.cur.x, ox, SM); o.cur.y = lerp(o.cur.y, oy, SM);
      o.cur.rx = lerp(o.cur.rx, (-ly * 0.42 * prox + py * 0.18) * AMP, SR);
      o.cur.ry = lerp(o.cur.ry, (lx * 0.62 * prox + px * 0.28) * AMP, SR);
      const fl = RM ? 0 : Math.sin(t * 0.75 + o.ph) * (show ? 0.06 : 0.04) * b.s, fx = RM ? 0 : Math.cos(t * 0.52 + o.ph) * 0.018 * b.s;
      o.m.position.set(b.x + o.cur.x + fx, b.y + o.cur.y + fl + sp * b.h2 * 0.22 * k * SPK, b.z);
      const s = b.s * (0.55 + 0.45 * intro) * (1 + prox * 0.035) * (1 + show * 0.025 * Math.sin(t * 0.9 + o.ph));
      o.m.scale.setScalar(s);
      o.m.rotation.set(
        b.rx + o.cur.rx + o.tilt + (RM ? 0 : Math.sin(t * 0.5 + o.ph) * (0.06 + show * 0.06)),
        b.ry + o.cur.ry + o.spin + (1 - intro) * 1.6 + sp * 0.9 * k * SPK + show * Math.sin(t * 0.42 + o.ph) * 0.2,
        b.rz + (RM ? 0 : Math.sin(t * 0.4 + o.ph) * 0.05) - sp * 0.35 * k * SPK - o.spin * 0.12
      );
      const pz = cam.position.z / (cam.position.z - o.m.position.z);
      o.sh.position.set(o.m.position.x * pz + s * 0.07, o.m.position.y * pz - s * 0.11, 0.01);
      o.sh.scale.set(s * pz * Math.max(0.35, Math.abs(Math.cos(o.m.rotation.y))), s * pz, 1);
      o.sh.rotation.z = o.m.rotation.z;
      o.sh.material.opacity = 0.2 * intro;
    });
    renderer.render(scene, cam);
  }

  layout();
  frame(performance.now());
  hero.classList.add("gl"); hero.classList.remove("nogl");

  let run = false, raf = 0;
  const loop = (now) => { frame(now); raf = run ? requestAnimationFrame(loop) : 0; };
  const setRun = (v) => { run = v && !RM && !document.hidden; if (run && !raf) raf = requestAnimationFrame(loop); };
  let inView = true;
  visible(hero, (v) => { inView = v; setRun(v); });
  document.addEventListener("visibilitychange", () => setRun(inView));
  let rt;
  window.addEventListener("resize", () => { clearTimeout(rt); rt = setTimeout(() => { layout(); frame(performance.now()); }, 120); });
  document.fonts && document.fonts.addEventListener && document.fonts.addEventListener("loadingdone", () => { drawText(); if (!run) frame(performance.now()); });
}

/* ═════════════════════════ 2 · EL METRO ═════════════════════════ */
function roundedRect(x, y, w, h, r) {
  const s = new THREE.Shape();
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
  return s;
}

// el logotipo )( en blanco, impreso sobre la cara roja (calcomanía transparente)
function logoDecal() {
  const c = document.createElement("canvas"); c.width = c.height = 1024;
  const g = c.getContext("2d");
  g.save(); const k = 0.31; g.translate(512 - 806 * k, 512 - 1041.8 * k); g.scale(k, k);
  g.strokeStyle = "#fff"; g.lineWidth = SW; g.lineCap = "butt";
  g.stroke(new Path2D("M160 144.7 Q925 1034.5 160 1938.9")); g.stroke(new Path2D("M1451 144.7 Q686 1034.5 1451 1938.9"));
  g.restore();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}

/* Cinta métrica: 1 unidad de mundo = 5 cm. El cero está en el gancho (borde derecho de la textura).
   Milímetros arriba y abajo, medio centímetro más largo, un número por centímetro y cada 10 cm en rojo. */
const CM_U = 5, LTEX = 16;
function rulerTexture() {
  // 80 cm × 2,5 cm a la misma escala en los dos ejes (≈102 px por cm), para que nada se deforme
  const c = document.createElement("canvas"); c.width = 8192; c.height = 256;
  const g = c.getContext("2d"), H = c.height;
  const bgr = g.createLinearGradient(0, 0, 0, H);
  bgr.addColorStop(0, "#a7a9ad"); bgr.addColorStop(0.025, "#ecebe6"); bgr.addColorStop(0.06, "#faf9f5");
  bgr.addColorStop(0.94, "#faf9f5"); bgr.addColorStop(0.975, "#ecebe6"); bgr.addColorStop(1, "#a7a9ad");
  g.fillStyle = bgr; g.fillRect(0, 0, c.width, H);
  const pxcm = c.width / (LTEX * CM_U), mm = pxcm / 10;
  const X = (n) => c.width - n * mm;            // n en milímetros desde el gancho
  g.textAlign = "center"; g.textBaseline = "alphabetic";
  for (let n = 0; n <= LTEX * CM_U * 10; n++) {
    const x = X(n), cm = n % 10 === 0, half = n % 5 === 0;
    g.fillStyle = "#151515";
    const w = cm ? 3.2 : half ? 2.6 : 2;
    const top = cm ? 58 : half ? 40 : 24, bot = cm ? 34 : half ? 26 : 16;
    g.fillRect(x - w / 2, 7, w, top);
    g.fillRect(x - w / 2, H - 7 - bot, w, bot);
    if (cm && n > 0) {
      const v = n / 10, tx = x - pxcm * 0.5;
      const draw = (col) => { g.save(); g.translate(tx, 168); g.scale(0.74, 1); g.fillStyle = col; g.fillText(String(v), 0, 0); g.restore(); };
      g.font = '700 92px "Inter", sans-serif';
      if (v % 10 === 0) { g.fillStyle = RED; g.fillRect(x - pxcm + 8, 92, pxcm - 16, 90); draw("#fff"); }
      else draw(v % 5 === 0 ? RED : "#151515");
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 16; t.wrapS = THREE.ClampToEdgeWrapping;
  return t;
}

function roundBox(w, h, d, r) {
  const g = new THREE.ExtrudeGeometry(roundedRect(-w / 2, -h / 2, w, h, Math.min(r, w / 2 - 1e-3, h / 2 - 1e-3)), { depth: d - 2 * r * 0.6, bevelEnabled: true, bevelThickness: r * 0.6, bevelSize: r * 0.5, bevelSegments: 6, curveSegments: 12 });
  g.translate(0, 0, -(d - 2 * r * 0.6) / 2);
  return g;
}

function tapeScene(sec) {
  const pin = sec.querySelector(".tape-pin"), cv = sec.querySelector(".tape-cv");
  const list = sec.querySelector(".tape-steps"), items = Array.from(list.querySelectorAll("li"));

  const renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true });
  renderer.setPixelRatio(PXR);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.setClearColor(0xffffff, 0);

  const scene = new THREE.Scene();
  scene.environment = studioEnv(renderer);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.VSMShadowMap;
  const key = new THREE.DirectionalLight(0xffffff, 1.1); key.position.set(-3, 6, 6); scene.add(key); scene.add(key.target);
  key.castShadow = true; key.shadow.mapSize.set(FINE ? 2048 : 1024, FINE ? 2048 : 1024); key.shadow.radius = 14; key.shadow.blurSamples = 20; key.shadow.bias = -0.0004;
  const rim = new THREE.DirectionalLight(0xffffff, 0.6); rim.position.set(5, 2, -3); scene.add(rim);

  const cam = new THREE.PerspectiveCamera(24, 1, 0.1, 100);
  cam.position.set(0, 2.6, 14); cam.lookAt(0, 0, 0);

  const shell = new THREE.MeshPhysicalMaterial({ color: RED, roughness: 0.3, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.12, envMapIntensity: 0.95 });
  const rubber = new THREE.MeshPhysicalMaterial({ color: 0x151515, roughness: 0.78, metalness: 0, envMapIntensity: 0.6 });
  const steel = new THREE.MeshPhysicalMaterial({ color: 0x8b8e93, roughness: 0.26, metalness: 1, envMapIntensity: 1.2 });
  const chrome = new THREE.MeshPhysicalMaterial({ color: 0xe4e4e4, roughness: 0.12, metalness: 1, envMapIntensity: 1.4 });

  const rig = new THREE.Group(); scene.add(rig);
  const caseG = new THREE.Group(); rig.add(caseG);

  // carcasa: cuadrado redondeado con cantos muy suaves (biselado de 16 pasos)
  const S = 1.64, R = 0.44, D = 0.46, BT = 0.13, BS = 0.1;
  const body = new THREE.ExtrudeGeometry(roundedRect(-S / 2, -S / 2, S, S, R), { depth: D, bevelEnabled: true, bevelThickness: BT, bevelSize: BS, bevelSegments: 16, curveSegments: 64 });
  body.translate(0, 0, -D / 2);
  const caseM = new THREE.Mesh(body, shell); caseM.castShadow = true; caseG.add(caseM);
  const FZ = D / 2 + BT;   // cara frontal
  // logotipo blanco impreso en la cara roja
  const decal = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 1.3), new THREE.MeshPhysicalMaterial({ map: logoDecal(), transparent: true, roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.12, polygonOffset: true, polygonOffsetFactor: -2 }));
  decal.position.set(0, 0.02, FZ + 0.002); caseG.add(decal);
  // faja de goma en el canto (dentro de la zona recta del lateral: sin cruces con el bisel)
  const O = S / 2 + BS + 0.035, I = S / 2 - 0.05;
  const ring = roundedRect(-O, -O, 2 * O, 2 * O, R + BS + 0.035); ring.holes.push(roundedRect(-I, -I, 2 * I, 2 * I, R - 0.05));
  const bandG = new THREE.ExtrudeGeometry(ring, { depth: D * 0.62, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.012, bevelSegments: 6, curveSegments: 64 });
  bandG.translate(0, 0, -D * 0.31);
  const band = new THREE.Mesh(bandG, rubber); band.castShadow = true; caseG.add(band);
  // estrías de agarre en el lateral izquierdo
  for (let i = -4; i <= 4; i++) { const r = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.05, D * 0.5), rubber); r.position.set(-O - 0.012, i * 0.1, 0); caseG.add(r); }
  // tornillo central trasero / freno / boca
  const lock = new THREE.Group(); caseG.add(lock);
  const lockB = new THREE.Mesh(roundBox(0.16, 0.5, 0.32, 0.06), rubber); lockB.castShadow = true; lock.add(lockB);
  for (let i = -3; i <= 3; i++) { const r = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.016, 0.26), rubber); r.position.set(0.09, i * 0.055, 0); lock.add(r); }
  lock.position.set(O + 0.03, 0.24, 0);
  // boca: morro de goma con una ranura real por donde entra y sale la cinta
  const FACE = 1.1, YC = -0.64;
  const noseS = roundedRect(-0.33, -0.17, 0.66, 0.34, 0.08);
  noseS.holes.push(roundedRect(-0.29, -0.045, 0.58, 0.11, 0.025));
  const noseG = new THREE.ExtrudeGeometry(noseS, { depth: 0.34, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.012, bevelSegments: 5, curveSegments: 24 });
  noseG.rotateY(Math.PI / 2);
  const nose = new THREE.Mesh(noseG, rubber); nose.position.set(FACE - 0.37, YC, 0); nose.castShadow = true; caseG.add(nose);
  // fondo oscuro de la ranura: la cinta desaparece dentro del metro
  const throat = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.12), new THREE.MeshBasicMaterial({ color: 0x050505, side: THREE.DoubleSide }));
  throat.rotation.y = Math.PI / 2; throat.position.set(FACE - 0.07, YC, 0); caseG.add(throat);

  // suelo invisible que solo recibe la sombra
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(60, 12), new THREE.ShadowMaterial({ opacity: 0.16 }));
  ground.rotation.x = -Math.PI / 2; ground.position.set(10, -S / 2 - BS - 0.035, 0); ground.receiveShadow = true; rig.add(ground);

  // cinta: fleje cóncavo
  const BW = 0.5, CUP = 0.045;
  const bg = new THREE.PlaneGeometry(1, BW, 1, 18);
  bg.translate(0.5, 0, 0);
  const bp = bg.attributes.position;
  for (let i = 0; i < bp.count; i++) { const y = bp.getY(i) / (BW / 2); bp.setZ(i, CUP * y * y); }
  bg.rotateX(-Math.PI / 2);
  bg.computeVertexNormals();
  const rtex = rulerTexture();
  const blade = new THREE.Mesh(bg, new THREE.MeshPhysicalMaterial({ map: rtex, roughness: 0.3, metalness: 0.08, clearcoat: 0.9, clearcoatRoughness: 0.18, side: THREE.DoubleSide }));
  const X0 = FACE - 0.09, Y0 = -0.66, Z0 = 0;
  blade.position.set(X0, Y0, Z0); blade.castShadow = true;
  rig.add(blade);

  // gancho: chapa remachada sobre la cinta y pestaña en L que cuelga
  const hook = new THREE.Group(); rig.add(hook);
  const pg = new THREE.PlaneGeometry(0.2, BW * 0.96, 1, 18); pg.translate(-0.1, 0, 0);
  const pp = pg.attributes.position;
  for (let i = 0; i < pp.count; i++) { const y = pp.getY(i) / (BW / 2); pp.setZ(i, CUP * y * y + 0.008); }
  pg.rotateX(-Math.PI / 2); pg.computeVertexNormals();
  hook.add(new THREE.Mesh(pg, new THREE.MeshPhysicalMaterial({ color: 0x8b8e93, roughness: 0.3, metalness: 1, side: THREE.DoubleSide })));
  [-0.11, 0.11].forEach((z) => {
    const rv = new THREE.Mesh(new THREE.SphereGeometry(0.03, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), chrome);
    rv.scale.set(1, 0.45, 1); rv.position.set(-0.12, CUP * Math.pow(z / (BW / 2), 2) + 0.01, z); hook.add(rv);
  });
  const tabS = roundedRect(-(BW + 0.12) / 2, -0.22, BW + 0.12, 0.3, 0.05);
  const tab = new THREE.Mesh(new THREE.ExtrudeGeometry(tabS, { depth: 0.018, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.004, bevelSegments: 2, curveSegments: 10 }), steel);
  tab.geometry.rotateY(Math.PI / 2); tab.castShadow = true; hook.add(tab);

  // sombras de contacto
  const sc = document.createElement("canvas"); sc.width = sc.height = 128;
  const sg = sc.getContext("2d"), grd = sg.createRadialGradient(64, 64, 0, 64, 64, 64);
  grd.addColorStop(0, "rgba(0,0,0,.22)"); grd.addColorStop(1, "rgba(0,0,0,0)"); sg.fillStyle = grd; sg.fillRect(0, 0, 128, 128);
  const stex = new THREE.CanvasTexture(sc);
  const shMat = new THREE.MeshBasicMaterial({ map: stex, transparent: true, depthWrite: false });
  const shCase = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), shMat); shCase.rotation.x = -Math.PI / 2; shCase.position.set(0.1, -S / 2 - BS - 0.03, 0); shCase.scale.set(2.7, 1.1, 1); rig.add(shCase);
  const shBlade = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), shMat); shBlade.rotation.x = -Math.PI / 2; rig.add(shBlade);

  const BASE = { x: 0.05, y: -0.16 };
  let W = 1, H = 1, k = 1, Lmin = 0.3, Lmax = 6, mob = false, x0px = 0;
  const pv = new THREE.Vector3();
  const sx = (x, y) => { pv.set(x, y, Z0).applyMatrix4(rig.matrixWorld).project(cam); return ((pv.x + 1) / 2) * W; };
  const sy = (x, y, z) => { pv.set(x, y, z).applyMatrix4(rig.matrixWorld).project(cam); return ((1 - pv.y) / 2) * H; };

  function layout() {
    const r = cv.getBoundingClientRect();
    W = r.width; H = r.height; if (!W || !H) return;
    renderer.setSize(W, H, false);
    cam.aspect = W / H; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    mob = innerWidth < 761;
    const dist = cam.position.length();
    const [vw, vh] = viewSize(cam, dist);
    k = Math.min(vh * (mob ? 0.46 : 0.52) / 1.8, vw * (mob ? 0.28 : 0.2) / 1.8);
    // márgenes = los de la retícula de la página
    const wrap = list.getBoundingClientRect();
    const ml = ((wrap.left - r.left) / W) * vw;
    const target = wrap.right - r.left - 6;
    // encaje: metro y cinta siempre enteros dentro del lienzo, con aire arriba y abajo
    let ky = mob ? -0.06 : -0.08;
    const M = H * 0.08;
    for (let it = 0; it < 12; it++) {
      rig.scale.setScalar(k);
      rig.position.set(-vw / 2 + ml + 0.95 * k, ky * vh, 0);
      rig.rotation.set(BASE.x, BASE.y, 0); rig.updateMatrixWorld();
      // largo máximo: el gancho llega justo al margen derecho
      let lo = 0.1, hi = 60;
      for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (sx(X0 + m + 0.02, Y0) > target) hi = m; else lo = m; }
      Lmax = lo;
      const tx = X0 + Lmax + 0.03;
      const ys = [sy(-1, 1, -0.4), sy(-1, 1, 0.4), sy(1, 1, 0.4), sy(-1, -1, 0.4), sy(1, -1, 0.4), sy(tx, Y0 + 0.1, -0.36), sy(tx, Y0 - 0.25, 0.36), sy(tx, Y0 - 0.25, -0.36)];
      const top = Math.min(...ys), bot = Math.max(...ys);
      const ob = bot - (H - M), ot = M - top;
      if (ob <= 0 && ot <= 0) break;
      if (ob > 0 && ot > 0) { k *= 0.94; continue; }
      const room = ob > 0 ? -ot : -ob, need = ob > 0 ? ob : ot;
      if (room >= need) { ky += (ob > 0 ? 1 : -1) * need * 1.02 / H; continue; }
      ky += (ob > 0 ? 1 : -1) * Math.max(0, room) / H; k *= 0.94;
    }
    Lmin = FACE + 0.004 - X0;
    // luz principal con sombra, encuadrada sobre metro + cinta
    const cx = rig.position.x + (X0 + Lmax / 2) * k, cy = rig.position.y, half = (Lmax / 2 + 2.2) * k;
    key.target.position.set(cx, cy, 0); key.position.set(cx - 2.5 * k, cy + 8 * k, 4 * k);
    const sc2 = key.shadow.camera; sc2.left = -half; sc2.right = half; sc2.top = half; sc2.bottom = -half; sc2.near = 0.1; sc2.far = 30 * k; sc2.updateProjectionMatrix();
    // alinear las columnas de pasos con la boca del metro
    x0px = sx(FACE, Y0);
    list.style.setProperty("--tx0", mob ? "0px" : Math.max(0, x0px - (wrap.left - r.left) + 8) + "px");
  }

  let px = 0, py = 0, tpx = 0, tpy = 0;
  if (FINE) window.addEventListener("pointermove", (e) => {
    tpx = (e.clientX / innerWidth) * 2 - 1; tpy = (e.clientY / innerHeight) * 2 - 1;
  }, { passive: true });

  let L = Lmin, vel = 0, lastCur = -1;
  const tipV = new THREE.Vector3();
  function frame() {
    const r = sec.getBoundingClientRect();
    // móvil: sin fijar nada; los pasos, todos abiertos, se encienden al llegar a la línea de lectura
    // móvil: el metro se abre por tramos, al ritmo de los pasos: llega a la primera parada al entrar
    // en pantalla y a cada parada siguiente cuando su paso se enciende (abierto del todo con el último)
    const line = innerHeight * (mob ? 0.82 : 0.62);
    let p;
    if (mob) {
      const cr = cv.getBoundingClientRect(), n = items.length;
      let f = clamp((innerHeight * 0.95 - cr.top) / (innerHeight * 0.45), 0, 1);
      for (let i = 1; i < n; i++) {
        const a = items[i - 1].getBoundingClientRect().top, b = items[i].getBoundingClientRect().top;
        f += clamp((line - a) / Math.max(1, b - a), 0, 1);
      }
      p = f / n;
    } else p = clamp(-r.top / Math.max(1, r.height - innerHeight), 0, 1);
    if (RM) p = 1;
    const e = mob ? p : ease(clamp(p / 0.86, 0, 1));
    const target = lerp(Lmin, Lmax, e);
    const prev = L;
    L = RM ? target : lerp(L, target, 0.14);
    vel = lerp(vel, L - prev, 0.2);
    blade.scale.x = Math.max(0.001, L);
    rtex.repeat.x = L / LTEX; rtex.offset.x = 1 - L / LTEX;
    hook.position.set(X0 + L, Y0, Z0);
    shBlade.visible = false;
    px = lerp(px, tpx, 0.05); py = lerp(py, tpy, 0.05);
    rig.rotation.set(BASE.x + py * 0.06, BASE.y + px * 0.12, clamp(vel * 0.9, -0.05, 0.05));
    // carcasa, cinta y gancho se mueven siempre juntos: la cinta nunca sale de la ranura
    renderer.render(scene, cam);

    // pasos: se encienden cuando el gancho los alcanza
    tipV.set(X0 + L, Y0, Z0); rig.updateMatrixWorld(); tipV.applyMatrix4(rig.matrixWorld).project(cam);
    const tipX = ((tipV.x + 1) / 2) * W + cv.getBoundingClientRect().left;
    let cur = -1;
    items.forEach((li, i) => {
      let on;
      if (mob) on = i === 0 || li.getBoundingClientRect().top < line;
      else { const lr = li.getBoundingClientRect(); on = tipX >= lr.left + lr.width * 0.12; }
      if (RM) on = true;
      li.classList.toggle("on", on);
      if (on) cur = i;
    });
    if (cur !== lastCur) { items.forEach((li, i) => li.classList.toggle("cur", i === cur)); lastCur = cur; }
  }

  layout(); frame();
  sec.classList.add("gl"); sec.classList.remove("nogl");
  if (RM) sec.classList.add("static");

  let run = false, raf = 0, inView = false;
  const loop = () => { frame(); raf = run ? requestAnimationFrame(loop) : 0; };
  const setRun = (v) => { run = v && !RM && !document.hidden; if (run && !raf) raf = requestAnimationFrame(loop); };
  visible(sec, (v) => { inView = v; setRun(v); });
  document.addEventListener("visibilitychange", () => setRun(inView));
  let rt;
  window.addEventListener("resize", () => { clearTimeout(rt); rt = setTimeout(() => { layout(); frame(); }, 120); });
}

/* ═════════════════════════ 3 · LOGOS DE CLIENTE ═════════════════════════
   El isologo del cliente, extruido desde su SVG y lacado, que sigue al cursor;
   se puede arrastrar para girarlo y vuelve solo a su sitio. */
const LOGOS = {
  explora: { src: "/img/projectes/explora-simbol-blanc.svg", fill: "#101418", dot: "#1B4DF5", depth: 0.12, bevel: 0.012, ry: -0.42, rx: 0.1, sh: "27,77,245" },
  lluesc: { src: "/img/projectes/lluesc-logo.svg", depth: 0.05, bevel: 0.01, thin: [5], ry: -0.36, rx: 0.08, sh: "45,45,43" }
};

// trazados SVG absolutos (M L H V Q Z) → subtrazados de Three.js (y hacia arriba)
function svgPaths(d) {
  const tk = d.match(/[MLHVQZ]|-?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?/gi) || [];
  const out = [];
  let p = null, i = 0, cmd = "", x = 0, y = 0, sx = 0, sy = 0;
  const num = () => parseFloat(tk[i++]);
  while (i < tk.length) {
    if (/^[A-Za-z]$/.test(tk[i])) cmd = tk[i++].toUpperCase();
    if (cmd === "M") { x = num(); y = num(); sx = x; sy = y; p = new THREE.Path(); p.moveTo(x, -y); out.push(p); cmd = "L"; }
    else if (cmd === "L") { x = num(); y = num(); p.lineTo(x, -y); }
    else if (cmd === "H") { x = num(); p.lineTo(x, -y); }
    else if (cmd === "V") { y = num(); p.lineTo(x, -y); }
    else if (cmd === "Q") { const qx = num(), qy = num(); x = num(); y = num(); p.quadraticCurveTo(qx, -qy, x, -y); }
    else if (cmd === "Z") { x = sx; y = sy; cmd = ""; }
    else i++;
  }
  return out;
}

// agujeros por contención: un subtrazado dentro de un número impar de otros es un hueco
function svgShapes(paths) {
  const area = (pts) => { let a = 0; for (let k = 0; k < pts.length; k++) { const q = pts[k], r = pts[(k + 1) % pts.length]; a += q.x * r.y - r.x * q.y; } return Math.abs(a / 2); };
  const inside = (pt, poly) => {
    let c = false;
    for (let a = 0, b = poly.length - 1; a < poly.length; b = a++) {
      const A = poly[a], B = poly[b];
      if ((A.y > pt.y) !== (B.y > pt.y) && pt.x < (B.x - A.x) * (pt.y - A.y) / (B.y - A.y) + A.x) c = !c;
    }
    return c;
  };
  const info = paths.map((p) => { const pts = p.getPoints(4); return { p, pts, A: area(pts) }; });
  info.forEach((o) => { o.par = info.filter((q) => q !== o && q.A > o.A && inside(o.pts[0], q.pts)); });
  const shapes = [];
  info.forEach((o) => { if (o.par.length % 2 === 0) { o.shape = new THREE.Shape(); o.shape.curves = o.p.curves; shapes.push(o.shape); } });
  info.forEach((o) => {
    if (o.par.length % 2 === 1) { const host = o.par.reduce((m, q) => (q.A < m.A ? q : m)); if (host.shape) host.shape.holes.push(o.p); }
  });
  return shapes;
}

async function logoScene(box) {
  const cfg = LOGOS[box.dataset.logo3d];
  if (!cfg) return;
  const cv = box.querySelector("canvas");
  const svg = new DOMParser().parseFromString(await (await fetch(cfg.src)).text(), "image/svg+xml");
  const vb = svg.documentElement.getAttribute("viewBox").split(/[\s,]+/).map(Number);
  const S = Math.max(vb[2], vb[3]);

  const renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(PXR);
  renderer.setClearColor(0xffffff, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NeutralToneMapping;
  const scene = new THREE.Scene();
  scene.environment = studioEnv(renderer);
  const cam = new THREE.PerspectiveCamera(28, 1, 0.1, 50);
  cam.position.set(0, 0, 4);

  // geometría: cada trazado con su color (o el del isologo), lacado brillante
  const lac = (col) => new THREE.MeshPhysicalMaterial({ color: col, roughness: 0.3, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.08, envMapIntensity: 1.1 });
  const colOf = (el) => {
    const f = el.getAttribute("fill") || (el.closest("[fill]") && el.closest("[fill]").getAttribute("fill"));
    return !f || f === "currentColor" ? "#ffffff" : f;
  };
  const logo = new THREE.Group();
  const D = cfg.depth * S, B = cfg.bevel * S;
  Array.from(svg.querySelectorAll("path")).forEach((el, idx) => {
    const thin = (cfg.thin || []).includes(idx);
    const geo = new THREE.ExtrudeGeometry(svgShapes(svgPaths(el.getAttribute("d"))), thin
      ? { depth: D * 0.4, bevelEnabled: false, curveSegments: 8 }
      : { depth: D, bevelEnabled: true, bevelThickness: B * 1.4, bevelSize: B, bevelSegments: 5, curveSegments: 10 });
    geo.translate(0, 0, -D / 2);
    logo.add(new THREE.Mesh(geo, lac(cfg.fill || colOf(el))));
  });
  svg.querySelectorAll("circle").forEach((el) => {
    const r = +el.getAttribute("r");
    const m = new THREE.Mesh(new THREE.SphereGeometry(r, 48, 32), lac(cfg.dot || colOf(el)));
    m.position.set(+el.getAttribute("cx"), -el.getAttribute("cy"), 0);
    logo.add(m);
  });
  const bb = new THREE.Box3().setFromObject(logo), ctr = bb.getCenter(new THREE.Vector3()), sz = bb.getSize(new THREE.Vector3());
  logo.children.forEach((m) => m.position.sub(ctr));
  logo.scale.setScalar(1 / S);
  const w = sz.x / S, h = sz.y / S;
  const rig = new THREE.Group(); rig.add(logo); scene.add(rig);

  // sombra: la silueta del propio logo, desenfocada y teñida con su color
  const sc = document.createElement("canvas"); sc.width = 512; sc.height = Math.round(512 * vb[3] / vb[2]);
  const sx = sc.getContext("2d"), k = 512 / vb[2] * 0.8;
  sx.filter = "blur(14px)"; sx.fillStyle = `rgba(${cfg.sh},.85)`;
  sx.setTransform(k, 0, 0, k, -vb[0] * k + 51.2, -vb[1] * k + sc.height * 0.1);
  svg.querySelectorAll("path").forEach((el) => sx.fill(new Path2D(el.getAttribute("d"))));
  svg.querySelectorAll("circle").forEach((el) => { sx.beginPath(); sx.arc(+el.getAttribute("cx"), +el.getAttribute("cy"), +el.getAttribute("r"), 0, Math.PI * 2); sx.fill(); });
  const stex = new THREE.CanvasTexture(sc); stex.colorSpace = THREE.SRGBColorSpace;
  const sh = new THREE.Mesh(new THREE.PlaneGeometry(vb[2] / S / 0.8, vb[3] / S / 0.8),
    new THREE.MeshBasicMaterial({ map: stex, transparent: true, depthWrite: false, toneMapped: false, opacity: 0.16 }));
  sh.position.z = -0.7; scene.add(sh);

  let fit = 1;
  function layout() {
    const r = box.getBoundingClientRect();
    renderer.setSize(r.width, r.height, false);
    cam.aspect = r.width / Math.max(1, r.height); cam.updateProjectionMatrix();
    const [vw, vh] = viewSize(cam, cam.position.z);
    fit = Math.min(0.74 * vw / w, 0.74 * vh / h);
    rig.scale.setScalar(fit); sh.scale.setScalar(fit);
  }

  // interacción: sigue al cursor, se arrastra para girar y vuelve con un muelle
  let tx = 0, ty = 0, px = 0, py = 0, spin = 0, sv = 0, hov = 0, over = false, drag = null, t0 = 0, last = 0;
  if (FINE) window.addEventListener("pointermove", (e) => {
    const r = box.getBoundingClientRect();
    tx = clamp((e.clientX - (r.left + r.width / 2)) / (r.width * 0.9), -1, 1);
    ty = clamp((e.clientY - (r.top + r.height / 2)) / (r.height * 0.9), -1, 1);
  }, { passive: true });
  cv.addEventListener("pointerenter", () => { over = true; });
  cv.addEventListener("pointerleave", () => { over = false; });
  cv.addEventListener("pointerdown", (e) => { drag = { x: e.clientX, s: spin, t: performance.now(), v: 0 }; cv.setPointerCapture(e.pointerId); box.classList.add("grab"); });
  cv.addEventListener("pointermove", (e) => {
    if (!drag) return;
    const now = performance.now(), dx = (e.clientX - drag.x) * 0.006, ns = drag.s + 0.7 * Math.tanh(dx / 0.7);
    drag.v = (ns - spin) / Math.max(0.008, (now - drag.t) / 1000); drag.t = now; spin = ns;
  });
  const up = () => { if (!drag) return; sv = clamp(drag.v, -3, 3); drag = null; box.classList.remove("grab"); };
  cv.addEventListener("pointerup", up); cv.addEventListener("pointercancel", up);

  function frame(now) {
    if (!t0) t0 = now;
    const dt = Math.min(0.05, (now - (last || now)) / 1000); last = now;
    const t = (now - t0) / 1000;
    const intro = RM ? 1 : ease(clamp(t / 1.6, 0, 1));
    const st = 1 - Math.pow(1 - 0.045, dt * 60);
    px = lerp(px, tx, st); py = lerp(py, ty, st);
    hov = lerp(hov, over ? 1 : 0, st);
    if (!drag) {
      // muelle suave de vuelta a la posición de reposo
      sv += -spin * 22 * dt; sv *= Math.pow(0.004, dt); spin += sv * dt;
    }
    const idle = FINE ? 0 : Math.sin(t * 0.5) * 0.1;
    rig.rotation.y = cfg.ry + px * 0.18 + spin + idle + (1 - intro) * -0.9;
    rig.rotation.x = cfg.rx + py * 0.1 + Math.sin(t * 0.7) * 0.015;
    rig.rotation.z = Math.sin(t * 0.6) * 0.006;
    rig.position.y = Math.sin(t * 0.9) * 0.012;
    rig.scale.setScalar(fit * (0.94 + 0.06 * intro) * (1 + hov * 0.015));
    sh.position.set(0.06 - px * 0.02, -0.1 - py * 0.015 + rig.position.y * 0.4, -0.7);
    sh.material.opacity = 0.16 * intro;
    renderer.render(scene, cam);
  }

  layout();
  box.classList.add("gl"); box.classList.remove("nogl");
  let run = false, raf = 0, inView = false;
  const loop = (now) => { frame(now); raf = run ? requestAnimationFrame(loop) : 0; };
  const setRun = (v) => { run = v && !RM && !document.hidden; if (run && !raf) raf = requestAnimationFrame(loop); };
  if (RM) frame(performance.now());
  visible(box, (v) => { inView = v; setRun(v); });
  document.addEventListener("visibilitychange", () => setRun(inView));
  let rt;
  window.addEventListener("resize", () => { clearTimeout(rt); rt = setTimeout(() => { layout(); if (RM) frame(performance.now()); }, 120); });
}

// ── arranque ─────────────────────────────────────────────────────────────
if (canGL()) {
  const hero = document.querySelector("[data-hero]");
  const tape = document.querySelector("[data-tape]");
  // los logos de cliente no dependen de la tipografía: arrancan ya
  document.querySelectorAll("[data-logo3d]").forEach((el) => logoScene(el).catch((e) => { console.error(e); el.classList.add("nogl"); }));
  try { await Promise.race([document.fonts.load('700 100px "InterD"'), new Promise((r) => setTimeout(r, 2500))]); } catch (e) {}
  try { if (tape) tapeScene(tape); } catch (e) { console.error(e); tape && tape.classList.add("nogl"); }
  if (hero) heroScene(hero).catch((e) => { console.error(e); hero.classList.add("nogl"); });
} else {
  document.querySelectorAll("[data-hero],[data-tape],[data-logo3d]").forEach((el) => el.classList.add("nogl"));
}
