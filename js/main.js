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

  // si el cristal no ha podido arrancar, el logotipo plano ocupa su sitio
  addEventListener("load", function () { setTimeout(function () { var h = $("[data-stage]"), s = $(".hero-silk"); if ((h && !RM && !h.classList.contains("gl")) || (s && !s.classList.contains("on"))) html.classList.add("no-gl"); }, 4000); });

  // ── aparición ────────────────────────────────────────────
  var ins = $$("[data-in]");
  if ("IntersectionObserver" in window && !RM) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("is-in"); io.unobserve(e.target); } });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.06 });
    ins.forEach(function (el) { io.observe(el); });
  } else ins.forEach(function (el) { el.classList.add("is-in"); });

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
    var mLabel = $(".menu-l", mBtn), panel = $(".sm-panel", menu), closeT, tintT;
    // con el menú abierto la página no se desplaza, pero la barra lateral se queda: si desapareciera, todo cambiaría de ancho y el logotipo de cristal daría un salto
    var still = function (e) { if (e.cancelable && !(panel.contains(e.target) && panel.scrollHeight > panel.clientHeight + 1)) e.preventDefault(); };
    var keys = function (e) { if (/^(Arrow(Up|Down)|Page(Up|Down)|Home|End)$/.test(e.key) || (e.key === " " && !e.target.closest("a,button"))) e.preventDefault(); };
    var lock = function (on) {
      var f = on ? "addEventListener" : "removeEventListener";
      window[f]("wheel", still, { passive: false }); window[f]("touchmove", still, { passive: false }); window[f]("keydown", keys);
      if (!FINE) body.style.overflow = on ? "hidden" : "";
    };
    var setOpen = function (open) {
      if (open === html.classList.contains("menu-open")) return;
      clearTimeout(closeT); clearTimeout(tintT); lock(open);
      // al salir, la cabecera conserva su color hasta que el panel blanco la ha dejado atrás
      html.classList.toggle("menu-closing", !open); if (!open) tintT = setTimeout(function () { html.classList.remove("menu-closing"); }, RM ? 0 : 480);
      mBtn.setAttribute("aria-expanded", open ? "true" : "false");
      mLabel.textContent = mBtn.getAttribute(open ? "data-close" : "data-menu");
      html.classList.toggle("menu-open", open);
      $$("main,footer").forEach(function (x) { x.inert = open; });
      if (open) {
        menu.hidden = false;
        requestAnimationFrame(function () { requestAnimationFrame(function () { menu.classList.add("open"); }); });
      } else {
        menu.classList.remove("open");
        closeT = setTimeout(function () { menu.hidden = true; }, RM ? 0 : 1450);
      }
    };
    mBtn.addEventListener("click", function () { setOpen(mBtn.getAttribute("aria-expanded") !== "true"); });
    // hacia otra página, primero sale el menú entero y después se cambia
    $$("a", menu).concat($$(".nav a")).forEach(function (a) { a.addEventListener("click", function (e) {
      if (!html.classList.contains("menu-open") || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      setOpen(false);
      if (RM || a.target === "_blank" || a.origin !== location.origin || (a.hash && a.pathname === location.pathname)) return;
      e.preventDefault(); var l = d.createElement("link"); l.rel = "prefetch"; l.href = a.href.split("#")[0]; d.head.appendChild(l);
      setTimeout(function () { location.href = a.href; }, 1150);
    }); });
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
