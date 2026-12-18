/*
 * Homepage "Bridging Business Goals..." Venn model animation.
 * A: plays once the section scrolls into view (replays if the visitor scrolls back above it and returns)
 * B: continuous loop: light strokes trace the two circles and the orbit (trim path),
 *    the orbit tilts and the centre glow breathes
 * C: cursor parallax on devices with a mouse
 * Users who ask for reduced motion get the static, fully assembled model.
 */
(function () {
  var root = document.getElementById("bmModel");
  if (!root || typeof gsap === "undefined" || typeof ScrollTrigger === "undefined") return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  gsap.registerPlugin(ScrollTrigger);

  var svg = root.querySelector("svg");
  var section = root.closest(".business") || root;
  var CX = 747.5, CY = 592;

  function one(sel) { return svg.querySelector(sel); }
  function all(sel) { return svg.querySelectorAll(sel); }

  var rings = all(".bm-ring");
  var trims = all(".bm-trim");

  /* ---------- A: assemble when the section comes into view ---------- */
  gsap.set(rings, { attr: { "stroke-dasharray": 1, "stroke-dashoffset": 1 } });

  var intro = gsap.timeline({ paused: true, defaults: { ease: "power3.out" } });
  intro
    .from(one(".bm-side--left .bm-in"), { x: -320, opacity: 0, duration: 1.8 }, 0)
    .from(one(".bm-side--right .bm-in"), { x: 320, opacity: 0, duration: 1.8 }, 0)
    .from(one(".bm-glow"), { opacity: 0, duration: 1.4, ease: "power1.out" }, 0.9)
    .to(rings, { attr: { "stroke-dashoffset": 0 }, duration: 1.8, ease: "power1.inOut" }, 1.0)
    .from(one(".bm-band"), { opacity: 0, duration: 1, ease: "power1.out" }, 1.7)
    .from(all(".bm-label"), { opacity: 0, y: 24, duration: 0.9, stagger: 0.25 }, 2.1)
    .to(trims, { opacity: 1, duration: 1.4, ease: "power1.inOut" }, 2.6);

  ScrollTrigger.create({
    trigger: root,
    start: "top 75%",
    end: "max",
    // the page's earlier pinned sections are created after this script runs;
    // refresh this trigger last so their pin spacing is counted
    refreshPriority: -1,
    onEnter: function () { intro.play(); },
    onLeaveBack: function () { intro.pause(0); },
  });

  /* ---------- B: continuous loop ---------- */
  var loops = [
    gsap.to(all(".bm-tilt"), {
      scaleY: 1.22,
      svgOrigin: CX + " " + CY,
      duration: 4.5,
      ease: "sine.inOut",
      yoyo: true,
      repeat: -1,
      paused: true,
    }),
    gsap.to(one(".bm-glow-center"), {
      opacity: 0.55,
      scale: 1.08,
      svgOrigin: "747 565",
      duration: 3,
      ease: "sine.inOut",
      yoyo: true,
      repeat: -1,
      paused: true,
    }),
  ];

  // Trim path: a lit segment travels round each outline while it stretches and shrinks.
  // The two circles run in opposite directions, so their lights cross in the overlap.
  var tracks = [
    { key: "left", period: 9, dir: 1, phase: 0 },
    { key: "right", period: 9, dir: -1, phase: 0 },
    { key: "orbit", period: 7, dir: 1, phase: 0.35 },
  ].map(function (t) {
    t.paths = svg.querySelectorAll('.bm-trim[data-trim="' + t.key + '"] > *');
    return t;
  });

  function frac(v) { return v - Math.floor(v); }

  function drawTrims(time) {
    for (var i = 0; i < tracks.length; i++) {
      var t = tracks[i];
      var head = frac(t.phase + (t.dir * time) / t.period);
      var len = 0.1 + 0.2 * (0.5 + 0.5 * Math.sin((time / t.period) * Math.PI * 3 + t.phase * 6));
      var dash = len.toFixed(4) + " " + (1 - len).toFixed(4);
      // keep the leading end of the segment at "head" whichever way it travels
      var offset = (-(head - (t.dir > 0 ? len : 0))).toFixed(4);
      for (var j = 0; j < t.paths.length; j++) {
        t.paths[j].style.strokeDasharray = dash;
        t.paths[j].style.strokeDashoffset = offset;
      }
    }
  }

  /* ---------- C: cursor parallax (mouse only) ---------- */
  var finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  var layers = [
    { el: one(".bm-glow"), depth: 0.4 },
    { el: one(".bm-orbit--back"), depth: 0.7, turn: true },
    { el: one(".bm-side--left"), depth: 1 },
    { el: one(".bm-side--right"), depth: 1 },
    { el: one(".bm-circles"), depth: 1 },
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
      var t = "translate(" + (cur.x * 48 * l.depth).toFixed(2) + " " + (cur.y * 24 * l.depth).toFixed(2) + ")";
      if (l.turn) t += " rotate(" + (cur.x * 5).toFixed(2) + " " + CX + " " + CY + ")";
      l.el.setAttribute("transform", t);
    }
  }

  /* ---------- run the loop only while the section is on screen ---------- */
  function tick(time) {
    drawTrims(time);
    if (finePointer) parallax();
  }

  var running = false;
  function start() {
    if (running) return;
    running = true;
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
