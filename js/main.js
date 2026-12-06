/* Aguanta el tipo — interacción (lo que no es 3D) */
(function () {
  "use strict";
  var d = document, html = d.documentElement, body = d.body;
  var RM = html.classList.contains("rm");
  var FINE = matchMedia("(hover:hover) and (pointer:fine)").matches;
  var $ = function (s, c) { return (c || d).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || d).querySelectorAll(s)); };
  var clamp = function (v, a, b) { return Math.min(b, Math.max(a, v)); };

  $$("[data-year]").forEach(function (el) { el.textContent = new Date().getFullYear(); });

  // ── aparición ────────────────────────────────────────────
  var ins = $$("[data-in]");
  if ("IntersectionObserver" in window && !RM) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("is-in"); io.unobserve(e.target); } });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.06 });
    ins.forEach(function (el) { io.observe(el); });
  } else ins.forEach(function (el) { el.classList.add("is-in"); });

  // ── servicios: el bloque que se lee se enciende y la línea roja marca lo recorrido ──
  var sbs = $$("[data-sb]");
  if (sbs.length && !RM) {
    sbs[0].parentNode.classList.add("act");
    var sbTick = false;
    var sbRun = function () {
      sbTick = false;
      var mid = window.innerHeight * 0.55, cur = 0;
      sbs.forEach(function (el, i) {
        var past = el.getBoundingClientRect().top < mid;
        el.classList.toggle("past", past);
        if (past) cur = i;
      });
      sbs.forEach(function (el, i) { el.classList.toggle("on", i === cur); });
    };
    window.addEventListener("scroll", function () { if (!sbTick) { sbTick = true; requestAnimationFrame(sbRun); } }, { passive: true });
    window.addEventListener("resize", sbRun); sbRun();
  }

  // ── si el 3D no llega, versión plana ─────────────────────
  setTimeout(function () {
    $$("[data-hero],[data-tape]").forEach(function (el) { if (!el.classList.contains("gl")) el.classList.add("nogl"); });
  }, 7000);

  // ── navegación ───────────────────────────────────────────
  var bar = $(".nav");
  var onScroll = function () { if (bar) bar.classList.toggle("scrolled", window.scrollY > 4); };
  window.addEventListener("scroll", onScroll, { passive: true }); onScroll();

  var navLinks = $$("a[data-nav]");
  if (navLinks.length && "IntersectionObserver" in window) {
    var so = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        navLinks.forEach(function (a) {
          if (a.getAttribute("data-nav") === e.target.id) a.setAttribute("aria-current", "true");
          else a.removeAttribute("aria-current");
        });
      });
    }, { rootMargin: "-45% 0px -50% 0px" });
    navLinks.forEach(function (a) { var s = d.getElementById(a.getAttribute("data-nav")); if (s) so.observe(s); });
  }

  // ── menú móvil ───────────────────────────────────────────
  var mBtn = $(".menu-btn"), menu = $("#menu");
  if (mBtn && menu) {
    var mLabel = $(".menu-l", mBtn), closeT;
    var setOpen = function (open) {
      clearTimeout(closeT);
      mBtn.setAttribute("aria-expanded", open ? "true" : "false");
      mLabel.textContent = mBtn.getAttribute(open ? "data-close" : "data-menu");
      html.classList.toggle("menu-open", open);
      if (open) {
        menu.hidden = false;
        requestAnimationFrame(function () { requestAnimationFrame(function () { menu.classList.add("open"); }); });
        body.style.overflow = "hidden";
      } else {
        menu.classList.remove("open");
        body.style.overflow = "";
        closeT = setTimeout(function () { menu.hidden = true; }, RM ? 0 : 400);
      }
    };
    mBtn.addEventListener("click", function () { setOpen(mBtn.getAttribute("aria-expanded") !== "true"); });
    $$("a", menu).forEach(function (a) { a.addEventListener("click", function () { setOpen(false); }); });
    d.addEventListener("keydown", function (e) {
      if (!html.classList.contains("menu-open")) return;
      if (e.key === "Escape") { setOpen(false); mBtn.focus(); }
      if (e.key === "Tab") {
        var f = [mBtn].concat($$("a", menu)), i = f.indexOf(d.activeElement);
        if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); }
        else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); }
      }
    });
    matchMedia("(min-width:1081px)").addEventListener("change", function (m) { if (m.matches) setOpen(false); });
  }

  // ── tarjetas: giro 3D con inercia y foco rojo que sigue al cursor ──
  if (FINE && !RM) $$("[data-tilt]").forEach(function (el) {
    var max = 7, tx = 0, ty = 0, x = 0, y = 0, raf = 0, gx = 50, gy = 50;
    var tick = function () {
      x += (tx - x) * 0.08; y += (ty - y) * 0.08;
      el.style.setProperty("--ry", (x * max * 2).toFixed(3) + "deg");
      el.style.setProperty("--rx", (-y * max * 2).toFixed(3) + "deg");
      raf = (Math.abs(tx - x) > 0.0006 || Math.abs(ty - y) > 0.0006) ? requestAnimationFrame(tick) : 0;
    };
    var go = function () { if (!raf) raf = requestAnimationFrame(tick); };
    el.addEventListener("pointermove", function (e) {
      var r = el.getBoundingClientRect();
      gx = (e.clientX - r.left) / r.width * 100; gy = (e.clientY - r.top) / r.height * 100;
      el.style.setProperty("--gx", gx.toFixed(1) + "%"); el.style.setProperty("--gy", gy.toFixed(1) + "%");
      tx = clamp(gx / 100 - 0.5, -0.5, 0.5); ty = clamp(gy / 100 - 0.5, -0.5, 0.5); go();
    });
    el.addEventListener("pointerleave", function () { tx = ty = 0; go(); });
  });

  // ── tarjetas en táctil: sin cursor, el foco y el giro los mueve el scroll ──
  // al cruzar la tarjeta el centro de la pantalla se enciende, el foco rojo la recorre y se inclina un poco
  var tcards = $$("[data-tilt]");
  if (!FINE && !RM && tcards.length) {
    tcards.forEach(function (el) { el.classList.add("tc"); });
    var cRaf = 0;
    var cTick = function () {
      cRaf = 0;
      var vh = window.innerHeight;
      tcards.forEach(function (el, i) {
        var r = el.getBoundingClientRect();
        // q: 0 cuando la tarjeta asoma por abajo, 1 cuando sale por arriba
        var q = clamp((vh - r.top) / (vh + r.height), 0, 1);
        var mid = (r.top + r.height / 2) / vh;
        var lit = mid > 0.18 && mid < 0.82;
        el.classList.toggle("lit", lit);
        var gx = 50 + Math.sin(q * Math.PI * 1.6 + i * 1.2) * 34, gy = 12 + q * 76;
        el.style.setProperty("--gx", gx.toFixed(1) + "%"); el.style.setProperty("--gy", gy.toFixed(1) + "%");
        el.style.setProperty("--rx", ((0.5 - q) * 9).toFixed(2) + "deg");
        el.style.setProperty("--ry", (Math.sin(q * Math.PI * 1.6 + i * 1.2) * 4).toFixed(2) + "deg");
      });
    };
    var cGo = function () { if (!cRaf) cRaf = requestAnimationFrame(cTick); };
    window.addEventListener("scroll", cGo, { passive: true });
    window.addEventListener("resize", cGo);
    cGo();
  }

  // ── porfolio: la web real, en directo ────────────────────
  var lives = $$("[data-live]");
  var MOBILE = matchMedia("(max-width:760px)");
  lives.forEach(function (live) {
    var view = $(".dev-view", live), fr = $("iframe", view), act = $(".dev-act", live), btns = $$(".live-sw button", live);
    // en el móvil se enseña siempre la web de escritorio (la versión móvil en una caja apaisada no es la experiencia real)
    var mode = live.getAttribute("data-fixed") || "desk";
    var IW = { desk: 1280, mob: 390 };
    var fit = function () {
      var w = view.clientWidth, h = view.clientHeight; if (!w || !h) return;
      var iw = IW[live.getAttribute("data-mode")] || 1280, s = w / iw;
      fr.style.width = iw + "px"; fr.style.height = (h / s) + "px"; fr.style.transform = "scale(" + s + ")";
    };
    var setMode = function (m, anim) {
      live.setAttribute("data-mode", m);
      btns.forEach(function (b) { b.setAttribute("aria-pressed", b.getAttribute("data-mode") === m ? "true" : "false"); });
      if (anim && !RM) {
        live.classList.add("sw");
        setTimeout(function () { fit(); live.classList.remove("sw"); }, 820);
      } else fit();
    };
    setMode(mode, false);
    if (!live.getAttribute("data-fixed")) MOBILE.addEventListener("change", function (m) { if (m.matches && live.getAttribute("data-mode") !== "desk") setMode("desk", false); });
    btns.forEach(function (b) { b.addEventListener("click", function () { var m = b.getAttribute("data-mode"); if (m !== live.getAttribute("data-mode")) setMode(m, true); }); });
    if ("ResizeObserver" in window) new ResizeObserver(function () { if (!live.classList.contains("sw")) fit(); }).observe(view);
    else window.addEventListener("resize", fit);
    // táctil: nunca la web en directo (en el iPhone, una web viva de escritorio dentro de la página
    // agota la memoria y Safari recarga todo); una captura real que se desliza despacio, y al tocar
    // se abre la web de verdad en otra pestaña
    if (!FINE) {
      live.classList.add("poster");
      $("span", act).textContent = act.getAttribute("data-open");
      act.addEventListener("click", function () { window.open(fr.getAttribute("data-src"), "_blank", "noopener"); });
      if ("IntersectionObserver" in window) new IntersectionObserver(function (es) {
        es.forEach(function (e) { live.classList.toggle("vis", e.isIntersecting); });
      }).observe(live);
      return;
    }
    // cargar la web solo cuando se acerca
    var loaded = false;
    var load = function () { if (!loaded) { loaded = true; fr.src = fr.getAttribute("data-src"); } };
    if ("IntersectionObserver" in window) {
      var lo = new IntersectionObserver(function (es) {
        es.forEach(function (e) {
          if (e.isIntersecting) load();
          else live.classList.remove("on");
        });
      }, { rootMargin: "60% 0px 60% 0px" });
      lo.observe(live);
    } else load();
    // activar: un clic para navegar; al salir, la página vuelve a hacer scroll normal
    act.addEventListener("click", function () { live.classList.add("on"); fr.setAttribute("tabindex", "0"); try { fr.focus(); } catch (x) {} });
    live.addEventListener("pointerleave", function (e) { if (e.pointerType === "mouse") { live.classList.remove("on"); fr.setAttribute("tabindex", "-1"); } });
  });

  // ── formulario ───────────────────────────────────────────
  var form = $("[data-form]");
  if (form) {
    form.noValidate = true;
    var status = $(".f-status", form), btn = $("button[type=submit]", form), okBox = $(".f-ok", form);
    var reEmail = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
    var fieldOf = function (el) { return el.closest(".field"); };
    var setErr = function (field, msg) {
      if (!field) return;
      field.classList.toggle("err", !!msg);
      var e = $(".f-err", field); if (e) e.textContent = msg || "";
      $$("input,textarea", field).forEach(function (i) { if (msg) i.setAttribute("aria-invalid", "true"); else i.removeAttribute("aria-invalid"); });
    };
    var check = function (el) {
      var msg = "";
      if (el.type === "checkbox") msg = el.checked ? "" : form.getAttribute("data-req");
      else if (el.required && !el.value.trim()) msg = form.getAttribute("data-req");
      else if (el.type === "email" && el.value.trim() && !reEmail.test(el.value.trim())) msg = form.getAttribute("data-bad-email");
      setErr(fieldOf(el), msg);
      return !msg;
    };
    $$("input,textarea", form).forEach(function (el) {
      if (el.type === "hidden" || el.name === "empresa-web") return;
      el.addEventListener("blur", function () { if (el.type !== "checkbox" && (el.value || fieldOf(el).classList.contains("err"))) check(el); });
      el.addEventListener("input", function () { if (fieldOf(el).classList.contains("err")) check(el); });
      el.addEventListener("change", function () { if (el.type === "checkbox") check(el); });
    });
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var ok = true, first = null;
      $$("input[required],textarea[required]", form).forEach(function (el) { if (!check(el)) { ok = false; if (!first) first = el; } });
      if (!ok) { status.textContent = ""; first.focus(); return; }
      btn.disabled = true;
      status.textContent = form.getAttribute("data-sending");
      var data = new URLSearchParams(new FormData(form)); data.append("ajax", "1");
      fetch(form.action, { method: "POST", body: data })
        .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
        .then(function (d) {
          if (!d || !d.ok) throw new Error("rechazado");
          status.textContent = "";
          form.classList.add("sent"); okBox.hidden = false; okBox.focus();
        })
        .catch(function () { status.textContent = form.getAttribute("data-err"); btn.disabled = false; });
    });
  }
})();
