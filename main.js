/* WEBIA — main.js v2 (IIFE, sin módulos)
   Reglas de oro: solo transform/opacity animados, UN solo rAF loop. */
(function () {
  "use strict";

  document.documentElement.classList.remove("no-js");

  var data = window.__BRAND__ || {};
  var reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var fineHover = matchMedia("(hover: hover) and (pointer: fine)").matches;

  function $(sel, scope) { return (scope || document).querySelector(sel); }
  function $$(sel, scope) { return Array.prototype.slice.call((scope || document).querySelectorAll(sel)); }
  function safe(fn, name) { try { fn(); } catch (e) { console.warn("[" + name + "]", e); } }

  /* ----------------------------------------------------------
     UN solo rAF loop — todos los módulos se registran aquí
     ---------------------------------------------------------- */
  var updaters = [];
  function addUpdater(fn) { updaters.push(fn); }
  function startLoop() {
    function loop(t) {
      for (var i = 0; i < updaters.length; i++) updaters[i](t);
      requestAnimationFrame(loop);
    }
    requestAnimationFrame(loop);
  }

  /* ----------------------------------------------------------
     Splash (doble seguridad: CSS 4.5s + JS)
     ---------------------------------------------------------- */
  var splashHidden = false;
  var onSplashOut = [];
  function hideSplash() {
    if (splashHidden) return;
    splashHidden = true;
    var splash = $("[data-splash]");
    if (splash) {
      splash.classList.add("is-out");
      setTimeout(function () { splash.style.display = "none"; }, 900); // libera una capa de GPU de pantalla completa
    }
    onSplashOut.forEach(function (fn) { safe(fn, "splashOut"); });
  }
  function initSplash() {
    var splash = $("[data-splash]");
    var root = document.documentElement;
    var announced = false;
    function announce() {
      if (announced) return;
      announced = true;
      window.__webiaIntroDone = true;
      try { window.dispatchEvent(new Event("webia:intro-done")); } catch (e) {}
    }
    var finished = false;
    function finish() {
      if (finished) return;
      finished = true;
      root.classList.remove("intro-on");
      announce();
      hideSplash();
    }
    // sin intro: sin movimiento, pestaña en segundo plano o sin GSAP
    var skip = root.classList.contains("intro-skip");
    try { localStorage.setItem("webia-intro-visto", "1"); } catch (e) {}
    if (!splash || skip || reduced || document.hidden || !window.gsap) { finish(); return; }

    var gsap = window.gsap;
    root.classList.add("intro-on");
    var safety = setTimeout(finish, 5000);

    // segunda visita en la sesión: misma intro, más ágil
    var seen = false;
    try { seen = sessionStorage.getItem("webia-intro") === "1"; sessionStorage.setItem("webia-intro", "1"); } catch (e) {}
    var speed = seen ? 5 : 4.2;   // intro corta: ~1.5 s y se ve la página

    // espera la tipografía (máx. 0.5 s) para medir "ebia" con la fuente real
    var fontsP = (document.fonts && document.fonts.load)
      ? document.fonts.load('700 100px "Space Grotesk"') : Promise.resolve();
    Promise.race([fontsP, new Promise(function (r) { setTimeout(r, 500); })])
      .then(function () {
        try { build(); } catch (e) { console.warn("[splash]", e); clearTimeout(safety); finish(); }
      });

    function build() {
      var NS = "http://www.w3.org/2000/svg";
      var svg   = $("[data-sp-lock]", splash);
      var bg    = $("[data-sp-bg]", splash);
      var glow  = $("[data-sp-glow]", splash);
      var flyG  = $("[data-sp-fly]", splash);
      var w     = $("[data-sp-w]", splash);
      var pen   = $("[data-sp-pen]", splash);
      var ring  = $("[data-sp-ring]", splash);
      var star  = $("[data-sp-star]", splash);
      var ebiaG = $("[data-sp-ebia]", splash);
      var clip  = $("[data-sp-clip]", splash);
      var tags  = $$("[data-sp-tag] > *", splash);
      var shine = $("#spShine", splash);
      var wStops = $$("#spShine stop", splash);
      var sStops = $$("#spStarG stop", splash);

      /* --- 1) "ebia" medida con la fuente real, como continuación de la W --- */
      var ctx = document.createElement("canvas").getContext("2d");
      ctx.font = '700 100px "Space Grotesk", Inter, sans-serif';
      var xh  = (ctx.measureText("x").actualBoundingBoxAscent || 49) / 100;
      var asc = (ctx.measureText("b").actualBoundingBoxAscent || 70) / 100;
      var BASE = 86;                 // línea base = pie de la W
      var F = (BASE - 18) / xh;      // altura de x = cuerpo de la W
      var track = -0.03 * F;
      var x = 110;
      var letters = [];
      "ebia".split("").forEach(function (ch) {
        var t = document.createElementNS(NS, "text");
        t.setAttribute("x", x.toFixed(2));
        t.setAttribute("y", BASE);
        t.setAttribute("font-size", F.toFixed(2));
        t.textContent = ch;
        ebiaG.appendChild(t);
        letters.push(t);
        x += ctx.measureText(ch).width / 100 * F + track;
      });
      var endX = x - track;
      var top = BASE - asc * F;

      // encuadre: W + ebia + aire para la ✦
      var vx = -14, vy = Math.min(2, top) - 16;
      var vw = endX + 0.42 * F - vx, vh = 104 - vy;
      svg.setAttribute("viewBox", [vx, vy, vw, vh].map(function (n) { return n.toFixed(2); }).join(" "));
      var k = svg.getBoundingClientRect().width / vw;          // px por unidad
      var centerW = ((vx + vw / 2) - 58) * k;                   // corrimiento para centrar sola la W

      // ✦ junto a la "a" (como en el telón del hero) y su casa en la W
      var STAR_HOME = { x: 103, y: 19 };
      var starAt = { x: endX + 0.15 * F - STAR_HOME.x, y: top + 0.13 * F - STAR_HOME.y };
      var starScale = (0.3 * F) / 30;

      /* --- 2) trazo de la W con punta de luz --- */
      var L = w.getTotalLength();
      w.style.strokeDasharray = L + " " + (L + 80);
      var prog = { v: 0 };
      var pt = svg.createSVGPoint();
      function draw() {
        var off = (L + 22) * (1 - prog.v);
        w.style.strokeDashoffset = off;
        var p = w.getPointAtLength(Math.max(0, Math.min(L, L - off)));
        pen.setAttribute("cx", p.x);
        pen.setAttribute("cy", p.y);
        var m = svg.getScreenCTM();
        if (m) { pt.x = p.x; pt.y = p.y; var s = pt.matrixTransform(m); gsap.set(glow, { x: s.x, y: s.y }); }
      }

      gsap.set(svg, { x: centerW, scale: 1.12, transformOrigin: "50% 50%" });
      gsap.set(star, { opacity: 0, scale: 0, rotation: -280, svgOrigin: STAR_HOME.x + " " + STAR_HOME.y,
                       x: starAt.x + 0.9 * F, y: starAt.y - 0.7 * F });
      gsap.set(letters, { opacity: 0, x: -0.3 * F });
      gsap.set(tags, { opacity: 0, y: 8 });
      gsap.set(glow, { opacity: 0, scale: 0.5 });
      gsap.set(pen, { opacity: 0, attr: { r: 0 } });
      draw();
      splash.classList.add("is-ready");

      /* --- 3) entrada --- */
      var tl = gsap.timeline({ onComplete: exit });
      tl.to(glow, { opacity: 1, scale: 1, duration: 1.2, ease: "power2.out" }, 0)
        .to(svg, { scale: 1, duration: 4.8, ease: "power1.out" }, 0)
        .to(pen, { opacity: 1, attr: { r: 15 }, duration: 0.4, ease: "back.out(2.2)" }, 0.3)
        // la W se escribe
        .to(prog, { v: 1, duration: 1.6, ease: "power2.inOut", onUpdate: draw }, 0.5)
        // golpe al cerrar el trazo
        .to(pen, { attr: { r: 40 }, opacity: 0, duration: 0.55, ease: "power2.out" }, 2.08)
        .fromTo(ring, { attr: { r: 28 }, opacity: 0.75 },
                      { attr: { r: 230 }, opacity: 0, duration: 1.3, ease: "expo.out", immediateRender: false }, 2.08)
        .fromTo(w, { scale: 1.08 },
                   { scale: 1, duration: 0.8, ease: "back.out(3)", svgOrigin: "58 54", immediateRender: false }, 2.08)
        // "ebia" sale de la W y la marca se centra
        .to(svg, { x: 0, duration: 1.05, ease: "expo.inOut" }, 2.45)
        .to(clip, { attr: { width: endX - 106 + 0.2 * F }, duration: 1.05, ease: "expo.inOut" }, 2.45)
        .to(letters, { opacity: 1, x: 0, duration: 0.95, ease: "expo.out", stagger: 0.075 }, 2.62)
        .to(glow, { x: window.innerWidth / 2, y: window.innerHeight / 2, scale: 1.25, duration: 1.4, ease: "expo.inOut" }, 2.45)
        // la ✦ llega a su lugar
        .to(star, { opacity: 1, scale: starScale, rotation: 0, x: starAt.x, y: starAt.y,
                    duration: 1.05, ease: "expo.out" }, 3.35)
        // un brillo recorre toda la marca
        .fromTo(shine, { attr: { x1: vx - 260, x2: vx - 80 } },
                       { attr: { x1: endX + 80, x2: endX + 260 }, duration: 1.35, ease: "power2.inOut" }, 3.5)
        .to(tags, { opacity: 1, y: 0, duration: 0.8, stagger: 0.06, ease: "power2.out" }, 3.75)
        .to({}, { duration: 0.6 });
      tl.timeScale(speed);

      /* --- 4) salida: "ebia" regresa a la W y la marca vuela a su lugar en el nav --- */
      function exit() {
        var ex = gsap.timeline({ onComplete: fly });
        ex.to(tags, { opacity: 0, y: -6, duration: 0.35, stagger: 0.02, ease: "power2.in" }, 0)
          .to(letters.slice().reverse(), { opacity: 0, x: -0.3 * F, duration: 0.5, stagger: 0.05, ease: "power3.in" }, 0.05)
          .to(clip, { attr: { width: 0 }, duration: 0.75, ease: "expo.inOut" }, 0.1)
          .to(star, { x: 0, y: 0, scale: 1, rotation: 180, duration: 0.85, ease: "expo.inOut" }, 0.12)
          .to(svg, { x: centerW, duration: 0.85, ease: "expo.inOut" }, 0.12);
        ex.timeScale(speed);
      }

      function fly() {
        var navLogo = $(".nav-logo");
        var navName = $(".nav-name");
        var m = svg.getScreenCTM();
        if (!navLogo || !m) { clearTimeout(safety); finish(); return; }
        var r = navLogo.getBoundingClientRect();
        var inv = m.inverse();
        pt.x = r.left; pt.y = r.top;   var a = pt.matrixTransform(inv);
        pt.x = r.right; pt.y = r.bottom; var b = pt.matrixTransform(inv);
        var sc = (b.x - a.x) / 120;

        splash.classList.add("is-leaving");
        announce();   // el hero empieza mientras sube el telón
        var fl = gsap.timeline({ onComplete: function () { clearTimeout(safety); finish(); } });
        fl.to(flyG, { x: a.x, y: a.y, scale: sc, svgOrigin: "0 0", duration: 1.15, ease: "expo.inOut" }, 0)
          .fromTo(bg, { clipPath: "inset(0% 0% 0% 0%)" },
                      { clipPath: "inset(0% 0% 100% 0%)", duration: 1.05, ease: "expo.inOut" }, 0.08)
          .to(glow, { opacity: 0, duration: 0.6 }, 0)
          .to(wStops, { stopColor: "#4B3BF0", duration: 0.5, ease: "power1.inOut" }, 0.45)
          .to(sStops, { stopColor: "#9B30D9", duration: 0.5, ease: "power1.inOut" }, 0.45);
        if (navName) fl.fromTo(navName, { opacity: 0, x: -10 }, { opacity: 1, x: 0, duration: 0.5, ease: "power2.out",
                                         clearProps: "opacity,transform" }, 0.85);
        fl.timeScale(2);
      }
    }
  }

  /* ----------------------------------------------------------
     Sonido (WebAudio, sin archivos)
     ---------------------------------------------------------- */
  var Sound = {
    ctx: null,
    enabled: true,
    ensure: function () {
      if (!this.ctx) {
        var AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        this.ctx = new AC();
      }
      if (this.ctx.state === "suspended") this.ctx.resume();
      return this.ctx;
    },
    blip: function (freq, dur, vol, type) {
      if (!this.enabled) return;
      var ctx = this.ensure();
      if (!ctx) return;
      var osc = ctx.createOscillator();
      var gain = ctx.createGain();
      osc.type = type || "sine";
      osc.frequency.setValueAtTime(freq, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.6, ctx.currentTime + dur);
      gain.gain.setValueAtTime(vol, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);
      osc.connect(gain).connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + dur);
    },
    tick: function () { this.blip(1800, 0.05, 0.02, "sine"); },
    click: function () { this.blip(620, 0.11, 0.055, "triangle"); }
  };

  function initSound() {
    document.addEventListener("click", function (e) {
      var el = e.target.closest("[data-snd]");
      if (!el) return;
      if (el.getAttribute("data-snd") === "click") Sound.click();
      else Sound.tick();
    });
    if (fineHover) {
      document.addEventListener("mouseover", function (e) {
        var el = e.target.closest('[data-snd], .btn, .nav-links a, .work-head');
        if (!el || el.__sndHover) return;
        el.__sndHover = true;
        Sound.tick();
        setTimeout(function () { el.__sndHover = false; }, 350);
      });
    }
    var toggle = $("[data-sound-toggle]");
    if (toggle) {
      toggle.addEventListener("click", function () {
        Sound.enabled = !Sound.enabled;
        toggle.setAttribute("aria-pressed", String(Sound.enabled));
        if (Sound.enabled) Sound.click();
      });
    }
  }

  /* ----------------------------------------------------------
     Blobs del hero — parallax con transform (cero repaints)
     ---------------------------------------------------------- */
  function initBlobs() {
    var blobs = $$("[data-blob]");
    if (!blobs.length) return;
    var mx = 0, my = 0;
    var state = blobs.map(function (el) {
      return { el: el, f: parseFloat(el.getAttribute("data-blob")) || 0.08, x: 0, y: 0 };
    });
    if (fineHover) {
      document.addEventListener("mousemove", function (e) {
        mx = (e.clientX / window.innerWidth - 0.5) * 2;   // -1..1
        my = (e.clientY / window.innerHeight - 0.5) * 2;
      }, { passive: true });
    }
    var heroVisible = true;
    if ("IntersectionObserver" in window) {
      var hero = $(".hero");
      if (hero) new IntersectionObserver(function (en) {
        heroVisible = en[0].isIntersecting;
      }, { threshold: 0 }).observe(hero);
    }
    addUpdater(function () {
      if (!heroVisible) return; // no gastes frames si el hero no se ve
      for (var i = 0; i < state.length; i++) {
        var s = state[i];
        var tx = mx * 120 * s.f * 10;
        var ty = my * 90 * s.f * 10;
        var dx = tx - s.x, dy = ty - s.y;
        if (dx * dx + dy * dy < 0.02) continue; // ya convergió: no re-escribas estilo
        s.x += dx * 0.045;
        s.y += dy * 0.045;
        s.el.style.transform = "translate3d(" + s.x.toFixed(1) + "px," + s.y.toFixed(1) + "px,0)";
      }
    });
  }

  /* ----------------------------------------------------------
     Cursor
     ---------------------------------------------------------- */
  function initCursor() {
    if (!fineHover) return;
    var cursor = $(".cursor");
    var dot = $(".cursor-dot");
    var ring = $(".cursor-ring");
    if (!cursor || !dot || !ring) return;
    var x = 0, y = 0, rx = 0, ry = 0, first = false;

    window.addEventListener("mousemove", function (e) {
      x = e.clientX; y = e.clientY;
      dot.style.transform = "translate3d(" + x + "px," + y + "px,0)";
      if (!first) {
        first = true;
        rx = x; ry = y;
        cursor.classList.add("is-ready");
      }
    }, { passive: true });
    document.addEventListener("mousedown", function () { cursor.classList.add("is-down"); });
    document.addEventListener("mouseup", function () { cursor.classList.remove("is-down"); });

    addUpdater(function () {
      var dx = x - rx, dy = y - ry;
      if (dx * dx + dy * dy < 0.04) return; // anillo ya pegado al puntero
      rx += dx * 0.16;
      ry += dy * 0.16;
      ring.style.transform = "translate3d(" + rx.toFixed(1) + "px," + ry.toFixed(1) + "px,0)";
    });

    var HOVERABLES = "a, button, input, textarea";
    document.addEventListener("mouseover", function (e) {
      if (e.target.closest(HOVERABLES)) cursor.classList.add("is-hover");
    });
    document.addEventListener("mouseout", function (e) {
      if (e.target.closest(HOVERABLES)) cursor.classList.remove("is-hover");
    });
  }

  /* ----------------------------------------------------------
     Nav: sólida + se esconde al bajar, aparece al subir
     ---------------------------------------------------------- */
  function initNav() {
    var nav = $("[data-nav]");
    if (nav) {
      var lastY = window.scrollY;
      var onScroll = function () {
        var y = window.scrollY;
        nav.classList.toggle("is-solid", y > 30);
        if (y > 400 && y > lastY + 6) nav.classList.add("is-hidden");
        else if (y < lastY - 6 || y < 200) nav.classList.remove("is-hidden");
        lastY = y;
      };
      window.addEventListener("scroll", onScroll, { passive: true });
      onScroll();
    }
    var burger = $("[data-burger]");
    var menu = $("[data-mobile-menu]");
    if (burger && menu) {
      burger.addEventListener("click", function () {
        var open = menu.classList.toggle("is-open");
        burger.classList.toggle("is-open", open);
        burger.setAttribute("aria-expanded", String(open));
        document.body.style.overflow = open ? "hidden" : "";
      });
      $$("a", menu).forEach(function (a) {
        a.addEventListener("click", function () {
          menu.classList.remove("is-open");
          burger.classList.remove("is-open");
          burger.setAttribute("aria-expanded", "false");
          document.body.style.overflow = "";
        });
      });
    }
  }

  /* ----------------------------------------------------------
     Scroll suave en anclas
     ---------------------------------------------------------- */
  function initSmoothAnchors() {
    document.addEventListener("click", function (e) {
      var a = e.target.closest('a[href^="#"]');
      if (!a) return;
      var id = a.getAttribute("href");
      if (!id || id === "#") return;
      var el = document.querySelector(id);
      if (!el) return;
      e.preventDefault();
      if (window.__lenis) { window.__lenis.scrollTo(el, { offset: -80, duration: 1.3 }); return; }
      window.scrollTo({
        top: el.getBoundingClientRect().top + window.scrollY - 80,
        behavior: reduced ? "auto" : "smooth"
      });
    });
  }

  /* ----------------------------------------------------------
     Split de caracteres (preserva <em> y estructura) — gotcha A.4
     ---------------------------------------------------------- */
  function splitChars(el) {
    el.setAttribute("aria-label", el.textContent.trim().replace(/\s+/g, " "));
    function wrapText(text, extraClass) {
      return text.split(/(\s+)/).map(function (chunk) {
        if (/^\s+$/.test(chunk)) return chunk;
        var chars = chunk.split("").map(function (c) {
          return '<span class="char ' + (extraClass || "") + '" aria-hidden="true">' + c.replace(/&/g, "&amp;").replace(/</g, "&lt;") + "</span>";
        }).join("");
        return '<span class="word" style="display:inline-block;white-space:nowrap">' + chars + "</span>";
      }).join("");
    }
    var html = Array.prototype.map.call(el.childNodes, function (node) {
      if (node.nodeType === 3) return wrapText(node.textContent);
      if (node.nodeName === "BR") return "<br>";
      if (node.nodeType === 1) {
        var cls = node.className || "";
        return wrapText(node.textContent, cls);
      }
      return "";
    }).join("");
    el.innerHTML = html;
    return $$(".char", el);
  }

  /* ----------------------------------------------------------
     Intro del hero (GSAP) — arranca cuando sale el splash
     ---------------------------------------------------------- */
  function initHeroIntro() {
    if (!window.gsap) return;
    var lines = $$("[data-line]");
    var fades = $$("[data-hero-fade]");
    var kicker = $(".hero-kicker");
    if (!lines.length) return;

    var allChars = [];
    lines.forEach(function (line) {
      line.style.overflow = "clip";
      allChars = allChars.concat(splitChars(line));
    });

    if (reduced) return; // contenido visible, sin coreografía

    gsap.set(allChars, { yPercent: 115, rotate: 4 });
    if (kicker) gsap.set(kicker, { autoAlpha: 0, y: 14 });
    gsap.set(fades, { autoAlpha: 0, y: 26 });

    function play() {
      var tl = gsap.timeline({ defaults: { ease: "expo.out" } });
      if (kicker) tl.to(kicker, { autoAlpha: 1, y: 0, duration: 0.7 }, 0);
      tl.to(allChars, {
        yPercent: 0, rotate: 0,
        duration: 1.05,
        stagger: { each: 0.016, from: "start" }
      }, 0.1);
      tl.to(fades, { autoAlpha: 1, y: 0, duration: 0.8, stagger: 0.12 }, 0.75);
    }
    if (splashHidden) play();
    else onSplashOut.push(play);
  }

  /* ----------------------------------------------------------
     Parallax del hero al scrollear
     ---------------------------------------------------------- */
  function initHeroParallax() {
    if (reduced || !window.gsap || !window.ScrollTrigger) return;
    // Solo movimiento (sin opacidad: un scrub de alpha atorado dejaba
    // la portada "gris" al subir rápido)
    gsap.to("[data-hero-inner]", {
      y: -50,
      ease: "none",
      scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom top", scrub: 0.6, invalidateOnRefresh: true }
    });
  }

  /* ----------------------------------------------------------
     Manifiesto — palabras que se encienden con el scroll
     ---------------------------------------------------------- */
  function initScrubWords() {
    var el = $("[data-scrub-words]");
    if (!el) return;
    var words = el.textContent.trim().split(/\s+/);
    el.innerHTML = words.map(function (w) {
      var cls = "w";
      if (/^Webia/.test(w)) cls += " grad-text";
      return '<span class="' + cls + '">' + w.replace(/&/g, "&amp;").replace(/</g, "&lt;") + "</span>";
    }).join(" ");
    if (!window.gsap || !window.ScrollTrigger || reduced) return;
    gsap.fromTo($$(".w", el),
      { opacity: 0.14 },
      {
        opacity: 1,
        stagger: 0.04,
        ease: "none",
        scrollTrigger: {
          trigger: el,
          start: "top 80%",
          end: "bottom 45%",
          scrub: 0.4
        }
      });
  }

  /* ----------------------------------------------------------
     Reveals (IO + red de seguridad 6s)
     ---------------------------------------------------------- */
  function initReveals() {
    var targets = $$(".reveal");
    if (!targets.length) return;
    if (!("IntersectionObserver" in window)) {
      targets.forEach(function (el) { el.classList.add("is-visible"); });
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.01, rootMargin: "0px 0px -4% 0px" });
    targets.forEach(function (el) { io.observe(el); });

    setTimeout(function () {
      $$(".reveal:not(.is-visible)").forEach(function (el) {
        if (el.getBoundingClientRect().top < window.innerHeight) {
          el.classList.add("is-visible");
        }
      });
    }, 6000);
  }

  /* ----------------------------------------------------------
     Tilt 3D (suave en cards, profundo en mockups)
     ---------------------------------------------------------- */
  function initTilt() {
    if (!fineHover || reduced) return;
    var els = $$("[data-tilt], [data-tilt-deep]");
    els.forEach(function (el) {
      if (el.__tiltBound) return;
      el.__tiltBound = true;
      var deep = el.hasAttribute("data-tilt-deep");
      var max = deep ? 7 : 3.5;
      var s = { rx: 0, ry: 0, trx: 0, try_: 0, active: false };

      el.addEventListener("mousemove", function (e) {
        var r = el.getBoundingClientRect();
        var px = (e.clientX - r.left) / r.width - 0.5;
        var py = (e.clientY - r.top) / r.height - 0.5;
        s.try_ = px * max * 2;
        s.trx = -py * max * 2;
        s.active = true;
      }, { passive: true });
      el.addEventListener("mouseout", function (e) {
        if (el.contains(e.relatedTarget)) return;
        s.trx = 0; s.try_ = 0;
      });

      addUpdater(function () {
        if (!s.active) return;
        s.rx += (s.trx - s.rx) * 0.12;
        s.ry += (s.try_ - s.ry) * 0.12;
        el.style.transform = "perspective(800px) rotateX(" + s.rx.toFixed(2) + "deg) rotateY(" + s.ry.toFixed(2) + "deg)" + (deep ? "" : " translateY(" + (Math.abs(s.rx) + Math.abs(s.ry) > 0.3 ? -4 : 0) + "px)");
        if (Math.abs(s.rx) < 0.02 && Math.abs(s.ry) < 0.02 && s.trx === 0 && s.try_ === 0) {
          el.style.transform = "";
          s.active = false;
        }
      });
    });
  }

  /* ----------------------------------------------------------
     Botones magnéticos
     ---------------------------------------------------------- */
  function initMagnetic() {
    if (!fineHover || reduced) return;
    $$("[data-magnetic]").forEach(function (btn) {
      if (btn.__magBound) return;
      btn.__magBound = true;
      btn.addEventListener("mousemove", function (e) {
        var r = btn.getBoundingClientRect();
        var dx = (e.clientX - r.left - r.width / 2) * 0.28;
        var dy = (e.clientY - r.top - r.height / 2) * 0.28;
        btn.style.transform = "translate(" + dx.toFixed(1) + "px," + (dy - 2).toFixed(1) + "px)";
      }, { passive: true });
      btn.addEventListener("mouseout", function (e) {
        if (btn.contains(e.relatedTarget)) return;
        btn.style.transform = "";
      });
    });
  }

  /* ----------------------------------------------------------
     Screenshots en vivo: al cargar, el mock adopta la imagen
     ---------------------------------------------------------- */
  function initMockShots() {
    $$(".mock-shot").forEach(function (img) {
      function mark() {
        var screen = img.closest(".mock-screen");
        if (screen && img.naturalWidth > 50) screen.classList.add("has-shot");
      }
      if (img.complete && img.naturalWidth > 0) mark();
      else img.addEventListener("load", mark);
    });
  }

  /* ----------------------------------------------------------
     Filas de trabajo (acordeón)
     ---------------------------------------------------------- */
  function initWorkRows() {
    $$("[data-work-row]").forEach(function (row) {
      var head = $(".work-head", row);
      if (!head || head.__bound) return;
      head.__bound = true;
      head.addEventListener("click", function () {
        var open = row.classList.toggle("is-open");
        head.setAttribute("aria-expanded", String(open));
      });
    });
  }

  /* ----------------------------------------------------------
     Count-up de stats
     ---------------------------------------------------------- */
  function initCounters() {
    var nums = $$("[data-count-to]");
    if (!nums.length || !("IntersectionObserver" in window)) return;
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        io.unobserve(entry.target);
        var el = entry.target;
        var to = parseFloat(el.getAttribute("data-count-to")) || 0;
        var start = null, dur = 1400;
        function step(t) {
          if (!start) start = t;
          var p = Math.min((t - start) / dur, 1);
          var eased = 1 - Math.pow(1 - p, 3);
          el.textContent = Math.round(to * eased).toLocaleString("es-MX");
          if (p < 1) requestAnimationFrame(step);
        }
        if (reduced) el.textContent = Math.round(to).toLocaleString("es-MX");
        else requestAnimationFrame(step);
      });
    }, { threshold: 0.01 });
    nums.forEach(function (el) { io.observe(el); });
  }

  /* ----------------------------------------------------------
     Headers de sección con entrada GSAP (clip + skew sutil)
     ---------------------------------------------------------- */
  function initSectionHeads() {
    if (!window.gsap || !window.ScrollTrigger || reduced) return;
    $$(".section-head h2").forEach(function (h) {
      gsap.from(h, {
        yPercent: 30, autoAlpha: 0, skewY: 2.5,
        duration: 0.9, ease: "expo.out",
        scrollTrigger: { trigger: h, start: "top 88%" }
      });
      h.classList.remove("reveal"); // evita doble animación
      h.classList.add("is-visible");
    });
  }

  /* ----------------------------------------------------------
     Entradas escalonadas de grids (GSAP)
     ---------------------------------------------------------- */
  function initStaggerGrids() {
    if (!window.gsap || !window.ScrollTrigger || reduced) return;
    [".services-grid", ".price-grid", ".process-steps"].forEach(function (sel) {
      var grid = $(sel);
      if (!grid) return;
      var items = Array.prototype.slice.call(grid.children);
      items.forEach(function (el) { el.classList.remove("reveal", "d1", "d2"); el.classList.add("is-visible"); });
      // entrada moderna: blur-up limpio, sin rotaciones
      gsap.from(items, {
        y: 42,
        autoAlpha: 0,
        filter: "blur(14px)",
        scale: 0.985,
        duration: 0.85,
        ease: "power3.out",
        stagger: 0.09,
        clearProps: "filter,transform",
        scrollTrigger: { trigger: grid, start: "top 86%" }
      });
    });
  }

  /* ----------------------------------------------------------
     Marquee que reacciona a la velocidad del scroll
     ---------------------------------------------------------- */
  function initMarqueeVelocity() {
    var wrap = $(".marquee");
    if (!wrap || !window.gsap || !window.ScrollTrigger || reduced) return;
    var proxy = { skew: 0 };
    var clamp = gsap.utils.clamp(-10, 10);
    ScrollTrigger.create({
      onUpdate: function (self) {
        var skew = clamp(self.getVelocity() / -150);
        if (Math.abs(skew) > Math.abs(proxy.skew)) {
          proxy.skew = skew;
          gsap.to(proxy, {
            skew: 0, duration: 0.9, ease: "power3",
            overwrite: true,
            onUpdate: function () { wrap.style.transform = "skewX(" + proxy.skew + "deg)"; }
          });
        }
      }
    });
  }

  /* ----------------------------------------------------------
     Parallax sutil: watermark del footer + mockups
     ---------------------------------------------------------- */
  function initScrollParallax() {
    if (!window.gsap || !window.ScrollTrigger || reduced) return;
    var wm = $(".footer-watermark");
    if (wm) {
      gsap.from(wm, {
        yPercent: 40,
        ease: "none",
        scrollTrigger: { trigger: ".footer", start: "top bottom", end: "bottom bottom", scrub: 0.5 }
      });
    }
    $$(".contact-badge").forEach(function (b) {
      gsap.from(b, {
        scale: 0, rotate: -90,
        duration: 0.8, ease: "back.out(1.7)",
        scrollTrigger: { trigger: ".contact", start: "top 70%" }
      });
    });
  }


  function initScrollBar(){
    var bar=$("[data-scroll-bar] i"); if(!bar) return;
    var target=0,cur=0;
    function calc(){var m=document.documentElement.scrollHeight-window.innerHeight;target=m>0?(window.scrollY/m)*100:0;}
    window.addEventListener("scroll",calc,{passive:true});window.addEventListener("resize",calc);calc();
    addUpdater(function(){var d=target-cur;if(Math.abs(d)<0.05)return;cur+=d*0.12;bar.style.width=cur.toFixed(2)+"%";});
  }
  function initImageParallax(){
    if(reduced||!window.gsap||!window.ScrollTrigger)return;
    var hero=$("[data-parallax]");
    if(hero)gsap.to(hero,{yPercent:14,ease:"none",scrollTrigger:{trigger:".hero",start:"top top",end:"bottom top",scrub:0.5}});
    $$("[data-parallax-in]").forEach(function(img){
      gsap.fromTo(img,{yPercent:-9},{yPercent:9,ease:"none",scrollTrigger:{trigger:img.parentElement,start:"top bottom",end:"bottom top",scrub:0.6}});
    });
  }
  function initSectionNumbers(){
    var n=0;
    $$("section[id] .section-head .kicker, .systems .kicker-light").forEach(function(k){
      if(k.previousElementSibling&&k.previousElementSibling.classList.contains("sec-num"))return;
      n++;var s=document.createElement("span");s.className="sec-num";s.textContent="S."+String(n).padStart(2,"0");
      k.parentNode.insertBefore(s,k);
    });
  }

  /* ----------------------------------------------------------
     WhatsApp / formulario / plan
     ---------------------------------------------------------- */
  function waNumber() { return String(data.whatsapp || "").replace(/\D/g, ""); }
  function waConfigured(n) { return n && !/^521?0{6,}$/.test(n); }

  function initWhatsAppLinks() {
    var n = waNumber();
    if (!waConfigured(n)) return;
    $$("[data-wa-link]").forEach(function (a) {
      a.href = "https://wa.me/" + n + "?text=" + encodeURIComponent("Hola WebIA, quiero agendar mi diagnóstico de 20 minutos 👋");
    });
  }
  function initPlanButtons() {
    var field = $("[data-plan-field]");
    if (!field) return;
    $$("[data-plan]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        field.value = btn.getAttribute("data-plan") || "";
      });
    });
  }
  /* Agenda: todos los días, llamadas que empiezan de 8 am a 6 pm (hora del centro de México).
     No consulta ningún calendario: la cita se confirma por WhatsApp. */
  var AGENDA = { days: 14, from: 8, to: 18, notice: 1 };
  function hourLabel(h) { return (h % 12 || 12) + ":00 " + (h < 12 ? "am" : "pm"); }
  function agendaText(f) {
    var d = f.get("dia"), h = f.get("hora");
    if (!d || !h) return "";
    return new Intl.DateTimeFormat("es-MX", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" })
      .format(new Date(d + "T12:00:00Z")).replace(",", "") + " a las " + hourLabel(+h) + " (centro de México)";
  }
  function initAgenda() {
    var days = $("[data-ag-days]"), hours = $("[data-ag-hours]");
    if (!days || !hours) return;
    // "ahora" en el centro de México (UTC-6 todo el año), sin importar dónde esté quien visita
    var now = new Date(Date.now() - 6 * 3600e3);
    var hourNow = now.getUTCHours() + now.getUTCMinutes() / 60;
    function chip(name, value, html) {
      var l = document.createElement("label");
      l.className = "ag-chip";
      l.innerHTML = '<input type="radio" name="' + name + '" value="' + value + '" required><span>' + html + "</span>";
      return l;
    }
    var skip = hourNow + AGENDA.notice > AGENDA.to ? 1 : 0;
    var today = "";
    for (var i = skip; i < AGENDA.days + skip; i++) {
      var d = new Date(now.getTime() + i * 864e5);
      var iso = d.toISOString().slice(0, 10);
      if (i === 0) today = iso;
      var wd = i === 0 ? "Hoy" : new Intl.DateTimeFormat("es-MX", { weekday: "short", timeZone: "UTC" }).format(d).replace(".", "");
      var mo = new Intl.DateTimeFormat("es-MX", { month: "short", timeZone: "UTC" }).format(d).replace(".", "");
      days.appendChild(chip("dia", iso, "<small>" + wd + "</small><b>" + d.getUTCDate() + "</b><small>" + mo + "</small>"));
    }
    for (var h = AGENDA.from; h <= AGENDA.to; h++) hours.appendChild(chip("hora", h, hourLabel(h)));
    days.addEventListener("change", function (e) {
      $$("input", hours).forEach(function (r) {
        r.disabled = e.target.value === today && +r.value < hourNow + AGENDA.notice;
        if (r.disabled) r.checked = false;
      });
    });
  }
  function initContactForm() {
    var form = $("[data-contact-form]");
    if (!form) return;
    var ok = $("[data-form-ok]");

    function composeMessage() {
      var f = new FormData(form);
      var plan = f.get("plan");
      return "Hola WebIA 👋\n" +
        "Soy " + (f.get("nombre") || "") + ", de " + (f.get("negocio") || "") + ".\n" +
        "Quiero mi diagnóstico de 20 minutos el " + agendaText(f) + ".\n" +
        (plan ? "Me interesa: " + plan + "." : "");
    }

    function sendToEmail() {
      // Envío real al correo vía FormSubmit (sin backend).
      // La primera vez que llegue un envío, FormSubmit manda un correo
      // de activación a esa dirección: hay que darle "Activate".
      if (!data.email || data.email.indexOf("@") < 1) return;
      try {
        var f = new FormData(form);
        fetch("https://formsubmit.co/ajax/" + encodeURIComponent(data.email), {
          method: "POST",
          headers: { "Content-Type": "application/json", "Accept": "application/json" },
          body: JSON.stringify({
            _subject: "🟣 Nuevo diagnóstico desde webia",
            nombre: f.get("nombre") || "",
            negocio: f.get("negocio") || "",
            plan: f.get("plan") || "(sin plan elegido)",
            cita: agendaText(f)
          })
        }).catch(function () {});
      } catch (_) {}
    }

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (!form.reportValidity()) return;
      sendToEmail(); // llega al correo de Webia
      var msg = composeMessage();
      var n = waNumber();
      var url = waConfigured(n)
        ? "https://wa.me/" + n + "?text=" + encodeURIComponent(msg) // llega a tu WhatsApp
        : "mailto:" + (data.email || "webiaservices@gmail.com") +
          "?subject=" + encodeURIComponent("Quiero agendar mi diagnóstico") +
          "&body=" + encodeURIComponent(msg);
      window.open(url, "_blank");
      if (ok) ok.hidden = false;
    });

    var emailBtn = $("[data-send-email]");
    if (emailBtn) {
      emailBtn.addEventListener("click", function () {
        if (!form.reportValidity()) return;
        sendToEmail();
        location.href = "mailto:" + (data.email || "webiaservices@gmail.com") +
          "?subject=" + encodeURIComponent("Quiero agendar mi diagnóstico") +
          "&body=" + encodeURIComponent(composeMessage());
        if (ok) ok.hidden = false;
      });
    }
  }

  /* ----------------------------------------------------------
     Boot
     ---------------------------------------------------------- */
  function boot() {
    safe(initSplash, "initSplash");
    safe(initSound, "initSound");
    safe(initBlobs, "initBlobs");
    safe(initCursor, "initCursor");
    safe(initNav, "initNav");
    safe(initSmoothAnchors, "initSmoothAnchors");
    safe(initAgenda, "initAgenda");
    safe(initScrollBar, "initScrollBar");
    safe(initSectionNumbers, "initSectionNumbers");
    safe(initReveals, "initReveals");
    safe(initMockShots, "initMockShots");
    safe(initWorkRows, "initWorkRows");
    safe(initCounters, "initCounters");
    safe(initTilt, "initTilt");
    safe(initMagnetic, "initMagnetic");
    safe(initWhatsAppLinks, "initWhatsAppLinks");
    safe(initPlanButtons, "initPlanButtons");
    safe(initContactForm, "initContactForm");

    if (window.gsap && window.ScrollTrigger) {
      try { gsap.registerPlugin(ScrollTrigger); } catch (_) {}
      safe(initHeroIntro, "initHeroIntro");
      safe(initHeroParallax, "initHeroParallax");
      safe(initScrubWords, "initScrubWords");
      safe(initSectionHeads, "initSectionHeads");
      safe(initStaggerGrids, "initStaggerGrids");
      safe(initMarqueeVelocity, "initMarqueeVelocity");
      safe(initScrollParallax, "initScrollParallax");
      safe(initImageParallax, "initImageParallax");
    } else {
      safe(initScrubWords, "initScrubWords"); // sin GSAP: solo wrap, texto visible
    }

    startLoop();
    document.documentElement.classList.add("is-ready");
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
