/*
 * Homepage "Bridging Business Goals..." Venn model animation, a ~15s loop that starts
 * once the model scrolls into view:
 *  1. the outlines of the two big circles are drawn (trim path) from the point where they meet
 *     at the top, outwards in both directions; their fill fades in once they are closed
 *  2. the orbit is drawn, then a light travels round it
 *  3. after a few seconds the orbit retracts and the circles un-draw back to the start point
 * Meanwhile the orbit tilts and the centre glow breathes. Scrolling back above the section
 * resets the loop. Users who ask for reduced motion get the static, fully drawn model.
 */
(function () {
  var root = document.getElementById("bmModel");
  if (!root || typeof gsap === "undefined" || typeof ScrollTrigger === "undefined") return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  gsap.registerPlugin(ScrollTrigger);

  var svg = root.querySelector("svg");
  var section = root.closest(".business") || root;
  var CX = 747.5, CY = 592, RX = 458.5, RY = 95;

  function one(sel) { return svg.querySelector(sel); }
  function all(sel) { return svg.querySelectorAll(sel); }

  var outlines = all(".bm-outline");
  var fills = all(".bm-side .bm-in");
  var rings = all(".bm-ring");
  var band = one(".bm-band");
  var glow = one(".bm-glow");
  var circleLabels = [one(".bm-label--user"), one(".bm-label--business")];
  var orbitLabels = [one(".bm-label--creativity"), one(".bm-label--impact")];
  var dotBack = one(".bm-dot--back");
  var dotFront = one(".bm-dot--front");
  var dot = { v: 0 }; // 0..1 visibility of the travelling light

  var HIDDEN = { attr: { "stroke-dasharray": "1 1", "stroke-dashoffset": 1 } };
  gsap.set([outlines, rings], HIDDEN);
  gsap.set([fills, glow, band], { opacity: 0 });

  function labelsIn(els, at) {
    loop.fromTo(els, { opacity: 0, y: 16 }, { opacity: 1, y: 0, duration: 0.9, stagger: 0.2, ease: "power2.out" }, at);
  }

  var loop = gsap.timeline({ paused: true, repeat: -1 });

  // 1. draw the circles: slow at first, then faster
  loop
    .to(outlines, { attr: { "stroke-dashoffset": 0 }, duration: 3.2, ease: "power1.in" }, 0)
    .to(fills, { opacity: 1, duration: 1.2, ease: "sine.inOut" }, 2.6)
    .to(glow, { opacity: 1, duration: 2.4, ease: "sine.inOut" }, 0.8);
  labelsIn(circleLabels, 3.0);

  // 2. the orbit, then the light
  loop
    .to(rings, { attr: { "stroke-dashoffset": 0 }, duration: 1.8, ease: "power1.inOut" }, 3.5)
    .to(band, { opacity: 1, duration: 1, ease: "power1.out" }, 4.1)
    .to(dot, { v: 1, duration: 0.6 }, 4.9);
  labelsIn(orbitLabels, 4.5);

  // 3. hold about 5.5s, then reverse: the orbit first, then the circles
  loop
    .to(dot, { v: 0, duration: 0.4 }, 10.6)
    .to([circleLabels, orbitLabels], { opacity: 0, duration: 0.6 }, 10.6)
    .to(rings, { attr: { "stroke-dashoffset": 1 }, duration: 1.2, ease: "power1.in" }, 10.7)
    .to(band, { opacity: 0, duration: 0.8 }, 10.9)
    .to(fills, { opacity: 0, duration: 1, ease: "sine.inOut" }, 11.5)
    .to(outlines, { attr: { "stroke-dashoffset": 1 }, duration: 2.4, ease: "power1.inOut" }, 11.9)
    .to(glow, { opacity: 0, duration: 1.8, ease: "sine.inOut" }, 12.3)
    .to({}, { duration: 0.8 }, 14.3); // short pause before it starts again

  // ambient motion while the orbit is up
  var ambient = [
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

  // the light: drawn in front of the circles on the near half of the orbit, behind them on the far half
  var angle = Math.PI * 0.15;
  function placeDot(dt) {
    angle += 0.45 * dt;
    var x = CX + RX * Math.cos(angle);
    var y = CY + RY * Math.sin(angle);
    var front = Math.sin(angle) >= 0;
    var depth = 0.75 + 0.25 * Math.sin(angle);
    var t = "translate(" + x.toFixed(1) + " " + y.toFixed(1) + ") scale(" + depth.toFixed(3) + ")";
    dotFront.setAttribute("transform", t);
    dotBack.setAttribute("transform", t);
    dotFront.style.opacity = front ? dot.v : 0;
    dotBack.style.opacity = front ? 0 : dot.v * 0.8;
  }

  var last = 0;
  function tick(time) {
    var dt = last ? Math.min(time - last, 0.1) : 0;
    last = time;
    placeDot(dt);
  }

  /* start when the model scrolls into view; pause everything while the section is off screen */
  var entered = false, visible = false, running = false;

  function sync() {
    var on = entered && visible;
    if (on === running) return;
    running = on;
    if (on) {
      loop.resume();
      ambient.forEach(function (t) { t.play(); });
      last = 0;
      gsap.ticker.add(tick);
    } else {
      loop.pause();
      ambient.forEach(function (t) { t.pause(); });
      gsap.ticker.remove(tick);
    }
  }

  ScrollTrigger.create({
    trigger: root,
    start: "top 75%",
    end: "max",
    // the page's earlier pinned sections are created after this script runs;
    // refresh this trigger last so their pin spacing is counted
    refreshPriority: -1,
    onEnter: function () { entered = true; sync(); },
    onLeaveBack: function () { entered = false; loop.pause(0); sync(); },
  });

  if ("IntersectionObserver" in window) {
    new IntersectionObserver(function (entries) {
      visible = entries[0].isIntersecting;
      sync();
    }, { rootMargin: "100px 0px" }).observe(section);
  } else {
    visible = true;
  }
})();
