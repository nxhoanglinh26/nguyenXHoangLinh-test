/*
 * Homepage "Bridging Business Goals..." Venn model animation.
 * A: assembles as the section scrolls in (scrubbed, reverses on scroll up)
 * B: ambient loop afterwards: the orbit tilts, a light travels round it, the centre glow breathes
 * C: cursor parallax on devices with a mouse
 * Users who ask for reduced motion get the static, fully assembled model.
 */
(function () {
  var root = document.getElementById("bmModel");
  if (!root || typeof gsap === "undefined") return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  if (typeof ScrollTrigger !== "undefined") gsap.registerPlugin(ScrollTrigger);

  var svg = root.querySelector("svg");
  var section = root.closest(".business") || root;
  var CX = 747.5, CY = 592, RX = 458.5, RY = 95;

  function one(sel) { return svg.querySelector(sel); }
  function all(sel) { return svg.querySelectorAll(sel); }

  var sideLeft = one(".bm-side--left .bm-in");
  var sideRight = one(".bm-side--right .bm-in");
  var rings = all(".bm-ring");
  var band = one(".bm-band");
  var glow = one(".bm-glow");
  var glowCenter = one(".bm-glow-center");
  var labels = all(".bm-label");
  var dotBack = one(".bm-dot--back");
  var dotFront = one(".bm-dot--front");

  /* ---------- A: assemble on scroll ---------- */
  var assembled = 0; // 0..1, how far the scroll-in has gone
  gsap.set(rings, { attr: { "stroke-dasharray": 1, "stroke-dashoffset": 1 } });

  var tl = gsap.timeline({
    defaults: { ease: "power2.out" },
    scrollTrigger: {
      trigger: root,
      start: "top 70%",
      end: "center 50%",
      scrub: 1,
      // the page's earlier pinned sections are created after this script runs;
      // refresh this trigger last so their pin spacing is counted
      refreshPriority: -1,
      onUpdate: function (self) { assembled = self.progress; },
    },
  });
  tl.from(sideLeft, { x: -280, opacity: 0, duration: 1 }, 0)
    .from(sideRight, { x: 280, opacity: 0, duration: 1 }, 0)
    .from(glow, { opacity: 0, duration: 0.8 }, 0.45)
    .to(rings, { attr: { "stroke-dashoffset": 0 }, duration: 1, ease: "none" }, 0.5)
    .from(band, { opacity: 0, duration: 0.6 }, 0.8)
    .from(labels, { opacity: 0, y: 24, duration: 0.5, stagger: 0.15 }, 1.05);

  /* ---------- B: ambient loop ---------- */
  var loops = [
    gsap.to(all(".bm-tilt"), {
      scaleY: 1.22,
      svgOrigin: CX + " " + CY,
      duration: 3.6,
      ease: "sine.inOut",
      yoyo: true,
      repeat: -1,
      paused: true,
    }),
    gsap.to(glowCenter, {
      opacity: 0.55,
      scale: 1.08,
      svgOrigin: "747 565",
      duration: 2.6,
      ease: "sine.inOut",
      yoyo: true,
      repeat: -1,
      paused: true,
    }),
  ];

  var angle = Math.PI * 0.15;
  var SPEED = 0.45; // radians per second

  function placeDot(dt) {
    angle += SPEED * dt;
    var x = CX + RX * Math.cos(angle);
    var y = CY + RY * Math.sin(angle);
    var front = Math.sin(angle) >= 0; // lower half of the ellipse faces the viewer
    var depth = 0.75 + 0.25 * Math.sin(angle);
    var show = assembled > 0.92 ? 1 : 0;
    var t = "translate(" + x.toFixed(1) + " " + y.toFixed(1) + ") scale(" + depth.toFixed(3) + ")";
    dotFront.setAttribute("transform", t);
    dotBack.setAttribute("transform", t);
    dotFront.style.opacity = front ? show : 0;
    dotBack.style.opacity = front ? 0 : show * 0.8;
  }

  /* ---------- C: cursor parallax (mouse only) ---------- */
  var finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  var layers = [
    { el: one(".bm-glow"), depth: 0.4 },
    { el: one(".bm-orbit--back"), depth: 0.7, turn: true },
    { el: one(".bm-side--left"), depth: 1 },
    { el: one(".bm-side--right"), depth: 1 },
    { el: one(".bm-orbit--front"), depth: 1.3, turn: true },
    { el: one(".bm-labels"), depth: 1.5 },
  ];
  var target = { x: 0, y: 0 }, cur = { x: 0, y: 0 };

  if (finePointer) {
    section.addEventListener("mousemove", function (e) {
      var r = section.getBoundingClientRect();
      target.x = (e.clientX - r.left) / r.width - 0.5;
      target.y = (e.clientY - r.top) / r.height - 0.5;
    });
    section.addEventListener("mouseleave", function () {
      target.x = 0;
      target.y = 0;
    });
  }

  function parallax() {
    cur.x += (target.x - cur.x) * 0.06;
    cur.y += (target.y - cur.y) * 0.06;
    for (var i = 0; i < layers.length; i++) {
      var l = layers[i];
      var tx = (cur.x * 48 * l.depth).toFixed(2);
      var ty = (cur.y * 24 * l.depth).toFixed(2);
      var t = "translate(" + tx + " " + ty + ")";
      if (l.turn) t += " rotate(" + (cur.x * 5).toFixed(2) + " " + CX + " " + CY + ")";
      l.el.setAttribute("transform", t);
    }
  }

  /* ---------- run only while the section is on screen ---------- */
  var last = 0;
  function tick(time) {
    var dt = last ? Math.min(time - last, 0.1) : 0;
    last = time;
    placeDot(dt);
    if (finePointer) parallax();
  }

  var running = false;
  function start() {
    if (running) return;
    running = true;
    last = 0;
    loops.forEach(function (t) { t.play(); });
    gsap.ticker.add(tick);
  }
  function stop() {
    if (!running) return;
    running = false;
    loops.forEach(function (t) { t.pause(); });
    gsap.ticker.remove(tick);
  }

  if ("IntersectionObserver" in window) {
    new IntersectionObserver(function (entries) {
      entries[0].isIntersecting ? start() : stop();
    }, { rootMargin: "100px 0px" }).observe(section);
  } else {
    start();
  }
})();
