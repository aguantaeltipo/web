/* Aguanta el tipo — porfolio en anillo 3D. Portado de React Bits · CircularCarousel (David Haz, MIT + Commons Clause), sin React. */
const PRESETS = {
  cylinder: {
    axis: 'y',
    tilt: -5,
    perspective: 2500,
    curve: 1,
    spread: 1,
    inward: false,
    billboard: false,
    backfaces: true,
    window: 0
  },
  orbit: {
    axis: 'y',
    tilt: -16,
    perspective: 1500,
    curve: 0,
    spread: 1.45,
    inward: false,
    billboard: true,
    backfaces: false,
    window: 0
  },
  wheel: {
    axis: 'x',
    tilt: 0,
    perspective: 1800,
    curve: 0,
    spread: 1,
    inward: false,
    billboard: false,
    backfaces: true,
    window: 1.7
  },
  panorama: {
    axis: 'y',
    tilt: 0,
    perspective: 0,
    curve: 1,
    spread: 1,
    inward: true,
    billboard: false,
    backfaces: false,
    window: 0
  }
};

const INTRO_LENGTH = { assemble: 1500, rise: 1400, spin: 1800, none: 0 };
const TILES = 8;
const OVERLAP = 2.5;
const DRAG_THRESHOLD = 5;
const SPRING = 26; // giro lento y sin rebote
const SETTLE_SPEED = 9;
const CAPTION_SPACE = 76;
const SWAP_LENGTH = 700;
const SWAP_SPREAD = 420;
const TO_RAD = Math.PI / 180;

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const wrap = degrees => ((((degrees + 180) % 360) + 360) % 360) - 180;
const easeOut = t => 1 - Math.pow(1 - t, 4);
const easeOutQuint = t => 1 - Math.pow(1 - t, 5);

const rotateX = (p, degrees) => {
  const r = degrees * TO_RAD;
  const c = Math.cos(r);
  const s = Math.sin(r);
  return [p[0], p[1] * c - p[2] * s, p[1] * s + p[2] * c];
};

const rotateY = (p, degrees) => {
  const r = degrees * TO_RAD;
  const c = Math.cos(r);
  const s = Math.sin(r);
  return [p[0] * c + p[2] * s, p[1], -p[0] * s + p[2] * c];
};


const el = (tag, cls, attrs) => { const n = document.createElement(tag); if (cls) n.className = cls; if (attrs) for (const k in attrs) n.setAttribute(k, attrs[k]); return n; };

export function circularCarousel(root, items, o) {
  o = Object.assign({ preset: 'cylinder', intro: 'rise', cardWidth: 220, aspectRatio: 1, gap: 25, autoplay: 'drift', speed: 14,
    interval: 3, direction: 'left', draggable: true, momentum: 0.6, snap: true, pauseOnHover: true, focusOnClick: true,
    parallax: 0.3, stretch: 0.5, depthFade: 0.55, fadeColor: '#000000', innerShade: 0.6, cornerRadius: 12, captions: false,
    zoom: 1, live: false, label: 'Carousel', onChange: null, onItemClick: null, onStill: null }, o || {});
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const list = items, count = list.length;
  const shape = PRESETS[o.preset] ? o.preset : 'cylinder';
  const layout = PRESETS[shape], axis = layout.axis;
  const tiltValue = o.tilt ?? layout.tilt;
  const curveValue = layout.billboard ? 0 : clamp(o.curve ?? layout.curve, 0, 1);
  const cardW = Math.max(40, o.cardWidth), cardH = cardW / clamp(o.aspectRatio, 0.2, 5);
  const along = axis === 'x' ? cardH : cardW;
  const step = 360 / count;
  const n3 = Math.max(count, 3), pitch = (along + o.gap) * layout.spread;
  const chord = pitch / (2 * Math.sin(Math.PI / n3)), arc = (n3 * pitch) / (2 * Math.PI);
  const radius = Math.max(chord + (arc - chord) * curveValue, along * 0.6);
  const total = curveValue > 0.001 ? TILES : 1, tlen = along / total, bend = curveValue > 0.001 ? radius / curveValue : 0;
  const tiles = Array.from({ length: total }, (_, index) => {
    const start = index * tlen - (index > 0 ? OVERLAP / 2 : 0);
    const end = (index + 1) * tlen + (index < total - 1 ? OVERLAP / 2 : 0);
    const center = (start + end) / 2 - along / 2;
    const alpha = bend ? center / bend : 0;
    const shift = bend ? bend * Math.sin(alpha) : center;
    const sink = bend ? bend * (1 - Math.cos(alpha)) : 0;
    const depth = layout.inward ? sink : -sink;
    const turn = ((layout.inward ? -alpha : alpha) * 180) / Math.PI;
    const move = axis === 'x' ? `translate3d(0px, ${shift}px, ${depth}px) rotateX(${-turn}deg)` : `translate3d(${shift}px, 0px, ${depth}px) rotateY(${turn}deg)`;
    return { index, total, start, end, size: end - start, move };
  });
  const s = { count, step, radius, layout, axis, tilt: tiltValue, perspective: layout.inward ? radius : (o.perspective ?? layout.perspective),
    cardW, cardH, intro: reduced ? 'none' : (o.intro in INTRO_LENGTH ? o.intro : 'rise'), autoplay: reduced ? 'off' : o.autoplay,
    speed: o.speed, interval: Math.max(0.5, o.interval), draggable: o.draggable, momentum: clamp(o.momentum, 0, 1), snap: o.snap,
    pauseOnHover: o.pauseOnHover, parallax: reduced ? 0 : clamp(o.parallax, 0, 1), stretch: reduced ? 0 : clamp(o.stretch, 0, 1),
    depthFade: clamp(o.depthFade, 0, 1), captions: o.captions, reduced };
  const dragSign = layout.inward ? -1 : 1;

  // ── DOM ──
  root.classList.add('circular-carousel');
  root.style.setProperty('--cc-fade', o.fadeColor);
  root.style.setProperty('--cc-radius', Math.max(0, o.cornerRadius) + 'px');
  root.style.setProperty('--cc-inner', (1 - clamp(o.innerShade, 0, 1)).toFixed(3));
  Object.entries({ role: 'region', 'aria-roledescription': 'carousel', 'aria-label': o.label, tabindex: '0', 'data-axis': axis, 'data-shape': shape }).forEach(([k, v]) => root.setAttribute(k, v));
  if (s.draggable) root.setAttribute('data-draggable', '');
  const view = el('div', 'circular-carousel__view'), stage = el('div', 'circular-carousel__stage'),
    camera = el('div', 'circular-carousel__camera'), ring = el('div', 'circular-carousel__ring');
  view.appendChild(stage); stage.appendChild(camera); camera.appendChild(ring); root.appendChild(view);
  const cards = list.map((item, index) => {
    const card = el('div', 'circular-carousel__card', { 'data-cc-index': index, role: 'group', 'aria-roledescription': 'slide',
      'aria-label': `${item.title || item.alt || 'Image ' + (index + 1)}, ${index + 1} / ${count}` });
    const faces = layout.backfaces ? [false, true] : [false];
    faces.forEach(back => tiles.forEach(tile => {
      const strip = back ? tile.total - 1 - tile.index : tile.index;
      const first = strip === 0, last = strip === tile.total - 1, r = 'var(--cc-radius)';
      const frameRadius = axis === 'x' ? `${first ? r : 0} ${first ? r : 0} ${last ? r : 0} ${last ? r : 0}` : `${first ? r : 0} ${last ? r : 0} ${last ? r : 0} ${first ? r : 0}`;
      const offset = back ? along - tile.end : tile.start, size = tile.size;
      const t = el('div', 'circular-carousel__tile', { 'aria-hidden': 'true' });
      const box = axis === 'x' ? { left: -cardW / 2, top: -size / 2, width: cardW, height: size } : { left: -size / 2, top: -cardH / 2, width: size, height: cardH };
      Object.assign(t.style, { left: box.left + 'px', top: box.top + 'px', width: box.width + 'px', height: box.height + 'px',
        transform: tile.move + (back ? (axis === 'x' ? ' rotateX(180deg)' : ' rotateY(180deg)') : '') });
      const f = el('div', 'circular-carousel__frame');
      Object.assign(f.style, { height: (axis === 'x' ? size : cardH) + 'px', borderRadius: frameRadius });
      const img = el('img', 'circular-carousel__photo', { src: item.src, alt: '', draggable: 'false', decoding: 'async' });
      Object.assign(img.style, axis === 'x' ? { left: 0, top: -offset + 'px', width: cardW + 'px', height: cardH + 'px' } : { left: -offset + 'px', top: 0, width: cardW + 'px', height: cardH + 'px' });
      if (item.live) img.className += ' is-still';
      if (item.tpl) { f.appendChild(document.getElementById(item.tpl).content.cloneNode(true)); } else f.appendChild(img);
      if (item.plate) {
        f.style.background = item.plate;
        Object.assign(img.style, { left: 0, top: 0, width: cardW + 'px', height: cardH + 'px', objectFit: 'contain', padding: (cardH * 0.3) + 'px ' + (cardW * 0.22) + 'px', boxSizing: 'border-box' });
      }
      if (back) f.appendChild(el('div', 'circular-carousel__inner'));
      f.appendChild(el('div', 'circular-carousel__shade'));
      t.appendChild(f); card.appendChild(t);
    }));
    ring.appendChild(card);
    return card;
  });
  let capTitle, capCount, reels = [];
  if (s.captions) {
    const cap = el('div', 'circular-carousel__caption', { 'aria-hidden': 'true' });
    capTitle = el('span', 'circular-carousel__title');
    capCount = el('span', 'circular-carousel__count');
    const digits = el('span', 'circular-carousel__digits');
    for (let i = 0; i < 2; i++) {
      const d = el('span', 'circular-carousel__digit'), reel = el('span', 'circular-carousel__reel');
      '0123456789'.split('').forEach(n => { const x = el('span'); x.textContent = n; reel.appendChild(x); });
      d.appendChild(reel); digits.appendChild(d); reels.push(reel);
    }
    const slash = el('span', 'circular-carousel__slash'); slash.textContent = '/';
    const tot = el('span'); tot.textContent = String(count).padStart(2, '0');
    capCount.append(digits, slash, tot);
    cap.append(capTitle, capCount); root.appendChild(cap);
  }
  const live = el('div', 'circular-carousel__live', { 'aria-live': 'polite', 'aria-atomic': 'true' });
  root.appendChild(live);
  const setCaption = i => {
    const it = list[i];
    if (capTitle) {
      capTitle.innerHTML = '';
      const t = el('span', 'circular-carousel__title'); t.textContent = it.title || it.alt || '';
      if (it.subtitle) { const sub = el('span', 'circular-carousel__subtitle'); sub.textContent = it.subtitle; t.appendChild(sub); }
      capTitle.replaceWith(t); capTitle = t;
      String(i + 1).padStart(2, '0').split('').forEach((dg, k) => { reels[k].style.transform = `translateY(${-Number(dg) * 10}%)`; });
    }
    live.textContent = `${it.title || it.alt || ''}, ${i + 1} / ${count}`;
  };

  // ── motor ──
  const state = { angle: 0, velocity: 0, target: null, dir: (o.direction === 'right' ? 1 : -1) * dragSign, press: null, drag: false, hover: false,
    pointer: { inside: false, x: 0, y: 0 }, yaw: 0, pitch: 0, intro: null, introDone: false, holdUntil: 0, stepAt: 0, suppressClick: false,
    wheelTimer: 0, fit: 1, shift: 0, drop: 0, last: 0 };
  let raf = 0, visible = false, ready = false, loaded = false, active = -1;
  const nearest = a => Math.round(a / s.step) * s.step;

  const measure = () => {
    const rect = root.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const room = s.captions ? CAPTION_SPACE : 0;
    const width = rect.width * 0.94, height = (rect.height - room) * 0.92, P = s.perspective;
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    if (s.layout.inward) { minX = -width / 2; maxX = width / 2; minY = -s.cardH / 2; maxY = s.cardH / 2; }
    else {
      const corners = [[-s.cardW / 2, -s.cardH / 2], [s.cardW / 2, -s.cardH / 2], [-s.cardW / 2, s.cardH / 2], [s.cardW / 2, s.cardH / 2]];
      const limit = s.layout.window ? s.layout.window * s.step : 180;
      for (let a = -limit; a <= limit; a += limit / 24) {
        for (const [cx, cy] of corners) {
          let p;
          if (s.axis === 'x') p = rotateY(rotateX([cx, cy, s.radius], -a), s.tilt);
          else if (s.layout.billboard) { const c = rotateY([0, 0, s.radius], a); p = rotateX([c[0] + cx, cy, c[2]], s.tilt); }
          else p = rotateX(rotateY([cx, cy, s.radius], a), s.tilt);
          p = [p[0], p[1], p[2] - s.radius];
          if (p[2] >= P * 0.95) continue;
          const k = P / (P - p[2]);
          minX = Math.min(minX, p[0] * k); maxX = Math.max(maxX, p[0] * k); minY = Math.min(minY, p[1] * k); maxY = Math.max(maxY, p[1] * k);
        }
      }
    }
    const z = o.zoom || 1, fit = Math.min(z, (z * width) / Math.max(maxX - minX, 1), height / Math.max(maxY - minY, 1));
    state.fit = fit;
    state.shift = -((minY + maxY) / 2) * fit - room / 2;
    state.drop = s.axis === 'x' ? (rect.width / fit) * 0.55 + s.cardW : (rect.height / fit) * 0.55 + s.cardH;
    stage.style.perspective = `${P}px`;
    stage.style.transform = `translate3d(0, ${state.shift}px, 0) scale(${fit})`;
  };

  const introCard = (elapsed, landing) => {
    if (!state.intro) return { radius: 1, lift: 0 };
    const type = state.intro.type, reach = Math.abs(wrap(landing + state.angle));
    if (type === 'assemble') { const p = easeOut(clamp((elapsed - (reach / 180) * 420) / 1080, 0, 1)); return { radius: 1 + 0.6 * (1 - p), lift: 0 }; }
    if (type === 'rise') { const p = easeOutQuint(clamp((elapsed - (reach / 180) * 480) / 900, 0, 1)); return { radius: 1, lift: (1 - p) * state.drop }; }
    if (type === 'spin') { const p = easeOut(clamp(elapsed / INTRO_LENGTH.spin, 0, 1)); return { radius: 1 + 0.28 * (1 - p), lift: 0 }; }
    return { radius: 1, lift: 0 };
  };

  const advance = (dt, now) => {
    if (!state.introDone && ready) {
      if (!state.intro) { if (s.intro === 'none') state.introDone = true; else state.intro = { type: s.intro, start: now }; }
      if (state.intro && now - state.intro.start >= INTRO_LENGTH[state.intro.type]) { state.intro = null; state.introDone = true; }
    }
    const paused = state.using || (s.pauseOnHover && state.hover) || state.drag || now < state.holdUntil;
    const cruise = s.autoplay === 'drift' && !paused && !state.intro ? s.speed * state.dir : 0;
    let busy = Boolean(state.intro) || state.drag;
    if (state.drag || state.intro) { state.velocity = state.drag ? state.velocity : 0; }
    else if (state.target !== null) {
      let remaining = dt; const damping = 2 * Math.sqrt(SPRING);
      while (remaining > 0) {
        const h = Math.min(remaining, 1 / 240);
        state.velocity += (SPRING * (state.target - state.angle) - damping * state.velocity) * h;
        state.angle += state.velocity * h; remaining -= h;
      }
      if (Math.abs(state.target - state.angle) < 0.004 && Math.abs(state.velocity) < 0.03) { state.angle = state.target; state.velocity = 0; state.target = null; }
      busy = true;
    } else {
      const tau = 0.18 + s.momentum * 1.5;
      state.velocity += (cruise - state.velocity) * (1 - Math.exp(-dt / tau));
      state.angle += state.velocity * dt;
      if (cruise === 0 && s.snap && Math.abs(state.velocity) < SETTLE_SPEED) state.target = nearest(state.angle);
      busy = busy || cruise !== 0 || Math.abs(state.velocity) > 0.01 || state.target !== null;
    }
    if (s.autoplay === 'step' && !paused && !state.intro && state.introDone) {
      if (!state.stepAt) state.stepAt = now + s.interval * 1000;
      if (now >= state.stepAt) { state.target = (state.target ?? nearest(state.angle)) + s.step * state.dir; state.stepAt = now + s.interval * 1000; }
      busy = true;
    } else state.stepAt = 0;
    if (now < state.holdUntil) busy = true;
    const ease = 1 - Math.exp(-dt / 0.35);
    const aimYaw = state.pointer.inside ? state.pointer.x * s.parallax * 9 : 0;
    const aimPitch = state.pointer.inside ? -state.pointer.y * s.parallax * 6 : 0;
    state.yaw += (aimYaw - state.yaw) * ease; state.pitch += (aimPitch - state.pitch) * ease;
    if (Math.abs(aimYaw - state.yaw) > 0.01 || Math.abs(aimPitch - state.pitch) > 0.01) busy = true;
    return busy;
  };

  const render = now => {
    const elapsed = state.intro ? now - state.intro.start : 0;
    const swell = 1 + s.stretch * 0.12 * Math.min(1, Math.abs(state.velocity) / 420);
    let spinOffset = 0;
    if (state.intro?.type === 'spin') spinOffset = -300 * state.dir * (1 - easeOut(clamp(elapsed / INTRO_LENGTH.spin, 0, 1)));
    else if (state.intro?.type === 'assemble') spinOffset = -32 * state.dir * (1 - easeOut(clamp(elapsed / INTRO_LENGTH.assemble, 0, 1)));
    const angle = state.angle + spinOffset, R = s.radius * swell;
    if (s.axis === 'x') { camera.style.transform = `translate3d(0, 0, ${-R}px) rotateY(${s.tilt + state.yaw}deg) rotateX(${state.pitch}deg)`; ring.style.transform = `rotateX(${-angle}deg)`; }
    else if (s.layout.inward) { camera.style.transform = `translate3d(0, 0, ${s.perspective - 1}px) rotateX(${s.tilt + state.pitch}deg) rotateY(${state.yaw}deg)`; ring.style.transform = `rotateY(${angle}deg)`; }
    else { camera.style.transform = `translate3d(0, 0, ${-R}px) rotateX(${s.tilt + state.pitch}deg) rotateY(${state.yaw}deg)`; ring.style.transform = `rotateY(${angle}deg)`; }
    for (let index = 0; index < s.count; index++) {
      const card = cards[index], base = index * s.step, mod = introCard(elapsed, base), r = R * mod.radius;
      let transform;
      if (s.axis === 'x') transform = `rotateX(${-base}deg) translateZ(${r}px)`;
      else if (s.layout.inward) transform = `rotateY(${base}deg) translateZ(${-r}px)`;
      else { transform = `rotateY(${base}deg) translateZ(${r}px)`; if (s.layout.billboard) transform += ` rotateY(${-(base + angle)}deg)`; }
      if (mod.lift) transform += s.axis === 'x' ? ` translateX(${mod.lift}px)` : ` translateY(${mod.lift}px)`;
      card.style.transform = transform;
      const world = wrap(base + angle), facing = Math.cos(world * TO_RAD);
      if (s.layout.inward) card.style.visibility = Math.abs(world) > 86 ? 'hidden' : '';
      else card.style.zIndex = Math.round(100 + facing * 100); // la de delante, siempre encima: no todos los navegadores ordenan por profundidad
      card.style.setProperty('--cc-depth', (s.depthFade * Math.pow((1 - facing) / 2, 1.25)).toFixed(3));
      card.toggleAttribute('data-front', Math.abs(world) < s.step / 2);
    }
    const index = ((Math.round(-state.angle / s.step) % s.count) + s.count) % s.count || 0;
    if (index !== active) { active = index; setCaption(index); o.onChange?.(index); }
    const off = Math.abs(wrap(index * s.step + state.angle)), still = ready && !state.intro && state.introDone && !state.drag && off < 1.2;
    if (still !== state.still) {
      state.still = still; let gap = null;
      if (still) { const a = cards[index].firstChild.getBoundingClientRect(), b = root.parentElement.getBoundingClientRect(); gap = { y: a.top - b.top + a.height / 2, h: a.height, w: a.width }; }
      o.onStill?.(still, gap);
    }
  };

  const frame = now => {
    raf = 0;
    const dt = state.last ? Math.min((now - state.last) / 1000, 0.05) : 1 / 60;
    state.last = now;
    const busy = advance(dt, now);
    render(now);
    if (busy && visible && !document.hidden) raf = requestAnimationFrame(frame); else state.last = 0;
  };
  let dead = false; const off = new AbortController(), eyes = [];
  const wake = () => { if (!dead && !raf && visible && !document.hidden) raf = requestAnimationFrame(frame); };
  const start = () => { if (ready || !loaded || !visible) return; ready = true;
    root.setAttribute('data-ready', ''); state.introDone = false; state.intro = null; wake(); };

  eyes.push(new ResizeObserver(() => { measure(); state.still = null; wake(); }), new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    if (visible) { start(); wake(); } else { cancelAnimationFrame(raf); raf = 0; state.last = 0; }
  }, { threshold: 0.25 })); eyes.forEach(x => x.observe(root));
  document.addEventListener('visibilitychange', () => { if (document.hidden) { cancelAnimationFrame(raf); raf = 0; state.last = 0; } else wake(); }, { signal: off.signal });

  const load = src => new Promise(res => { const im = new Image(); im.decoding = 'async'; im.onload = () => (im.decode ? im.decode().then(res, res) : res()); im.onerror = res; im.src = src; });
  Promise.race([Promise.all(list.slice(0, 16).map(i => load(i.src))), new Promise(r => setTimeout(r, 2400))]).then(() => { loaded = true; start(); });

  root.addEventListener('wheel', event => {
    if (!s.draggable) return;
    const delta = Math.abs(event.deltaX) > Math.abs(event.deltaY) * 1.8 ? event.deltaX : 0;
    if (!delta) return;
    event.preventDefault();
    const perPixel = 180 / (Math.PI * s.radius * state.fit), sg = s.layout.inward ? -1 : 1;
    state.target = null; state.angle -= delta * perPixel * sg; state.velocity = -delta * perPixel * sg * 30;
    state.holdUntil = performance.now() + 1600;
    clearTimeout(state.wheelTimer);
    state.wheelTimer = setTimeout(() => { if (s.snap) state.target = nearest(state.angle + state.velocity * 0.12); wake(); }, 140);
    wake();
  }, { passive: false });

  const focusIndex = index => {
    let target = -index * s.step;
    target += 360 * Math.round((state.angle - target) / 360);
    state.target = target; state.holdUntil = performance.now() + 2800; wake();
  };
  const stepBy = delta => {
    const base = state.target ?? Math.round(state.angle / s.step) * s.step;
    state.target = base - delta * s.step * (s.layout.inward ? -1 : 1); state.holdUntil = performance.now() + 2800; wake();
  };
  const updatePointer = e => {
    const rect = root.getBoundingClientRect();
    state.pointer.x = clamp(((e.clientX - rect.left) / rect.width) * 2 - 1, -1, 1);
    state.pointer.y = clamp(((e.clientY - rect.top) / rect.height) * 2 - 1, -1, 1);
  };
  root.addEventListener('pointerdown', e => {
    state.suppressClick = false;
    if (!s.draggable || e.button !== 0) return;
    state.press = { id: e.pointerId, x: e.clientX, y: e.clientY, angle: state.angle, moved: false, origin: 0, from: state.target ?? nearest(state.angle), samples: [{ time: performance.now(), angle: state.angle }] };
  });
  root.addEventListener('pointermove', e => {
    if (e.pointerType === 'mouse') { state.pointer.inside = true; updatePointer(e); }
    const press = state.press;
    if (!press || press.id !== e.pointerId) { wake(); return; }
    const delta = s.axis === 'x' ? e.clientY - press.y : e.clientX - press.x;
    const cross = s.axis === 'x' ? e.clientX - press.x : e.clientY - press.y;
    if (!press.moved) {
      if (Math.abs(delta) < DRAG_THRESHOLD) return;
      if (Math.abs(cross) > Math.abs(delta) * 1.2 && e.pointerType !== 'mouse') { state.press = null; return; }
      press.moved = true; press.origin = delta; state.drag = true; state.target = null; state.velocity = 0;
      root.setAttribute('data-dragging', '');
      try { root.setPointerCapture(e.pointerId); } catch (_) {}
    }
    const perPixel = 180 / (Math.PI * s.radius * state.fit);
    state.angle = press.angle + (delta - press.origin) * perPixel * (s.layout.inward ? -1 : 1);
    const now = performance.now();
    press.samples.push({ time: now, angle: state.angle });
    while (press.samples.length > 2 && now - press.samples[0].time > 110) press.samples.shift();
    wake();
  });
  const release = e => {
    const press = state.press;
    if (!press || press.id !== e.pointerId) return;
    state.press = null;
    if (!press.moved) return;
    state.drag = false; root.removeAttribute('data-dragging'); state.suppressClick = true;
    const first = press.samples[0], last = press.samples[press.samples.length - 1], span = (last.time - first.time) / 1000;
    const velocity = span > 0.008 ? clamp((last.angle - first.angle) / span, -1400, 1400) : 0;
    state.velocity = velocity;
    if (Math.abs(velocity) > 60) state.dir = Math.sign(velocity);
    const coasting = s.autoplay === 'drift' && !(s.pauseOnHover && state.hover && e.pointerType === 'mouse');
    // con el dedo, cada gesto pasa un solo proyecto, sea suave o fuerte
    if (s.snap && !coasting && e.pointerType !== 'mouse') {
      const gone = (state.angle - press.from) / s.step, way = Math.abs(velocity) > 20 ? Math.sign(velocity) : Math.abs(gone) > 0.12 ? Math.sign(gone) : 0;
      state.target = press.from + way * s.step; state.velocity = clamp(velocity, -260, 260); state.holdUntil = performance.now() + 2800;
    } else if (s.snap && !coasting) { const tau = 0.18 + s.momentum * 1.5; state.target = Math.round((state.angle + velocity * tau * 0.55) / s.step) * s.step; }
    wake();
  };
  root.addEventListener('pointerup', release);
  root.addEventListener('pointercancel', release);
  // el botón va por encima del carrusel: con el cursor en él tampoco debe girar
  const zone = root.parentElement;
  zone.addEventListener('pointerenter', e => { if (e.pointerType !== 'mouse') return; state.hover = true; wake(); }, { signal: off.signal });
  zone.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') { state.hover = false; state.pointer.inside = false; } wake(); }, { signal: off.signal });
  root.addEventListener('click', e => {
    if (state.suppressClick) { state.suppressClick = false; return; }
    const card = e.target.closest?.('[data-cc-index]');
    if (!card) return;
    const index = Number(card.getAttribute('data-cc-index'));
    const front = index === active;
    if (o.focusOnClick && !front) focusIndex(index);
    o.onItemClick?.(list[index], index, front);
  });
  root.addEventListener('keydown', e => {
    const fwd = axis === 'x' ? 'ArrowDown' : 'ArrowRight', back = axis === 'x' ? 'ArrowUp' : 'ArrowLeft';
    if (e.key === fwd) stepBy(1); else if (e.key === back) stepBy(-1);
    else if (e.key === 'Home') focusIndex(0); else if (e.key === 'End') focusIndex(count - 1);
    else if (e.key === 'Enter' || e.key === ' ') o.onItemClick?.(list[active], active, true);
    else return;
    e.preventDefault();
  });
  measure(); render(performance.now());
  // la web real se carga dentro de la tarjeta activa solo cuando se pide, y se quita al cerrar: mientras tanto no hay nada que pueda robar el scroll
  let web = null;
  const live2 = (index, on) => {
    state.using = on; root.toggleAttribute('data-using', on);
    if (web) { web.remove(); web = null; }
    if (on) {
      state.target = null; state.angle = nearest(state.angle); state.velocity = 0;
      const it = list[index], k = cardW / 1440, fr = web = el('iframe', 'circular-carousel__live-web', { title: it.title || '', referrerpolicy: 'no-referrer-when-downgrade', credentialless: '' });
      Object.assign(fr.style, { width: '1455px', height: Math.round(cardH / k) + 'px', transform: `scale(${k})` });
      fr.addEventListener('load', () => { fr.style.background = '#fff'; fr.focus(); }); fr.src = it.live;
      cards[index].querySelector('.circular-carousel__frame').appendChild(fr);
    }
    wake();
  };
  // al volver a montarse a otra medida, el anillo anterior se apaga del todo
  const destroy = () => { dead = true; cancelAnimationFrame(raf); clearTimeout(state.wheelTimer); off.abort(); eyes.forEach(x => x.disconnect()); };
  return { focus: focusIndex, step: stepBy, live: live2, destroy };
}
