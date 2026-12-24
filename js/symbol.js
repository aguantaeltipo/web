/* Aguanta el tipo — el símbolo )( en 3D (Three.js r169, local).
   Un solo objeto para toda la web: cristal en la portada, rojo de marca cuando trabaja de puerta. */
import * as THREE from "./vendor/three.module.min.js";

const FINE = matchMedia("(hover:hover) and (pointer:fine)").matches;
// el lienzo ocupa solo el recuadro del símbolo: así se dibuja a toda la resolución de la pantalla sin gastar de más
const PXR = Math.min(3, Math.max(FINE ? 2 : 1, window.devicePixelRatio || 1)), ROOM = 1.5;
/* vida propia: gira despacio sobre sí mismo y los reflejos lo recorren. En táctil no hay cursor que lo mueva, así que el giro es mayor y también responde al scroll */
export const sway = (t, turn) => (FINE
  ? { ry: Math.sin(t * 0.42) * 0.1, rx: Math.sin(t * 0.33 + 1) * 0.04, env: Math.sin(t * 0.36) * 0.5 }
  : { ry: Math.sin(t * 0.62) * 0.36 + (turn || 0), rx: Math.sin(t * 0.47 + 1) * 0.13, env: Math.sin(t * 0.5) * 0.75 });

// trazos originales del logotipo
const PL = [[160, 144.7], [925, 1034.5], [160, 1938.9]];
const PR = [[1451, 144.7], [686, 1034.5], [1451, 1938.9]];
const SW = 311.1, CX = 805.5, CY = 1041.8, U = 1 / 1998;
// proporciones en unidades de la altura del símbolo: eje del trazo en la cintura y en los extremos, medio grosor, media cuerda
export const GEO = { waist: 0.1316, tip: 0.3231, half: SW * U / 2, chord: (1938.9 - 144.7) * U / 2 };

function quad(P, t) {
  const m = 1 - t;
  return [m * m * P[0][0] + 2 * m * t * P[1][0] + t * t * P[2][0], m * m * P[0][1] + 2 * m * t * P[1][1] + t * t * P[2][1]];
}
function quadD(P, t) {
  const m = 1 - t;
  return [2 * m * (P[1][0] - P[0][0]) + 2 * t * (P[2][0] - P[1][0]), 2 * m * (P[1][1] - P[0][1]) + 2 * t * (P[2][1] - P[1][1])];
}

/* Tubo de sección redonda a lo largo del trazo: de frente la silueta es exactamente el logotipo.
   Los cortes de los extremos son rectos, con el canto apenas redondeado para que recojan la luz. */
function sweep(P, N = 128, M = 72) {
  const pos = [], idx = [], w = SW * U / 2, bev = w * 0.16, B = 7, rows = [];
  const at = (t) => { const p = quad(P, t), d = quadD(P, t), l = Math.hypot(d[0], d[1]); return [(p[0] - CX) * U, -(p[1] - CY) * U, d[0] / l, -d[1] / l]; };
  const row = (x, y, tx, ty, r) => rows.push([x, y, -ty, tx, r]);
  const [ax, ay, atx, aty] = at(0), [zx, zy, ztx, zty] = at(1);
  // tapa y canto de entrada, cuerpo, canto y tapa de salida
  for (const q of [0, 0.35, 0.7]) row(ax, ay, atx, aty, (w - bev) * q);
  for (let k = 0; k <= B; k++) { const a = k / B * Math.PI / 2; row(ax + atx * bev * (1 - Math.cos(a)), ay + aty * bev * (1 - Math.cos(a)), atx, aty, w - bev + bev * Math.sin(a)); }
  for (let i = 1; i < N; i++) { const t = i / N; if (t < 0.012 || t > 0.988) continue; const [x, y, tx, ty] = at(t); row(x, y, tx, ty, w); }
  for (let k = B; k >= 0; k--) { const a = k / B * Math.PI / 2; row(zx - ztx * bev * (1 - Math.cos(a)), zy - zty * bev * (1 - Math.cos(a)), ztx, zty, w - bev + bev * Math.sin(a)); }
  for (const q of [0.7, 0.35, 0]) row(zx, zy, ztx, zty, (w - bev) * q);
  rows.forEach(([x, y, nx, ny, r]) => { for (let j = 0; j < M; j++) { const th = (j / M) * Math.PI * 2, c = Math.cos(th) * r; pos.push(x + nx * c, y + ny * c, Math.sin(th) * r); } });
  for (let i = 0; i < rows.length - 1; i++) for (let j = 0; j < M; j++) {
    const a = i * M + j, b = i * M + ((j + 1) % M), c = a + M, d = b + M;
    idx.push(a, b, c, b, d, c);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
  g.setAttribute("aCap", new THREE.Float32BufferAttribute(rows.flatMap((r) => Array(M).fill(r[4] <= w - bev + 1e-6 ? 1 : 0)), 1)); g.computeVertexNormals(); // aCap: los dos cortes
  return g;
}

function studio(renderer) {
  const s = new THREE.Scene();
  s.add(new THREE.Mesh(new THREE.BoxGeometry(12, 12, 12), new THREE.MeshBasicMaterial({ color: 0x262626, side: THREE.BackSide })));
  const panel = (w, h, x, y, z, k, col) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(col || 0xffffff).multiplyScalar(k), side: THREE.DoubleSide }));
    m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m);
  };
  panel(9, 3.2, 0, 5.6, 1.5, 6); panel(3, 8, -5.4, 0.8, 2.6, 6.5); panel(2.2, 7, 5.6, 0.2, -0.6, 3);
  panel(6, 3, 0, -5.6, 1, 0.05, 0x000000);
  const pm = new THREE.PMREMGenerator(renderer), t = pm.fromScene(s, 0.035).texture;
  pm.dispose();
  return t;
}

/* pose: { x, y, h (px), sep (px, cada paréntesis hacia fuera), rx, ry, rz, red 0–1, l, r (visibilidad de cada mitad) } */
export function createSymbol(cv, paint) {
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true, powerPreference: "high-performance" }); } catch (e) { return null; }
  renderer.setPixelRatio(PXR);
  renderer.setClearColor(0x000000, 0);
  renderer.toneMapping = THREE.NeutralToneMapping;
  const scene = new THREE.Scene();
  scene.environment = studio(renderer);
  cv.addEventListener("webglcontextrestored", () => { scene.environment = studio(renderer); }); // la luz del cristal se vuelve a generar si el sistema retiró la memoria gráfica
  const cam = new THREE.PerspectiveCamera(20, 1, 0.1, 100);
  const DIST = 14, BACK = 0.9, THICK = 0.8;
  cam.position.z = DIST;

  // lo que hay detrás del cristal: solo lo ve la pasada de transmisión
  const tc = document.createElement("canvas"), ctx = tc.getContext("2d");
  let tex = null, plane = null;
  if (paint) {
    tex = new THREE.CanvasTexture(tc); tex.colorSpace = THREE.SRGBColorSpace; tex.generateMipmaps = false; tex.minFilter = THREE.LinearFilter;
    plane = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }));
    plane.position.z = -BACK;
    plane.onBeforeRender = (r) => { plane.material.colorWrite = r.getRenderTarget() !== null; };
    scene.add(plane);
  }
  const glass = new THREE.MeshPhysicalMaterial({
    color: 0xffffff, roughness: 0.04, transmission: 1, thickness: 0.7, ior: 1.42, dispersion: 1.2,
    attenuationColor: new THREE.Color("#ffd4d6"), attenuationDistance: 5,
    clearcoat: 1, clearcoatRoughness: 0.02, envMapIntensity: 1.25, emissive: new THREE.Color("#ffffff"), emissiveIntensity: 0.05
  });
  // canto luminoso: el centro deja pasar la seda y los bordes recogen la luz, para que se lea sobre cualquier fondo
  const rim = { value: 1 };
  glass.onBeforeCompile = (sh) => {
    sh.uniforms.uRim = rim;
    sh.vertexShader = sh.vertexShader.replace("void main() {", "attribute float aCap;\nvarying float vCap;\nvoid main() {\n  vCap = aCap;");
    sh.fragmentShader = sh.fragmentShader.replace("void main() {", "uniform float uRim;\nvarying float vCap;\nvoid main() {").replace("#include <opaque_fragment>",
      "float fr = 1.0 - clamp(dot(normalize(vNormal), normalize(vViewPosition)), 0.0, 1.0);\n  outgoingLight += vec3(1.0, 0.985, 0.98) * (pow(fr, 1.7) * 0.95 + 0.03) * uRim;\n  outgoingLight = mix(outgoingLight, outgoingLight / (1.0 + outgoingLight * 2.4), vCap); // el corte es plano: sin esto refleja una mancha blanca\n#include <opaque_fragment>");
  };
  const solid = new THREE.MeshPhysicalMaterial({
    color: 0xdd0c19, roughness: 0.42, clearcoat: 0.55, clearcoatRoughness: 0.2, envMapIntensity: 0.42, specularIntensity: 0.4,
    emissive: new THREE.Color("#dd0c19"), emissiveIntensity: 0.55
  });
  const g = new THREE.Group(), gl = sweep(PL), gr = sweep(PR);
  const A = new THREE.Mesh(gl, glass), B = new THREE.Mesh(gr, glass);
  g.add(A, B); scene.add(g);
  const white = new THREE.Color(0xffffff), red = new THREE.Color(0xdd0c19), lite = new THREE.Color("#ffd4d6");
  let W = 1, H = 1, u = 1, bx = 0, by = 0, key = "";

  const api = {
    // coloca el recuadro alrededor del centro (x, y) para un símbolo de altura h; devuelve su esquina, para pintar lo que hay detrás
    frame(x, y, h) {
      const S = Math.ceil(h * ROOM / 2) * 2, l = Math.round(x - S / 2), t = Math.round(y - S / 2), k = l + "," + t + "," + S;
      if (k === key) return; key = k; bx = l; by = t;
      Object.assign(cv.style, { left: l + "px", top: t + "px", right: "auto", bottom: "auto", width: S + "px", height: S + "px" });
      if (S !== W) api.size(S, S);
    },
    size(w, h) {
      W = w; H = h;
      renderer.setSize(w, h, false);
      cam.aspect = w / h; cam.updateProjectionMatrix();
      const vh = 2 * DIST * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
      u = vh / h;
      if (plane) {
        const k = (DIST + BACK) / DIST;
        plane.scale.set(vh * cam.aspect * k, vh * k, 1);
        const s = Math.min(PXR, 1200 / w);
        tc.width = Math.round(w * s); tc.height = Math.round(h * s);
        tex.dispose();
      }
    },
    render(p) {
      const isRed = p.red >= 0.999;
      const mat = isRed ? solid : glass;
      if (A.material !== mat) { A.material = B.material = mat; }
      if (!isRed) {
        glass.color.copy(white).lerp(red, Math.min(1, p.red * 1.8));
        glass.attenuationColor.copy(lite).lerp(red, Math.min(1, p.red * 3)); glass.attenuationDistance = 5 - 4.2 * Math.min(1, p.red * 3);
        glass.transmission = Math.max(0.02, 1 - p.red); rim.value = 1 - Math.min(1, p.red * 1.6);
        const rq = Math.min(1, p.red * 5);
        glass.emissive.copy(white).lerp(red, rq); glass.emissiveIntensity = 0.02 + 0.53 * p.red;
        glass.envMapIntensity = 1.25 - 0.83 * p.red; glass.clearcoat = 1 - 0.45 * p.red; glass.specularIntensity = 1 - 0.6 * p.red; glass.roughness = 0.04 + 0.38 * p.red;
        // el grosor óptico acompaña al tamaño
        glass.thickness = THICK;
        if (paint) {
          ctx.setTransform(tc.width / W, 0, 0, tc.height / H, 0, 0);
          ctx.translate(-bx, -by); paint(ctx); tex.needsUpdate = true;
        }
      }
      if (plane) plane.visible = !isRed;
      const s = p.h * u;
      g.position.set((p.x - bx - W / 2) * u, (H / 2 - p.y + by) * u, 0);
      scene.environmentRotation.set(0, p.env || 0, 0);
      g.scale.setScalar(s);
      g.rotation.set(p.rx || 0, p.ry || 0, p.rz || 0);
      A.position.x = -(p.sep || 0) / p.h; B.position.x = (p.sep || 0) / p.h;
      A.visible = p.l !== false; B.visible = p.r !== false;
      renderer.render(scene, cam);
    }
  };
  return api;
}
