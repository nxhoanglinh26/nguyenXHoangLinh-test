"use strict";

// Global Flags
window.isIE = /(MSIE|Trident\/|Edge\/)/i.test(navigator.userAgent);
window.windowHeight = window.innerHeight;
window.windowWidth = window.innerWidth;

// Utility Functions
const MathUtils = {
  map: (x, a, b, c, d) => ((x - a) * (d - c)) / (b - a) + c, // Map number x from range [a, b] to [c, d]
  lerp: (a, b, n) => (1 - n) * a + n * b, // Linear interpolation
  getRandomFloat: (min, max) => (Math.random() * (max - min) + min).toFixed(2), // Random float
};

// Scroll to top on page load
window.scrollTo(0, 0);
// Check if scrollRestoration is supported -ex: btn back + forward on mouse
if (history.scrollRestoration) {
  history.scrollRestoration = "auto";
}

// Debounce Function
function debounce(func, wait, immediate) {
  let timeout;
  return function (...args) {
    const context = this;
    const later = () => {
      timeout = null;
      if (!immediate) func.apply(context, args);
    };
    const callNow = immediate && !timeout;
    clearTimeout(timeout);
    timeout = setTimeout(later, wait);
    if (callNow) func.apply(context, args);
  };
}

// Function to number text lines in an element
function numberTextLine(selector, numberLine = 2) {
  const elements = document.querySelectorAll(selector);
  elements.forEach((el) => {
    function reInit() {
      const fontSize = parseInt(getComputedStyle(el).fontSize);
      const lineHeight = parseInt(getComputedStyle(el).lineHeight);
      const overflow = fontSize * (lineHeight / fontSize) * numberLine;

      el.style.display = "-webkit-box";
      el.style.height = `${overflow}px`;
      el.style.webkitLineClamp = numberLine;
      el.style.webkitBoxOrient = "vertical";
      el.style.overflow = "hidden";
      el.style.textOverflow = "ellipsis";
    }

    window.addEventListener("resize", reInit);
    reInit();
  });
}

// Function to count numbers with animation
function countTo(element, options = {}) {
  const defaults = {
    from: 0,
    to: 100,
    speed: 1000,
    refreshInterval: 50,
    decimals: 0,
    onUpdate: null,
    onComplete: null,
    break: undefined,
  };
  const settings = Object.assign({}, defaults, options);
  const el =
    typeof element === "string" ? document.querySelector(element) : element;
  let loops = Math.ceil(settings.speed / settings.refreshInterval);
  let increment = (settings.to - settings.from) / loops;
  let loopCount = 0;
  let value = settings.from;

  const interval = setInterval(() => {
    value += increment;
    loopCount++;

    if (settings.break === undefined) {
      el.innerHTML = value.toFixed(settings.decimals).padStart(2, "0");
    } else {
      el.innerHTML = value
        .toFixed(settings.decimals)
        .toString()
        .replace(".", settings.break);
    }

    if (typeof settings.onUpdate === "function") {
      settings.onUpdate.call(el, value);
    }

    if (loopCount >= loops) {
      clearInterval(interval);
      el.innerHTML = settings.to.toFixed(settings.decimals);
      if (typeof settings.onComplete === "function") {
        settings.onComplete.call(el, settings.to);
      }
    }
  }, settings.refreshInterval);
}

function horizontalLoop(items, config) {
  items = gsap.utils.toArray(items);
  config = config || {};
  let tl = gsap.timeline({
      repeat: config.repeat,
      paused: config.paused,
      defaults: { ease: "none" },
      onReverseComplete: () => tl.totalTime(tl.rawTime() + tl.duration() * 100),
    }),
    length = items.length,
    startX = items[0].offsetLeft,
    times = [],
    widths = [],
    xPercents = [],
    curIndex = 0,
    pixelsPerSecond = (config.speed || 1) * 100,
    snap = config.snap === false ? (v) => v : gsap.utils.snap(config.snap || 1), // some browsers shift by a pixel to accommodate flex layouts, so for example if width is 20% the first element's width might be 242px, and the next 243px, alternating back and forth. So we snap to 5 percentage points to make things look more natural
    totalWidth,
    curX,
    distanceToStart,
    distanceToLoop,
    item,
    i;
  gsap.set(items, {
    // convert "x" to "xPercent" to make things responsive, and populate the widths/xPercents Arrays to make lookups faster.
    xPercent: (i, el) => {
      let w = (widths[i] = parseFloat(gsap.getProperty(el, "width", "px")));
      xPercents[i] = snap(
        (parseFloat(gsap.getProperty(el, "x", "px")) / w) * 100 +
          gsap.getProperty(el, "xPercent"),
      );
      return xPercents[i];
    },
  });
  gsap.set(items, { x: 0 });
  totalWidth =
    items[length - 1].offsetLeft +
    (xPercents[length - 1] / 100) * widths[length - 1] -
    startX +
    items[length - 1].offsetWidth *
      gsap.getProperty(items[length - 1], "scaleX") +
    (parseFloat(config.paddingRight) || 0);
  for (i = 0; i < length; i++) {
    item = items[i];
    curX = (xPercents[i] / 100) * widths[i];
    distanceToStart = item.offsetLeft + curX - startX;
    distanceToLoop =
      distanceToStart + widths[i] * gsap.getProperty(item, "scaleX");
    tl.to(
      item,
      {
        xPercent: snap(((curX - distanceToLoop) / widths[i]) * 100),
        duration: distanceToLoop / pixelsPerSecond,
      },
      0,
    )
      .fromTo(
        item,
        {
          xPercent: snap(
            ((curX - distanceToLoop + totalWidth) / widths[i]) * 100,
          ),
        },
        {
          xPercent: xPercents[i],
          duration:
            (curX - distanceToLoop + totalWidth - curX) / pixelsPerSecond,
          immediateRender: false,
        },
        distanceToLoop / pixelsPerSecond,
      )
      .add("label" + i, distanceToStart / pixelsPerSecond);
    times[i] = distanceToStart / pixelsPerSecond;
  }
  function toIndex(index, vars) {
    vars = vars || {};
    Math.abs(index - curIndex) > length / 2 &&
      (index += index > curIndex ? -length : length); // always go in the shortest direction
    let newIndex = gsap.utils.wrap(0, length, index),
      time = times[newIndex];
    if (time > tl.time() !== index > curIndex) {
      // if we're wrapping the timeline's playhead, make the proper adjustments
      vars.modifiers = { time: gsap.utils.wrap(0, tl.duration()) };
      time += tl.duration() * (index > curIndex ? 1 : -1);
    }
    curIndex = newIndex;
    vars.overwrite = true;
    return tl.tweenTo(time, vars);
  }
  tl.next = (vars) => toIndex(curIndex + 1, vars);
  tl.previous = (vars) => toIndex(curIndex - 1, vars);
  tl.current = () => curIndex;
  tl.toIndex = (index, vars) => toIndex(index, vars);
  tl.times = times;
  tl.progress(1, true).progress(0, true); // pre-render for performance
  if (config.reversed) {
    tl.vars.onReverseComplete();
    tl.reverse();
  }
  return tl;
}

if (window.SplitText) {
  gsap.registerPlugin(SplitText);
}
if (window.ScrollTrigger) {
  gsap.registerPlugin(ScrollTrigger);
}
const lenis = new Lenis({
  duration: 1,
  easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
  infinite: false,
});

lenis.on("scroll", () => {
  //   ScrollTrigger.update();
  //   ScrollTrigger.refresh();
});

const update = (time) => {
  lenis.raf(time * 1000);
};
gsap.ticker.add(update);
gsap.ticker.lagSmoothing(0);

ScrollTrigger.config({
  ignoreMobileResize: true,
});
// window.addEventListener("resize", () => {
//   ScrollTrigger.refresh();
// });

if (window.device) {
  if (!device.ios()) {
    window.addEventListener("resize", () => {
      ScrollTrigger.refresh();
    });
  }
}

// console.log(!device.ipad()); /////////////////////check theiets bị tránh xoay ngang của ipad-pro lớn hơn 1200

// lenis.scrollTo(0);

const ww = window.innerWidth;
const wh = window.innerHeight;

// Hearder
const headerBehavior = () => {
  const header = document.querySelector(".header");

  let headeroom;
  if (header) {
    headeroom = new Headroom(document.querySelector(".header"), {
      tolerance: 4,
      offset: 100,
      classes: {
        pinned: "header--pin",
        unpinned: "header--unpin",
      },
      onPin: () => {
        console.log("Header pinned");
      },
      onUnpin: () => {
        console.log("Header unpinned");
      },
    });
    headeroom.init();
  }

  // Check nếu đang ở section đầu tiên (ví dụ #home-banner hoặc .sec-heroBanner)
  const firstSection = document.querySelector("#home-banner");

  const checkFirstSectionInView = () => {
    const rect = firstSection?.getBoundingClientRect();

    if (rect && rect.top <= 0 && rect.bottom > 0) {
      header.classList.add("header--top");
    } else {
      header.classList.remove("header--top");
    }
  };

  window.addEventListener("scroll", checkFirstSectionInView);

  checkFirstSectionInView();

  // const destroyH = () => {
  //   if (headeroom) {
  //     headeroom.destroy();
  //     console.log("Headroom destroyed");
  //   }

  //   window.removeEventListener("scroll", checkFirstSectionInView);
  // };

  // return { destroy: destroyH };
};

const marquee = () => {
  const wrap = document.querySelector(".basic-marquee");
  if (!wrap) return;

  const groups = wrap.querySelectorAll(".marquee-group");
  if (!groups) return;

  const loops = [];

  groups.forEach((group) => {
    const direction = group.dataset.direction === "right" ? -1 : 1;

    const lines = gsap.utils.toArray(group.querySelectorAll(".marquee-line"));
    console.log(lines);
    lines.forEach((item) => {
      for (let i = 0; i < 1; i++) {
        const clone = item.cloneNode(true);
        const imgs = clone.querySelectorAll("img");

        imgs.forEach((img) => {
          const lazySrc = img.getAttribute("data-lazy-img");
          if (lazySrc) {
            img.src = lazySrc;
          }
          img.parentElement.classList.add("loaded");
        });
        group.appendChild(clone);
      }
    });

    const allItems = gsap.utils.toArray(
      group.querySelectorAll(".marquee-line"),
    );

    console.log(allItems);

    const loop = horizontalLoop(allItems, {
      speed: 0.8,
      repeat: -1,
      paddingRight: 0,
    });

    loop.timeScale(direction);
    loop.progress(direction === -1 ? 0.5 : 0);
    loops.push({ loop, direction });
  });

  let lastY = window.scrollY;

  gsap.ticker.add(() => {
    const currentY = window.scrollY;
    const delta = currentY - lastY;

    if (Math.abs(delta) > 0) {
      const speed = gsap.utils.clamp(-2, 2, delta);
      const direction2 = speed > 0 ? 1 : -1;

      loops.forEach(({ loop, direction }) => {
        const capturedDirection2 = direction2;

        gsap.killTweensOf(loop);
        gsap.to(loop, {
          timeScale: speed * direction || direction * 0.8,
          duration: 0.4,
          overwrite: true,
          onComplete: () => {
            gsap.to(loop, {
              timeScale: capturedDirection2 * direction * 0.8,
              duration: 0.8,
              delay: 0.2,
            });
          },
        });
      });
    }

    lastY = currentY;
  });
};

//

const aboutJs = () => {
  const section = document.querySelector("[data-about]");
  if (!section) return;

  const paragraphs = Array.from(section.querySelectorAll("[data-about-p]"));
  const content = section.querySelector("[data-about-content]");

  // Tách text thành từng từ. Giữ class .is-dim của các đoạn <span data-dim> để khớp trạng thái trong Figma.
  const splitWords = (p) => {
    const words = [];
    const walk = (node, dim) => {
      Array.from(node.childNodes).forEach((child) => {
        if (child.nodeType === Node.TEXT_NODE) {
          const frag = document.createDocumentFragment();
          child.textContent.split(/(\s+)/).forEach((part) => {
            if (!part) return;
            if (/^\s+$/.test(part)) {
              frag.appendChild(document.createTextNode(" "));
              return;
            }
            const span = document.createElement("span");
            span.className = "about__word" + (dim ? " is-dim" : "");
            span.textContent = part;
            frag.appendChild(span);
            words.push({ el: span, dim });
          });
          child.replaceWith(frag);
        } else if (child.nodeType === Node.ELEMENT_NODE) {
          walk(child, dim || child.hasAttribute("data-dim"));
        }
      });
    };
    // đoạn "How I do": toàn bộ là dim
    walk(p, p.hasAttribute("data-dim"));
    return words;
  };

  const groups = paragraphs.map(splitWords);

  const reduceMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)",
  ).matches;
  if (reduceMotion || !window.gsap || !window.ScrollTrigger) return;

  gsap.registerPlugin(ScrollTrigger);

  // Chỉ animate các từ đang dim (đoạn sáng sẵn giữ nguyên như Figma)
  const dimWords = groups.map((g) => g.filter((w) => w.dim).map((w) => w.el));

  const mm = gsap.matchMedia();

  // ---------- Desktop ----------
  mm.add("(min-width: 1200px)", () => {
    const tl = gsap.timeline({
      defaults: { ease: "none" },
      scrollTrigger: {
        trigger: section,
        start: "top top",
        end: "+=220%",
        scrub: 0.6,
        pin: true,
        // markers:true,
        anticipatePin: 1,
      },
    });

    dimWords.forEach((words) => {
      tl.to(words, { opacity: 1, stagger: 0.08, duration: 1 });
    });

    tl.to(content.querySelector("[data-about-texts]"), {
      opacity: 0,
      yPercent: -8,
      duration: 1.2,
      delay: 0.6,
    });

    return () => tl.scrollTrigger && tl.scrollTrigger.kill();
  });

  // ---------- Mobile / tablet ----------
  mm.add("(max-width: 1199.98px)", () => {
    const tl = gsap.timeline({
      defaults: { ease: "none" },
      scrollTrigger: {
        trigger: content,
        start: "top 75%",
        end: "bottom bottom",
        // markers:true,
        scrub: 0.6,
      },
    });

    dimWords.forEach((words) => {
      tl.to(words, { opacity: 1, stagger: 0.08, duration: 1 });
    });

    return () => tl.scrollTrigger && tl.scrollTrigger.kill();
  });
};

const freatureJS = () => {
  const wrap = document.querySelector(".freatured-wrap");

  if (!wrap) return;

  gsap.registerPlugin(ScrollTrigger);
  ScrollTrigger.config({ ignoreMobileResize: true }); // tránh nhảy layout khi thanh địa chỉ mobile co giãn

  const SIDE = 14; // % lề mỗi bên lúc mới xuất hiện
  const RADIUS = 0; // px bo góc

  const items = gsap.utils.toArray(".featured-item");

  // item sau luôn nằm trên item trước
  items.forEach((item, i) => {
    item.style.zIndex = i + 1;
  });

  // 1) PIN: item i đứng yên cho đến khi item i+1 chạm đỉnh màn hình
  items.forEach((item, i) => {
    const next = items[i + 1];
    if (!next) return; // item cuối không cần pin

    ScrollTrigger.create({
      trigger: item,
      start: "top top",
      endTrigger: next,
      end: "top top",
      pin: true,
      pinSpacing: false, // quan trọng: giữ nguyên flow để item sau trồi lên đè
      anticipatePin: 1, // giảm giật lúc bắt đầu pin
    });
  });

  // 2) CLIP-PATH: item mới mở rộng dần từ lề SIDE% ra 100%
  items.forEach((item) => {
    if (item.classList.contains("top")) return; // item "Featured Work" không cần

    gsap.fromTo(
      item,
      { clipPath: `inset(0% ${SIDE}% 0% ${SIDE}% round ${RADIUS}px)` },
      {
        clipPath: "inset(0% 0% 0% 0% round 0px)",
        ease: "power3.out",
        scrollTrigger: {
          trigger: item,
          start: "top bottom",
          end: "top top",
          scrub: 0.6,
          invalidateOnRefresh: true,
        },
      },
    );
  });

  window.addEventListener("load", () => ScrollTrigger.refresh());
};

// DOM Ready

document.addEventListener("DOMContentLoaded", () => {
  document.body.classList.add("body-load-done");

  console.log(document.body);
  const loading = document.querySelector(".loading");

  if (loading) {
    // pre_load();
    // Run your component initializers here
  } else {
    // Run your component initializers here
  }
  marquee();
  aboutJs();
  freatureJS();

  // Use FontFaceObserver for better font ready detection (optional improvement)
  // const font = new FontFaceObserver("YourFontName");
  // font.load().then(() => {
  //   document.documentElement.classList.add("fonts-loaded");
  // });
});
