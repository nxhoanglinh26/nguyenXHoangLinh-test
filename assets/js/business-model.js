/*
 * Homepage "Bridging Business Goals..." Venn model animation. Starts once the model scrolls
 * into view and loops with no pause, alternating two ~34s passes:
 *  1. the outlines of the two big circles are drawn (trim path) from the point where they meet
 *     at the top: over the top of the circles on one pass, down through the overlap on the next;
 *     their fill fades in once they are closed
 *  2. the orbit is drawn, then a light travels round it exactly twice
 *  3. the orbit retracts and the circles un-draw back to the start point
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
  var DOT_START = Math.PI * 0.5; // front-centre of the orbit
  var dot = { v: 0, a: DOT_START }; // visibility and angle of the travelling light

  /* the section title rises in line by line, like the other section headings */
  var title = section.querySelector(".business__title");
  if (title && typeof SplitText !== "undefined") {
    gsap.registerPlugin(SplitText);
    SplitText.create(title, {
      type: "lines",
      autoSplit: true, // re-split when fonts load or the width changes
      onSplit: function (self) {
        return gsap.from(self.lines, {
          y: 60,
          opacity: 0,
          duration: 1.1,
          stagger: 0.15,
          ease: "power3.out",
          scrollTrigger: {
            trigger: title,
            start: "top 85%",
            toggleActions: "play none none reset",
            refreshPriority: -1,
          },
        });
      },
    });
  }

  gsap.set([outlines, rings], { attr: { "stroke-dasharray": "1 1", "stroke-dashoffset": 1 } });
  gsap.set([fills, glow, band], { opacity: 0 });

  var DRAW = 2; // seconds to draw the two circles
  var LAPS = 2, LAP = 14; // the light goes round twice, 14s a lap

  var loop = gsap.timeline({ paused: true, repeat: -1 });

  // Each outline path starts and ends at the top meeting point. Dash offset 1 -> 0 draws it
  // in the path's direction (over the top), -1 -> 0 in the other (down through the overlap).
  function pass(at, from) {
    var t = at;
    function labelsIn(els, when) {
      loop.fromTo(els, { opacity: 0, y: 16 }, { opacity: 1, y: 0, duration: 0.8, stagger: 0.2, ease: "power2.out" }, when);
    }

    // 1. the circles
    loop
      .fromTo(outlines, { attr: { "stroke-dashoffset": from } }, { attr: { "stroke-dashoffset": 0 }, duration: DRAW, ease: "power1.in" }, t)
      .to(glow, { opacity: 1, duration: 1.8, ease: "sine.inOut" }, t + 0.4)
      .to(fills, { opacity: 1, duration: 1, ease: "sine.inOut" }, t + DRAW - 0.4);
    labelsIn(circleLabels, t + DRAW - 0.2);

    // 2. the orbit, then two laps of the light
    t += DRAW + 0.2;
    loop
      .to(rings, { attr: { "stroke-dashoffset": 0 }, duration: 1.6, ease: "power1.inOut" }, t)
      .to(band, { opacity: 1, duration: 1, ease: "power1.out" }, t + 0.6);
    labelsIn(orbitLabels, t + 0.9);

    t += 1.4;
    var laps = LAPS * LAP;
    loop
      .fromTo(dot, { a: DOT_START }, { a: DOT_START + LAPS * Math.PI * 2, duration: laps, ease: "none" }, t)
      .to(dot, { v: 1, duration: 0.5 }, t)
      .to(dot, { v: 0, duration: 0.5 }, t + laps - 0.5);

    // 3. retract the orbit, then un-draw the circles back to where they started
    t += laps;
    loop
      .to([circleLabels, orbitLabels], { opacity: 0, duration: 0.5 }, t)
      .to(rings, { attr: { "stroke-dashoffset": 1 }, duration: 1, ease: "power1.in" }, t)
      .to(band, { opacity: 0, duration: 0.7 }, t + 0.2)
      .to(fills, { opacity: 0, duration: 0.8, ease: "sine.inOut" }, t + 0.6)
      .to(outlines, { attr: { "stroke-dashoffset": from }, duration: DRAW, ease: "power1.inOut" }, t + 0.9)
      .to(glow, { opacity: 0, duration: 1.6, ease: "sine.inOut" }, t + 1.3);
    return t + 0.9 + DRAW; // the next pass starts straight away
  }

  var next = pass(0, 1); // over the top
  pass(next, -1); // down through the overlap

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
  function placeDot() {
    var x = CX + RX * Math.cos(dot.a);
    var y = CY + RY * Math.sin(dot.a);
    var front = Math.sin(dot.a) >= 0;
    var depth = 0.75 + 0.25 * Math.sin(dot.a);
    var t = "translate(" + x.toFixed(1) + " " + y.toFixed(1) + ") scale(" + depth.toFixed(3) + ")";
    dotFront.setAttribute("transform", t);
    dotBack.setAttribute("transform", t);
    dotFront.style.opacity = front ? dot.v : 0;
    dotBack.style.opacity = front ? 0 : dot.v * 0.8;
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
      gsap.ticker.add(placeDot);
    } else {
      loop.pause();
      ambient.forEach(function (t) { t.pause(); });
      gsap.ticker.remove(placeDot);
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
