/* ============================================================
   WEBIA — capa FX. Se carga DESPUÉS de find.js.
   Efectos tomados de sitios del día de Awwwards:
   - HUD técnico + grano ............ Zirka (zrk.technology)
   - Títulos que salen de máscara ... Bulletproof
   - Kickers que se decodifican ..... Auge Experience
   - Tarjeta → pantalla completa .... Bulletproof / Polpharma
   - Galería horizontal con skew .... Auge Experience
   - Borde curvo al entrar .......... Auge Experience
   Sin módulos. Cada bloque aislado en try/catch.
   ============================================================ */
(function () {
  "use strict";

  var $  = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var mq = function (q) { return window.matchMedia && window.matchMedia(q).matches; };
  var reduce = mq("(prefers-reduced-motion: reduce)");
  var fine = mq("(hover: hover) and (pointer: fine)");
  var root = document.documentElement;

  function safe(fn, name) { try { fn(); } catch (e) { console.warn("[fx:" + name + "]", e); } }
  function hasST() { return !!(window.gsap && window.ScrollTrigger); }

  // parte un elemento en palabras con máscara, sin romper <em>, <span> ni <br>.
  // Los elementos con texto en degradado (background-clip) se animan completos.
  function splitWords(el) {
    var idx = 0;
    function wrap(node) {
      var o = document.createElement("span");
      o.className = "fxw";
      node.parentNode.insertBefore(o, node);
      o.appendChild(node);
      if (node.style) node.style.setProperty("--i", idx++);
      return o;
    }
    function walk(node) {
      Array.prototype.slice.call(node.childNodes).forEach(function (ch) {
        if (ch.nodeType === 3) {
          var parts = ch.textContent.split(/(\s+)/);
          var frag = document.createDocumentFragment();
          parts.forEach(function (p) {
            if (!p) return;
            if (/^\s+$/.test(p)) { frag.appendChild(document.createTextNode(p)); return; }
            var o = document.createElement("span"); o.className = "fxw";
            var i = document.createElement("span"); i.textContent = p; i.style.setProperty("--i", idx++);
            o.appendChild(i); frag.appendChild(o);
          });
          node.replaceChild(frag, ch);
        } else if (ch.nodeType === 1 && ch.tagName !== "BR") {
          if (/grad/.test(ch.className) || ch.classList.contains("dot-accent")) wrap(ch);
          else walk(ch);
        }
      });
    }
    walk(el);
    return $$(".fxw > *", el);
  }

  /* ---------- 1. HUD técnico + grano ----------------------- */
  function initHud() {
    var hud = document.createElement("div");
    hud.className = "fx-hud";
    hud.setAttribute("aria-hidden", "true");
    hud.innerHTML =
      '<span class="fx-live"><b>CDMX</b>&nbsp;<span data-fx-clock>--:--:--</span></span>' +
      '<span class="fx-xy-wrap"><span class="fx-sep">/</span> <span data-fx-xy>X 0000 · Y 0000</span></span>' +
      '<span class="fx-sep">/</span><span data-fx-pct>000%</span>';
    document.body.appendChild(hud);

    var clock = $("[data-fx-clock]", hud), xy = $("[data-fx-xy]", hud), pct = $("[data-fx-pct]", hud);
    var fmt;
    try {
      fmt = new Intl.DateTimeFormat("es-MX", { timeZone: "America/Mexico_City", hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false });
    } catch (e) { fmt = null; }
    function tick() {
      var d = new Date();
      clock.textContent = fmt ? fmt.format(d) : d.toTimeString().slice(0, 8);
    }
    tick(); setInterval(tick, 1000);

    var pad = function (n) { n = Math.max(0, Math.round(n)); return ("0000" + n).slice(-4); };
    if (fine) {
      var mx = 0, my = 0, pending = false;
      window.addEventListener("mousemove", function (e) {
        mx = e.clientX; my = e.clientY;
        if (pending) return; pending = true;
        requestAnimationFrame(function () { pending = false; xy.textContent = "X " + pad(mx) + " · Y " + pad(my); });
      }, { passive: true });
    }
    var spend = false;
    function onScroll() {
      if (spend) return; spend = true;
      requestAnimationFrame(function () {
        spend = false;
        var max = document.documentElement.scrollHeight - window.innerHeight;
        var p = max > 0 ? Math.min(100, window.scrollY / max * 100) : 0;
        pct.textContent = ("000" + Math.round(p)).slice(-3) + "%";
      });
    }
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();

    if (!reduce && fine) {
      var g = document.createElement("div");
      g.className = "fx-grain";
      g.setAttribute("aria-hidden", "true");
      document.body.appendChild(g);
    }
    root.classList.add("fx-ready");
  }

  /* ---------- 2. Títulos que salen de máscara ------------- */
  function initMaskHeadings() {
    if (reduce || !("IntersectionObserver" in window)) return;
    var heads = $$("main h2.reveal, main .section-head h2, main h2.contact-title");
    if (!heads.length) return;
    heads.forEach(function (h) {
      // reemplaza la entrada anterior (main.js initSectionHeads): no se apilan dos animaciones
      if (window.gsap) {
        window.gsap.killTweensOf(h);
        window.gsap.set(h, { clearProps: "opacity,visibility,transform" });
      }
      h.classList.remove("reveal", "d1", "d2", "d3", "is-visible");
      h.classList.add("fx-mask");
      splitWords(h);
    });
    var pending = heads.slice();
    function show(h) { h.classList.add("fx-in"); pending = pending.filter(function (x) { return x !== h; }); }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { show(en.target); io.unobserve(en.target); }
      });
    }, { threshold: 0.25, rootMargin: "0px 0px -6% 0px" });
    heads.forEach(function (h) { io.observe(h); });
    // red de seguridad: si se salta de golpe (anclas del menú), no quedan títulos ocultos
    var busy = false;
    window.addEventListener("scroll", function () {
      if (busy || !pending.length) return; busy = true;
      requestAnimationFrame(function () {
        busy = false;
        pending.slice().forEach(function (h) {
          if (h.getBoundingClientRect().top < window.innerHeight * 0.92) { show(h); io.unobserve(h); }
        });
      });
    }, { passive: true });
  }

  /* ---------- 3. Kickers que se decodifican ---------------- */
  function initScramble() {
    if (reduce || !("IntersectionObserver" in window)) return;
    var els = $$("main .kicker");
    if (!els.length) return;
    var CH = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789/#_✦";
    function run(el) {
      var final = el.textContent;
      var t0 = performance.now(), dur = 650 + final.length * 18;
      el.classList.add("fx-scramble");
      (function frame(now) {
        var p = Math.min(1, (now - t0) / dur);
        var out = "";
        for (var i = 0; i < final.length; i++) {
          var c = final[i];
          if (c === " " || p * final.length * 1.15 > i) out += c;
          else out += CH[(Math.random() * CH.length) | 0];
        }
        el.textContent = out;
        if (p < 1) requestAnimationFrame(frame); else el.textContent = final;
      })(t0);
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { run(en.target); io.unobserve(en.target); }
      });
    }, { threshold: 0.6 });
    els.forEach(function (el) { io.observe(el); });
  }

  /* ---------- 4. Tarjeta → pantalla completa -------------- */
  function initZoom() {
    var pin = $("[data-fx-zoom]");
    if (!pin) return;
    var frame = $("[data-fx-frame]", pin), img = $("[data-fx-zimg]", pin);
    var scrim = $(".fx-zoom-scrim", pin), k = $(".fx-zoom-k", pin), h = $(".fx-zoom-h", pin);

    // en vez de una captura difícil de leer, el mismo panel del hero
    // (ventas, pedidos, horas ahorradas, automatizaciones): se entiende a la primera
    var src = $("[data-ui-win]");
    if (src && frame) {
      var ui = src.cloneNode(true);
      ui.removeAttribute("data-ui-win");
      $$("*", ui).forEach(function (el) {
        Array.prototype.slice.call(el.attributes).forEach(function (a) {
          if (/^data-ui/.test(a.name)) el.removeAttribute(a.name);
          if (a.name === "id") el.setAttribute("id", a.value + "Z");
          else if (/url\(#/.test(a.value)) el.setAttribute(a.name, a.value.replace(/url\(#([^)]+)\)/g, "url(#$1Z)"));
        });
      });
      var wrap = document.createElement("div");
      wrap.className = "fx-zoom-ui";
      wrap.setAttribute("aria-hidden", "true");
      wrap.appendChild(ui);
      frame.insertBefore(wrap, frame.firstChild);
      if (img) img.remove();
      img = wrap;
    }
    var words = splitWords(h);
    if (reduce || !hasST()) return;
    var gsap = window.gsap;
    gsap.set(words, { yPercent: 110 });
    var tl = gsap.timeline({
      defaults: { ease: "none" },
      scrollTrigger: {
        trigger: pin, start: "top top", end: "+=120%",
        pin: true, scrub: 0.6, anticipatePin: 1, invalidateOnRefresh: true
      }
    });
    tl.fromTo(frame, { clipPath: "inset(26% 30% 26% 30% round 26px)" },
                     { clipPath: "inset(0% 0% 0% 0% round 0px)", ease: "power2.inOut", duration: 0.6 }, 0)
      .fromTo(img, { scale: 1.35 }, { scale: 1.04, duration: 1 }, 0)
      .to(scrim, { opacity: 1, duration: 0.3 }, 0.42)
      .to(k, { opacity: 1, duration: 0.15 }, 0.58)
      .to(words, { yPercent: 0, ease: "power3.out", duration: 0.3, stagger: 0.04 }, 0.6)
      .to({}, { duration: 0.12 });
  }

  /* ---------- 5. Galería horizontal con skew por velocidad */
  function initGallery() {
    var gal = $("[data-fx-gal]"), track = $("[data-fx-track]");
    if (!gal || !track || reduce || !hasST()) return;
    if (!fine || window.innerWidth <= 900) return;      // en celular: carrusel nativo
    var gsap = window.gsap;
    var cards = $$(".fx-card", track);
    function dist() { return Math.max(0, track.scrollWidth - window.innerWidth); }
    var skewTo = gsap.quickTo(cards, "skewX", { duration: 0.5, ease: "power3" });
    var rest = 0;
    gsap.to(track, {
      x: function () { return -dist(); },
      ease: "none",
      scrollTrigger: {
        // se fija abajo del título "Proyectos lanzados" para que siga a la vista
        trigger: gal, start: "top 42%",
        end: function () { return "+=" + dist(); },
        pin: true, scrub: 0.6, anticipatePin: 1, invalidateOnRefresh: true,
        onUpdate: function (self) {
          skewTo(gsap.utils.clamp(-7, 7, self.getVelocity() / -320));
          clearTimeout(rest);
          rest = setTimeout(function () { skewTo(0); }, 140);
        }
      }
    });
  }

  /* ---------- 6. Borde curvo al entrar a la sección oscura */
  function initCurves() {
    if (reduce || !hasST()) return;
    var gsap = window.gsap;
    $$(".systems").forEach(function (sec) {
      gsap.fromTo(sec,
        { borderTopLeftRadius: "50% 12vw", borderTopRightRadius: "50% 12vw" },
        { borderTopLeftRadius: "50% 0vw", borderTopRightRadius: "50% 0vw", ease: "none",
          scrollTrigger: { trigger: sec, start: "top bottom", end: "top 20%", scrub: true } });
    });
  }

  /* ---------- 8. Palabras que se escriben (ref: Wix Studio Agency) ----
     El contorno de cada letra se traza como a mano, letra por letra,
     y después se rellena con el degradado de la marca. */
  function initWriteOn() {
    var heads = $$(".svc-big");
    if (!heads.length || reduce || !("IntersectionObserver" in window)) return;
    var NS = "http://www.w3.org/2000/svg";

    function build(h, k) {
      var base = $(".base", h);
      if (!base) return;
      var old = $(".svc-write", h);
      if (old) old.remove();
      var word = base.textContent;
      // marcador en la línea base para alinear el SVG con el texto original
      var mark = document.createElement("span");
      mark.style.cssText = "display:inline-block;width:0;height:0;vertical-align:baseline";
      h.insertBefore(mark, h.firstChild);
      var y = mark.getBoundingClientRect().top - h.getBoundingClientRect().top;
      var x0 = base.getBoundingClientRect().left - h.getBoundingClientRect().left;
      h.removeChild(mark);

      var svg = document.createElementNS(NS, "svg");
      svg.setAttribute("class", "svc-write");
      svg.setAttribute("aria-hidden", "true");
      var gid = "swG" + k;
      var w = base.getBoundingClientRect().width || 600;
      svg.innerHTML =
        '<defs><linearGradient id="' + gid + '" gradientUnits="userSpaceOnUse" x1="' + x0 + '" y1="0" x2="' + (x0 + w) + '" y2="0">' +
        '<stop offset="0" stop-color="#8E7BFF"/><stop offset=".34" stop-color="#A86BF5"/>' +
        '<stop offset=".62" stop-color="#C26BE8"/><stop offset="1" stop-color="#F0E6FF"/></linearGradient></defs>';
      h.appendChild(svg);

      // posiciones reales de cada letra (respeta letter-spacing)
      var probe = document.createElementNS(NS, "text");
      probe.setAttribute("x", x0); probe.setAttribute("y", y);
      probe.textContent = word;
      svg.appendChild(probe);
      var pos = [];
      for (var i = 0; i < word.length; i++) {
        try { pos.push(probe.getStartPositionOfChar(i).x); } catch (e) { pos.push(null); }
      }
      svg.removeChild(probe);

      for (var j = 0; j < word.length; j++) {
        if (word[j] === " " || pos[j] == null) continue;
        ["sw-line", "sw-fill"].forEach(function (cls) {
          var t = document.createElementNS(NS, "text");
          t.setAttribute("class", cls);
          t.setAttribute("x", pos[j]); t.setAttribute("y", y);
          t.style.setProperty("--d", (j * 85) + "ms");
          t.setAttribute(cls === "sw-line" ? "stroke" : "fill", "url(#" + gid + ")");
          t.textContent = word[j];
          svg.appendChild(t);
        });
      }
      h.classList.add("has-write");
    }

    function buildAll() { heads.forEach(build); }
    var go = function () {
      buildAll();
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (en.isIntersecting) {
            var h = $(".svc-big", en.target) || en.target;
            h.classList.add("is-writing");
            io.unobserve(en.target);
          }
        });
      }, { threshold: 0.35 });
      heads.forEach(function (h) { io.observe(h.closest(".svc-row") || h); });
      var t = 0, lastW = window.innerWidth;
      window.addEventListener("resize", function () {
        if (window.innerWidth === lastW) return;
        lastW = window.innerWidth;
        clearTimeout(t); t = setTimeout(buildAll, 200);
      });
    };
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(go); else go();
  }

  /* ---------- 7. Parallax suave de imágenes de fondo ------ */
  function initParallax() {
    if (reduce || !hasST()) return;
    var gsap = window.gsap;
    $$("[data-fx-par]").forEach(function (el) {
      gsap.fromTo(el, { yPercent: -8 }, {
        yPercent: 8, ease: "none",
        scrollTrigger: { trigger: el.parentElement, start: "top bottom", end: "bottom top", scrub: true }
      });
    });
  }

  function boot() {
    // los pins se crean en orden de página (el del hero ya existe en find.js)
    safe(initZoom, "zoom");
    safe(initGallery, "gallery");
    safe(initCurves, "curves");
    safe(initParallax, "parallax");
    safe(initWriteOn, "writeOn");
    safe(initMaskHeadings, "maskHeadings");
    safe(initScramble, "scramble");
    safe(initHud, "hud");
    if (hasST()) window.ScrollTrigger.refresh();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
