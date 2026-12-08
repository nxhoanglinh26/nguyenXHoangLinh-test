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
  duration: 1.5,
  easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
  infinite: false,
  // smoothWeel:true,
});

const mobileMenuButton = document.querySelector(".header__menu-btn");
const mobileMenu = document.querySelector("#mobile-navigation");

if (mobileMenuButton instanceof HTMLButtonElement && mobileMenu) {
  let previousBodyOverflow = "";
  let wasLenisStopped = false;

  const closeMobileMenu = (restoreFocus = true) => {
    if (mobileMenu.hidden) return;

    mobileMenu.hidden = true;
    mobileMenu.setAttribute("aria-hidden", "true");
    mobileMenuButton.setAttribute("aria-expanded", "false");
    mobileMenuButton.setAttribute("aria-label", "Open navigation menu");
    document.body.style.overflow = previousBodyOverflow;
    document.documentElement.classList.remove("mobile-menu-open");
    if (!wasLenisStopped) lenis.start();

    if (restoreFocus) mobileMenuButton.focus();
  };

  mobileMenuButton.addEventListener("click", () => {
    if (!mobileMenu.hidden) {
      closeMobileMenu();
      return;
    }

    previousBodyOverflow = document.body.style.overflow;
    wasLenisStopped = lenis.isStopped;
    lenis.stop();
    document.body.style.overflow = "hidden";
    document.documentElement.classList.add("mobile-menu-open");
    mobileMenu.hidden = false;
    mobileMenu.setAttribute("aria-hidden", "false");
    mobileMenuButton.setAttribute("aria-expanded", "true");
    mobileMenuButton.setAttribute("aria-label", "Close navigation menu");
    mobileMenu.querySelector("a")?.focus();
  });

  mobileMenu.addEventListener("click", (event) => {
    if (event.target === mobileMenu) {
      closeMobileMenu();
      return;
    }

    if (event.target instanceof Element && event.target.closest("a")) {
      closeMobileMenu(false);
    }
  });

  document.addEventListener("keydown", (event) => {
    if (mobileMenu.hidden) return;

    if (event.key === "Escape") {
      event.preventDefault();
      closeMobileMenu();
      return;
    }

    if (event.key !== "Tab") return;

    const links = [...mobileMenu.querySelectorAll("a")];
    const firstLink = links[0];
    const lastLink = links[links.length - 1];

    if (event.shiftKey && document.activeElement === mobileMenuButton) {
      event.preventDefault();
      lastLink?.focus();
    } else if (event.shiftKey && document.activeElement === firstLink) {
      event.preventDefault();
      mobileMenuButton.focus();
    } else if (!event.shiftKey && document.activeElement === mobileMenuButton) {
      event.preventDefault();
      firstLink?.focus();
    } else if (!event.shiftKey && document.activeElement === lastLink) {
      event.preventDefault();
      mobileMenuButton.focus();
    }
  });

  window.matchMedia("(min-width: 768px)").addEventListener("change", (event) => {
    if (event.matches) closeMobileMenu(false);
  });
}

// lenis.on("scroll", () => {
//     ScrollTrigger.update();
//     ScrollTrigger.refresh();
// });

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
  if (!header) return;

  let headeroom;
  headeroom = new Headroom(header, {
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

  const firstSection = document.querySelector("#home-banner");
  const darkSections = document.querySelectorAll("[data-dark]");

  const syncHeaderState = () => {
    const rect = firstSection?.getBoundingClientRect();

    if (rect && rect.top <= 0 && rect.bottom > 0) {
      header.classList.add("header--top");
    } else {
      header.classList.remove("header--top");
    }

    const headerBottom = header.getBoundingClientRect().bottom;
    const isDarkSection = Array.from(darkSections).some((section) => {
      const bounds = section.getBoundingClientRect();
      return bounds.top <= headerBottom && bounds.bottom > headerBottom;
    });

    header.toggleAttribute("data-dark", isDarkSection);
  };

  window.addEventListener("scroll", syncHeaderState, { passive: true });
  window.addEventListener("resize", syncHeaderState);

  syncHeaderState();

  // const destroyH = () => {
  //   if (headeroom) {
  //     headeroom.destroy();
  //     console.log("Headroom destroyed");
  //   }

  //   window.removeEventListener("scroll", syncHeaderState);
  // };

  // return { destroy: destroyH };
};

const marquee = () => {
  const wrap = document.querySelector(".basic-marquee");
  if (!wrap) return;

  const groups = wrap.querySelectorAll(".marquee-group");
  if (!groups.length) return;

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
      speed: 1.5,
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
  const bgImg = section.querySelector(".about__bg-img");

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
    const title = section.querySelector(".about__title");
    const p1 = section.querySelector(".about__text--who");
    const p2 = section.querySelector(".about__text--how");
    const btn = section.querySelector(".about__btn");

    // Parallax background image chạy mượt mà theo đúng tiến trình pin của section
    let bgTween;
    if (bgImg) {
      bgTween = gsap.to(bgImg, {
        yPercent: -35,
        ease: "none",
        scrollTrigger: {
          trigger: section,
          start: "top top",
          end: "+=260%",
          scrub: 1,
        },
      });
    }

    const tl = gsap.timeline({
      defaults: { ease: "none" },
      scrollTrigger: {
        trigger: section,
        start: "top top",
        end: "+=260%",
        scrub: 0.6,
        pin: true,
        // markers:true,
        anticipatePin: 1,
      },
    });

    // 1. FADE IN: Title và Paragraph 1 xuất hiện khi bắt đầu vào section
    if (title) {
      tl.fromTo(
        title,
        { opacity: 0, y: 30 },
        { opacity: 1, y: 0, duration: 0.8, ease: "power2.out" },
      );
    }

    if (p1) {
      tl.fromTo(
        p1,
        { opacity: 0, y: 25 },
        { opacity: 1, y: 0, duration: 0.8, ease: "power2.out" },
        "<+=0.2",
      );
    }

    // 2. READING: Paragraph 1 sáng dần từng từ
    if (dimWords[0] && dimWords[0].length) {
      tl.to(dimWords[0], {
        opacity: 1,
        stagger: 0.08,
        duration: 1,
      });
    }

    // 3. FADE IN & READING: Khi Paragraph 1 đọc được tầm một nửa, Paragraph 2 bắt đầu hiện lên và sáng dần
    if (p2) {
      tl.fromTo(
        p2,
        { opacity: 0, y: 25 },
        { opacity: 1, y: 0, duration: 0.8, ease: "power2.out" },
        "-=50%",
      );
    }

    if (dimWords[1] && dimWords[1].length) {
      tl.to(
        dimWords[1],
        {
          opacity: 1,
          stagger: 0.08,
          duration: 1,
        },
        "<+=0.2",
      );
    }

    // 4. FADE IN NÚT: Nút xuất hiện SAU Paragraph 2
    if (btn) {
      tl.fromTo(
        btn,
        { opacity: 0, y: 20 },
        { opacity: 1, y: 0, duration: 0.8, ease: "power2.out" },
        "-=30%",
      );
    }

    // 4. FADE OUT TUẦN TỰ:
    // Paragraph 1 ẩn trước
    if (p1) {
      tl.to(p1, {
        opacity: 0,
        yPercent: -8,
        duration: 0.8,
        delay: 0.5,
      });
    }

    // Lần lượt đến Paragraph 2
    if (p2) {
      tl.to(
        p2,
        {
          opacity: 0,
          yPercent: -8,
          duration: 0.8,
        },
        "+=0.2",
      );
    }

    // Cuối cùng là nút (và title cùng mờ dần để hoàn thành section)
    if (btn) {
      tl.to(
        btn,
        {
          opacity: 0,
          yPercent: -8,
          duration: 0.8,
        },
        "+=0.2",
      );
    }

    if (title) {
      tl.to(
        title,
        {
          opacity: 0,
          yPercent: -8,
          duration: 0.8,
        },
        "<",
      );
    }

    return () => {
      if (bgTween && bgTween.scrollTrigger) bgTween.scrollTrigger.kill();
      tl.scrollTrigger && tl.scrollTrigger.kill();
    };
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

const achiveJS = () => {
  const section = document.querySelector(".achive");
  const canvas = section?.querySelector(".achive-canvas");
  if (!section || !canvas || !window.THREE || !window.gsap) return;

  // Kích thước cơ bản của từng card trong không gian 3D.
  const CW = 4.2;
  const CH = 2.36;
  const RIBBON_CARD_SCALE = 1.1;

  const HOLD = 0.6;

  // Spiral motion: R tạo quỹ đạo xoắn, PITCH/STEP xác định khoảng cách và độ dày của đường xoắn.
  const R = 8;
  const PITCH = 1.5;
  const STEP = 0.58;

  // Số lượng card và số lượng item hiển thị ở grid mode.
  const COUNT = 9;
  const NG = 9;

  // Độ mịn geometry của mesh: ảnh card sẽ trơn hơn khi SEG và SEG_Y cao.
  const SEG = 64;
  const SEG_Y = 32;

  // PG: khi nào bắt đầu chuyển từ spiral sang grid; PR: điểm tiến độ spiral gần đạt trạng thái cuối.
  const T0 = 8.2;
  const T = 19.5;
  const PG = 0.55;
  const PR = 0.74;

  // Grid layout: GX/GY là khoảng cách giữa các cột/hàng, GS là scale tổng của grid.
  const GX = 3.9;
  const GY = 2.28;
  const GS = 0.9;

  // Camera: điều khiển mức zoom và khoảng cách từ thẻ đến góc nhìn.
  const CAM_FAR = 27;
  const CAM_NEAR = 9.5;
  const CAM_END = 18;

  // Lift: nâng card lên trong quá trình hoán chuyển.
  const Y_LIFT = 2.8;
  const TRANSITION_LIFT = 1.25;

  // Slot mapping: gán index card vào vị trí cụ thể trong grid 3x3.
  const SLOT = { 0: 0, 1: 1, 2: 2, 3: 3, 4: 4, 5: 5, 6: 6, 7: 7, 8: 8 };

  // Delay / duration: mỗi card xuất hiện theo nhịp, tạo hiệu ứng stagger.
  const DELAY = [0.05, 0.07, 0.09, 0.12, 0.15, 0.18, 0.21, 0.23, 0.25];
  const DUR = 0.5;

  // Link cho từng thẻ theo thứ tự index 0 → 8
  // Thay các URL bên dưới bằng đường dẫn thực tế
  const CARD_LINKS = [
    "project-1.html",
    "project-2.html",
    "project-3.html",
    "project-4.html",
    "project-5.html",
    "project-6.html",
    "project-7.html",
    "project-8.html",
    "project-9.html",
  ];
  const clampValue = (value) => Math.min(1, Math.max(0, value));
  const easeValue = (value) =>
    value < 0.5
      ? 4 * value * value * value
      : 1 - Math.pow(-2 * value + 2, 3) / 2;

  const renderer = new THREE.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 100);
  camera.position.z = CAM_FAR;
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2(9, 9);
  const cards = [];
  const meshes = [];
  const headingOne = section.querySelector(".achive-heading h2:first-of-type");
  const headingTwo = section.querySelector(".achive-heading h2:last-of-type");
  const archiveCaption = section.querySelector(".achive-caption");
  const imagePaths = [1, 2, 3, 4, 5, 6, 7, 8, 9].map(
    (index) => `assets/img/rotate/achive-${index}.png`,
  );
  let target = 0;
  let current = 0;
  let hovered = -1;
  let mouseX = -100;
  let mouseY = -100;
  let cursorX = -100;
  let cursorY = -100;
  let columns = 3;
  let rows = 2;
  let fit = 1;

  const vertexShader = `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `;
  const fragmentShader = `
    uniform sampler2D map;
    uniform vec2 uSize;
    uniform float uRadius, uAlpha;
    uniform float uHover;
    varying vec2 vUv;
    void main() {
      vec2 p = (vUv - 0.5) * uSize;
      vec2 q = abs(p) - uSize * 0.5 + uRadius;
      float distanceToCorner = min(max(q.x, q.y), 0.0) + length(max(q, 0.0)) - uRadius;
      float alpha = 1.0 - smoothstep(-0.02, 0.02, distanceToCorner);
      if (alpha <= 0.0) discard;
      vec2 uv = (vUv - 0.5) * (1.0 - 0.08 * uHover) + 0.5;
      vec4 color = texture2D(map, uv);
      color.rgb *= 1.0 + 0.05 * uHover;
      gl_FragColor = vec4(color.rgb, color.a * alpha * uAlpha);
    }
  `;

  const makeMaterial = (texture) =>
    new THREE.ShaderMaterial({
      vertexShader,
      fragmentShader,
      transparent: true,
      side: THREE.DoubleSide,
      uniforms: {
        map: { value: texture },
        uSize: { value: new THREE.Vector2(CW, CH) },
        uRadius: { value: 0 },
        uHover: { value: 0 },
        uAlpha: { value: 1 },
      },
    });

  const textureLoader = new THREE.TextureLoader();
  for (let index = 0; index < COUNT; index += 1) {
    const geometry = new THREE.PlaneGeometry(CW, CH, SEG, SEG_Y);
    const texture = textureLoader.load(imagePaths[index % imagePaths.length]);
    texture.encoding = THREE.sRGBEncoding;
    const mesh = new THREE.Mesh(geometry, makeMaterial(texture));
    mesh.frustumCulled = false;
    mesh.userData.index = index;
    scene.add(mesh);
    meshes.push(mesh);
    cards.push({
      mesh,
      base: Float32Array.from(geometry.attributes.position.array),
      height: 0,
    });
  }

  const resize = () => {
    renderer.setSize(window.innerWidth, window.innerHeight, false);
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    columns = camera.aspect < 0.9 ? 2 : 3;
    rows = Math.ceil(NG / columns);
    fit = Math.min(
      1.55,
      (camera.aspect * 14.9 * 0.9) / (GX * columns),
      (14.9 * 0.76) / (GY * rows),
    );
  };

  const readProgress = () => {
    const rect = section.getBoundingClientRect();
    const vh = window.innerHeight;
    const triggerOffset = vh * 0.85;

    // Footer đè lên 100vh cuối của section (margin-top: -100svh)
    // => hiệu ứng phải xong tại rect.bottom = (1 + 1 + HOLD) * vh
    const endBottom = vh * (2 + HOLD);
    const travelDistance = section.offsetHeight - endBottom + triggerOffset;

    target = clampValue(
      (triggerOffset - rect.top) / Math.max(1, travelDistance),
    );
    return rect;
  };
  const update = (delta) => {
    const sectionRect = readProgress();
    const motionTime = performance.now() * 0.001;
    current += (target - current) * (1 - Math.exp(-4.5 * delta));
    const horizontalProgress = current;
    const gridProgress = clampValue((horizontalProgress - PG) / (1 - PG));
    const spiralProgress = clampValue(horizontalProgress / PR);
    const zoomIn = easeValue(clampValue(spiralProgress / 0.22));
    const zoomOut = easeValue(clampValue((spiralProgress - 0.6) / 0.35));
    const cameraDistance =
      CAM_NEAR +
      (CAM_FAR - CAM_NEAR) * (1 - zoomIn) +
      (CAM_END - CAM_NEAR) * zoomOut;
    const mobileZoomProgress = clampValue((spiralProgress - 0.28) / 0.44);
    const mobileZoomEnvelope = Math.sin(Math.PI * mobileZoomProgress);
    camera.position.z =
      cameraDistance *
      (window.innerWidth <= 767 ? 1 + 0.59 * mobileZoomEnvelope : 1);

    if (headingOne && headingTwo) {
      const revealProgress = clampValue(
        (window.innerHeight * 0.7 - sectionRect.top) /
          (window.innerHeight * 0.7),
      );
      const ribbonLead = clampValue((horizontalProgress - 0.01) / 0.08);
      const exitProgress = clampValue((horizontalProgress - 0.04) / 0.38);
      const headingSettle = 1 - gridProgress;
      const headingOpacity = revealProgress * ribbonLead;
      headingOne.style.opacity = headingOpacity;
      headingTwo.style.opacity = headingOpacity;
      headingOne.style.transform = `translateX(calc(-50% + ${-50 * (1 - exitProgress) * headingSettle}vw))`;
      headingTwo.style.transform = `translateX(calc(-50% + ${50 * (1 - exitProgress) * headingSettle}vw))`;
      if (archiveCaption) {
        archiveCaption.style.opacity =
          0.5 * revealProgress * clampValue((exitProgress - 0.5) / 0.25);
      }
    }
    const lift = Y_LIFT * (1 - easeValue(clampValue(spiralProgress / 0.3)));

    for (let index = 0; index < COUNT; index += 1) {
      const card = cards[index];
      const geometry = card.mesh.geometry;
      const positions = geometry.attributes.position.array;
      const slot = SLOT[index];
      const isGridCard = slot !== undefined;
      let gridX = 0;
      let gridY = 0;
      let verticalDirection = 1;
      let startX = 0;
      let startY = 0;
      let delay = 9;
      let cardDuration = DUR;
      const gridScale = GS * fit;

      if (isGridCard) {
        const column = slot % columns;
        const row = Math.floor(slot / columns);
        const centeredColumn = column - (columns - 1) / 2;
        gridX = centeredColumn * GX * fit;
        gridY = ((rows - 1) / 2 - row) * GY * fit;
        verticalDirection = row < rows / 2 ? 1 : -1;
        startX =
          centeredColumn === 0
            ? slot % 2 === 0
              ? -6
              : 6
            : Math.sign(centeredColumn) * 9;
        startY = verticalDirection * (centeredColumn === 0 ? 9 : 6);
        delay = DELAY[slot];
        cardDuration = DUR - (COUNT - 1 - slot) * 0.02;
      }
      const mobileGridOffset =
        window.innerWidth <= 767
          ? 1.8 - camera.position.z * 2 * Math.tan(Math.PI / 8) * 0.08
          : 0;
      gridY += mobileGridOffset;

      const isInGrid = isGridCard && gridProgress > delay;
      const cardProgress = easeValue(
        clampValue((gridProgress - delay) / cardDuration),
      );
      const transitionLift = TRANSITION_LIFT * Math.sin(Math.PI * cardProgress);
      card.mesh.visible = isGridCard || gridProgress <= 0;
      if (!card.mesh.visible) continue;

      for (let vertex = 0; vertex < card.base.length; vertex += 3) {
        const localX = card.base[vertex];
        const localY = card.base[vertex + 1];
        const normalizedX = localX / CW + 0.5;
        const normalizedY = localY / CH + 0.5;
        let x;
        let y;
        let z;

        if (!isInGrid) {
          const ribbonX = localX * RIBBON_CARD_SCALE;
          const ribbonY = localY * RIBBON_CARD_SCALE;
          const angle = T0 - spiralProgress * T + index * STEP + ribbonX / R;
          x = R * Math.sin(angle);
          y = ribbonY - angle * PITCH + lift;
          z = R * Math.cos(angle) - R;
        } else {
          const remaining = 1 - cardProgress;
          const waveEnvelope =
            Math.pow(remaining, 0.85) * (0.135 + 0.225 * cardProgress);
          const localGridX = localX * gridScale;
          const localGridY = localY * gridScale;
          const waveTime = motionTime * 2.2 + gridProgress * 18 + index * 2.1;
          const waveX =
            waveEnvelope *
            (Math.sin(waveTime + normalizedX * 6 + normalizedY * 4) * 0.24 +
              Math.cos(waveTime * 0.73 + normalizedX * 12 - normalizedY * 8) *
                0.1);
          const waveY =
            waveEnvelope *
            (Math.cos(waveTime * 0.91 + normalizedX * 7 + normalizedY * 6) *
              0.55 +
              Math.sin(waveTime * 0.61 + normalizedX * 10 - normalizedY * 9) *
                0.22);
          const waveZ =
            waveEnvelope *
            (Math.sin(waveTime * 0.82 + normalizedX * 8 + normalizedY * 5) *
              0.4 +
              Math.cos(waveTime * 0.57 + normalizedX * 13 - normalizedY * 7) *
                0.14);
          x = gridX + localGridX + startX * remaining + waveX;
          y = gridY + localGridY + startY * remaining + waveY + transitionLift;
          z = -remaining * 1.5 + waveZ;
        }

        positions[vertex] = x;
        positions[vertex + 1] = y;
        positions[vertex + 2] = z + card.height * 0.9;
      }
      card.mesh.material.uniforms.uAlpha.value = 1;
      geometry.attributes.position.needsUpdate = true;
      geometry.computeBoundingSphere();
    }

    raycaster.setFromCamera(pointer, camera);
    const hits = raycaster
      .intersectObjects(meshes)
      .filter((hit) => hit.object.visible && hit.point.z > -R);
    hovered = hits.length ? hits[0].object.userData.index : -1;
    for (const card of cards) {
      card.height +=
        ((card.mesh.userData.index === hovered ? 1 : 0) - card.height) *
        (1 - Math.exp(-9 * delta));
      card.mesh.material.uniforms.uHover.value = card.height;
    }
    renderer.render(scene, camera);
  };

  window.addEventListener("pointermove", (event) => {
    mouseX = event.clientX;
    mouseY = event.clientY;
    pointer.set(
      (mouseX / window.innerWidth) * 2 - 1,
      -(mouseY / window.innerHeight) * 2 + 1,
    );
    // Đổi cursor thành pointer khi hover bất kỳ thẻ nào (cả dải lụa lẫn lưới)
    canvas.style.cursor = hovered !== -1 ? "pointer" : "default";
  });

  // Click: mở link tab mới khi hover thẻ — hoạt động ở cả dải lụa lẫn Grid Mode
  canvas.addEventListener("pointerup", (event) => {
    if (event.button !== 0) return; // chỉ chuột trái
    if (hovered === -1) return; // không hover thẻ nào
    const url = CARD_LINKS[hovered];
    if (url) window.open(url, "_blank", "noopener,noreferrer");
  });
  window.addEventListener("resize", resize);
  resize();
  gsap.ticker.add((time, deltaTime) => {
    update(Math.min(deltaTime / 1000, 0.05));
  });
};

const projectsFooterCover = () => {
  const listing = document.querySelector(".project-listing");
  const footer = document.querySelector(".footer");

  if (!listing || !footer) return;

  ScrollTrigger.create({
    trigger: listing,
    start: "bottom bottom",
    endTrigger: footer,
    end: "top top",
    pin: true,
    pinSpacing: false,
    anticipatePin: 1,
    invalidateOnRefresh: true,
  });

  window.addEventListener("load", () => ScrollTrigger.refresh());
};

// Smooth scroll cho các link anchor bằng Lenis, mỗi đích có vị trí tùy chỉnh
const anchorScroll = () => {
  // ====== CẤU HÌNH VỊ TRÍ ĐẾN CHO TỪNG ANCHOR ======
  // Mỗi hàm trả về vị trí scroll (px). Hàm chạy lúc bấm nên luôn lấy số liệu mới nhất.
  const ANCHOR_TARGETS = {
    // About: section được pin bởi ScrollTrigger
    "#about": (target) => {
      // progress: 0 = đầu pin (title vừa hiện), 0.5 = giữa, 1 = cuối pin
      const progress = 0.15;
      // offset: cộng thêm px (âm = lên trên, dương = xuống dưới)
      const offset = 1800;

      const st = ScrollTrigger.getAll().find(
        (t) => t.trigger === target && t.pin,
      );

      if (st) {
        return st.start + (st.end - st.start) * progress + offset;
      }
      // fallback nếu không tìm thấy pin (vd. mobile không pin)
      return target.getBoundingClientRect().top + window.scrollY + offset;
    },

    // Footer: bị đè lên 100svh cuối trang (margin-top: -100svh)
    "#contact-ft": () => {
      // Tính từ cuối trang: 0 = cuối cùng, 0.3 = lùi lại 30% chiều cao màn hình
      const fromEndVh = 0;
      return lenis.limit - window.innerHeight * fromEndVh;
    },
  };

  // Vị trí mặc định cho các anchor không khai báo ở trên
  const defaultY = (target) =>
    target.getBoundingClientRect().top + window.scrollY;

  // ====== BẮT CLICK ======
  const links = document.querySelectorAll('a[href^="#"]:not([href="#"])');

  links.forEach((link) => {
    link.addEventListener("click", (e) => {
      const hash = link.getAttribute("href");
      const target = document.querySelector(hash);
      if (!target) return;

      e.preventDefault(); // chặn nhảy native

      const getY = ANCHOR_TARGETS[hash] || defaultY;
      const y = Math.max(0, Math.min(getY(target), lenis.limit));

      lenis.scrollTo(y, {
        duration: 2,
        easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      });

      history.pushState(null, "", hash);
    });
  });
};

// const initPagePreloader = () => {
//   const preloader = document.querySelector("[data-site-preloader]");
//   if (!preloader) return;

//   const percentLabel = preloader.querySelector("[data-preloader-percent]");
//   const brand = preloader.querySelector("[data-preloader-brand]");
//   const imageReveal = preloader.querySelector("[data-preloader-image]");
//   const startedAt = performance.now();

//   // Luôn dùng 4 giá trị để GSAP nội suy đúng
//   const isDesktop = window.matchMedia("(min-width: 768px)").matches;
//   const CLIP_FROM = isDesktop
//     ? "inset(22% 39.2% 22% 39.2%)"
//     : "inset(30% 28.4% 30% 28.4%)";
//   const CLIP_TO = "inset(0% 0% 0% 0%)";

//   if (window.gsap) {
//     gsap.set(imageReveal, { clipPath: CLIP_FROM });
//     gsap.set(brand, { xPercent: -50, yPercent: -50 });
//   }

//   const pageImages = Array.from(document.images);
//   pageImages.forEach((image) => {
//     image.loading = "eager";
//   });
//   const archiveImageUrls = new Set();

//   if (document.querySelector(".achive")) {
//     for (let index = 1; index <= 9; index += 1) {
//       archiveImageUrls.add(
//         new URL(`assets/img/rotate/achive-${index}.png`, document.baseURI).href,
//       );
//     }
//   }

//   const waitForImageElement = (image) =>
//     new Promise((resolve) => {
//       let settled = false;
//       let timeoutId;
//       const finish = () => {
//         if (settled) return;
//         settled = true;
//         window.clearTimeout(timeoutId);
//         resolve();
//       };
//       const decode = () => {
//         if (image.naturalWidth === 0 || typeof image.decode !== "function") {
//           finish();
//           return;
//         }
//         image
//           .decode()
//           .catch(() => {})
//           .finally(finish);
//       };
//       image.addEventListener("load", decode, { once: true });
//       image.addEventListener("error", finish, { once: true });
//       timeoutId = window.setTimeout(finish, 15000);
//       if (image.complete) {
//         if (image.naturalWidth > 0) decode();
//         else finish();
//       }
//     });

//   const loadImage = (src) =>
//     new Promise((resolve) => {
//       const image = new Image();
//       let settled = false;
//       let timeoutId;
//       const finish = () => {
//         if (settled) return;
//         settled = true;
//         window.clearTimeout(timeoutId);
//         resolve();
//       };
//       const decode = () => {
//         if (typeof image.decode !== "function") {
//           finish();
//           return;
//         }
//         image
//           .decode()
//           .catch(() => {})
//           .finally(finish);
//       };
//       image.onload = decode;
//       image.onerror = finish;
//       timeoutId = window.setTimeout(finish, 15000);
//       image.src = src;
//       if (image.complete) {
//         if (image.naturalWidth > 0) decode();
//         else finish();
//       }
//     });

//   const waitForWindowLoad = new Promise((resolve) => {
//     if (document.readyState === "complete") {
//       resolve();
//       return;
//     }
//     window.addEventListener("load", resolve, { once: true });
//   });

//   const videoMetadata = Array.from(document.querySelectorAll("video")).map(
//     (video) =>
//       new Promise((resolve) => {
//         if (video.readyState >= 1) {
//           resolve();
//           return;
//         }
//         let settled = false;
//         const finish = () => {
//           if (settled) return;
//           settled = true;
//           window.clearTimeout(timeoutId);
//           resolve();
//         };
//         const timeoutId = window.setTimeout(finish, 4000);
//         video.addEventListener("loadedmetadata", finish, { once: true });
//         video.addEventListener("error", finish, { once: true });
//       }),
//   );

//   const tasks = [
//     ...pageImages.map(waitForImageElement),
//     ...Array.from(archiveImageUrls, loadImage),
//     Promise.resolve(document.fonts?.ready),
//     waitForWindowLoad,
//     ...videoMetadata,
//   ];
//   let completedTasks = 0;
//   const progressState = { value: 0 };
//   let progressTween;

//   const renderProgress = () => {
//     const percentage = Math.min(99, Math.floor(progressState.value));
//     percentLabel.textContent = `${percentage}%`;
//     percentLabel.setAttribute("aria-valuenow", String(percentage));
//   };

//   // Giữ tween vào để còn kill khi bắt đầu exit
//   let brandIn;
//   if (window.gsap && brand) {
//     brandIn = gsap.fromTo(
//       brand,
//       { autoAlpha: 0, y: 50 },
//       { autoAlpha: 1, y: -10, duration: 0.65, delay: 0.22, ease: "power2.out" },
//     );
//   }

//   const updateProgress = () => {
//     const percentage = Math.min(
//       99,
//       Math.round((completedTasks / tasks.length) * 100),
//     );
//     if (window.gsap && !document.hidden) {
//       gsap.ticker.wake();
//       progressTween?.kill();
//       progressTween = gsap.to(progressState, {
//         value: percentage,
//         duration: 0.22,
//         ease: "power1.out",
//         onUpdate: renderProgress,
//       });
//     } else {
//       progressTween?.kill();
//       progressState.value = percentage;
//       renderProgress();
//     }
//   };

//   const trackedTasks = tasks.map((task) =>
//     Promise.resolve(task)
//       .catch(() => {})
//       .finally(() => {
//         completedTasks += 1;
//         updateProgress();
//       }),
//   );

//   Promise.all(trackedTasks).then(() => {
//     // return
//     const minimumDuration = 500;
//     const remainingDuration = Math.max(
//       0,
//       minimumDuration - (performance.now() - startedAt),
//     );

//     window.setTimeout(() => {
//       percentLabel.textContent = "100%";
//       percentLabel.setAttribute("aria-valuenow", "100");

//       const revealTargets = [
//         ...document.querySelectorAll(
//           document.body.dataset.page === "home"
//             ? ".header, .sec-hero .hero-top, .sec-hero .hero-mid, .sec-hero .hero-bottom"
//             : ".header, .project-hero h1",
//         ),
//       ];
//       const headerLogo = document.querySelector(".header__logo");
//       let animationFallbackId;
//       let hasFinished = false;

//       const finishLoading = () => {
//         if (hasFinished) return;
//         hasFinished = true;
//         window.clearTimeout(animationFallbackId);
//         preloader.dataset.complete = "true";
//         document.body.classList.add("page-ready");
//         window.clearTimeout(window.__pagePreloaderFallback);
//         window.setTimeout(() => preloader.remove(), 500);
//       };

//       if (!window.gsap || !imageReveal) {
//         finishLoading();
//         return;
//       }

//       if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
//         gsap.set(imageReveal, { clipPath: CLIP_TO });
//         gsap.set(brand, { autoAlpha: 0 });
//         gsap.set(revealTargets, { clearProps: "opacity,visibility,transform" });
//         finishLoading();
//         return;
//       }

//       // Chốt logo ở trạng thái cuối của intro rồi mới đo
//       brandIn?.kill();
//       gsap.set(brand, { autoAlpha: 1, x: 0, y: -80, scale: 1 });

//       const brandBounds = brand.getBoundingClientRect();
//       const logoBounds = headerLogo?.getBoundingClientRect();
//       const logoScale = logoBounds ? logoBounds.width / brandBounds.width : 0.2;
//       const logoX = logoBounds
//         ? logoBounds.left +
//           logoBounds.width / 2 -
//           (brandBounds.left + brandBounds.width / 2)
//         : 0;
//       const logoY = logoBounds
//         ? logoBounds.top +
//           logoBounds.height / 2 -
//           (brandBounds.top + brandBounds.height / 2)
//         : 0;

//       gsap.ticker.wake();
//       gsap.set(revealTargets, { autoAlpha: 0, y: 14 });

//       const revealTimeline = gsap
//         .timeline({ onComplete: finishLoading })
//         // fromTo + 4 giá trị: mở rộng đối xứng từ tâm
//         .fromTo(
//           imageReveal,
//           { clipPath: CLIP_FROM },
//           { clipPath: CLIP_TO, duration: 1.05, ease: "power3.inOut" },
//           0,
//         )
//         // delta nên dùng "+=" (cộng thêm vào vị trí hiện tại)
//         .to(
//           brand,
//           {
//             x: `+=${logoX}`,
//             y: `+=${logoY}`,
//             scale: logoScale,
//             autoAlpha: 0,
//             duration: 0.85,
//             ease: "power3.inOut",
//           },
//           0,
//         )
//         .to(
//           percentLabel,
//           { autoAlpha: 0, y: 8, duration: 0.28, ease: "power2.in" },
//           0.12,
//         )
//         .to(
//           revealTargets,
//           {
//             autoAlpha: 1,
//             y: 0,
//             duration: 0.55,
//             stagger: 0.08,
//             ease: "power2.out",
//           },
//           0.65,
//         )
//         .to(
//           preloader,
//           { autoAlpha: 0, duration: 0.35, ease: "power1.out" },
//           0.95,
//         );

//       animationFallbackId = window.setTimeout(() => {
//         if (hasFinished) return;
//         revealTimeline.kill();
//         gsap.set(imageReveal, { clipPath: CLIP_TO });
//         gsap.set(brand, { autoAlpha: 0 });
//         gsap.set(revealTargets, { clearProps: "opacity,visibility,transform" });
//         gsap.set(preloader, { autoAlpha: 0 });
//         finishLoading();
//       }, 2500);
//     }, remainingDuration);
//   });
// };

const initPagePreloader = () => {
  const preloader = document.querySelector("[data-site-preloader]");
  if (!preloader) return;

  const percentLabel = preloader.querySelector("[data-preloader-percent]");
  const brand = preloader.querySelector("[data-preloader-brand]");
  const imageReveal = preloader.querySelector("[data-preloader-image]");
  const startedAt = performance.now();

  // Chỉ trang chủ có video; các trang khác heroVideo = null
  const heroVideo = document.querySelector("[data-hero-video]");
  const desktopMQ = window.matchMedia("(min-width: 768px)");

  // Chọn video + poster theo breakpoint (phải chạy TRƯỚC khi chờ tải)
  const setHeroVideoSource = () => {
    if (!heroVideo) return;
    const d = heroVideo.dataset;
    const isDesk = desktopMQ.matches;
    const src = isDesk ? d.srcDesktop : d.srcMobile;
    const poster = isDesk ? d.posterDesktop : d.posterMobile;

    if (!src || heroVideo.getAttribute("src") === src) return;

    const wasPlaying = !heroVideo.paused;
    if (poster) heroVideo.poster = poster;
    heroVideo.src = src; // gán src sẽ tự kích hoạt tải
    if (wasPlaying) heroVideo.play().catch(() => {});
  };
  setHeroVideoSource();

  // Luôn dùng 4 giá trị để GSAP nội suy đúng
  const CLIP_FROM = desktopMQ.matches
    ? "inset(22% 39.2% 22% 39.2%)"
    : "inset(30% 28.4% 30% 28.4%)";
  const CLIP_TO = "inset(0% 0% 0% 0%)";

  // Một nguồn duy nhất cho vị trí Y của logo ở intro,
  // dùng cho cả brandIn và bước chốt trước khi exit (tránh nhảy)
  const BRAND_Y = -10;

  if (window.gsap) {
    gsap.set(imageReveal, { clipPath: CLIP_FROM });
    gsap.set(brand, { xPercent: -50, yPercent: -50 });
  }

  const pageImages = Array.from(document.images);
  pageImages.forEach((image) => {
    image.loading = "eager";
  });
  const archiveImageUrls = new Set();

  if (document.querySelector(".achive")) {
    for (let index = 1; index <= 9; index += 1) {
      archiveImageUrls.add(
        new URL(`assets/img/rotate/achive-${index}.png`, document.baseURI).href,
      );
    }
  }

  const waitForImageElement = (image) =>
    new Promise((resolve) => {
      let settled = false;
      let timeoutId;
      const finish = () => {
        if (settled) return;
        settled = true;
        window.clearTimeout(timeoutId);
        resolve();
      };
      const decode = () => {
        if (image.naturalWidth === 0 || typeof image.decode !== "function") {
          finish();
          return;
        }
        image
          .decode()
          .catch(() => {})
          .finally(finish);
      };
      image.addEventListener("load", decode, { once: true });
      image.addEventListener("error", finish, { once: true });
      timeoutId = window.setTimeout(finish, 15000);
      if (image.complete) {
        if (image.naturalWidth > 0) decode();
        else finish();
      }
    });

  const loadImage = (src) =>
    new Promise((resolve) => {
      const image = new Image();
      let settled = false;
      let timeoutId;
      const finish = () => {
        if (settled) return;
        settled = true;
        window.clearTimeout(timeoutId);
        resolve();
      };
      const decode = () => {
        if (typeof image.decode !== "function") {
          finish();
          return;
        }
        image
          .decode()
          .catch(() => {})
          .finally(finish);
      };
      image.onload = decode;
      image.onerror = finish;
      timeoutId = window.setTimeout(finish, 15000);
      image.src = src;
      if (image.complete) {
        if (image.naturalWidth > 0) decode();
        else finish();
      }
    });

  const waitForWindowLoad = new Promise((resolve) => {
    if (document.readyState === "complete") {
      resolve();
      return;
    }
    window.addEventListener("load", resolve, { once: true });
  });

  // Hero video: chờ đủ dữ liệu để phát mượt, có timeout dự phòng
  // (iOS Safari có thể không bắn canplaythrough khi chưa play)
  const waitForHeroVideo = new Promise((resolve) => {
    if (!heroVideo || heroVideo.readyState >= 3) {
      resolve();
      return;
    }
    let settled = false;
    let timeoutId;
    const finish = () => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timeoutId);
      resolve();
    };
    timeoutId = window.setTimeout(finish, 6000);
    heroVideo.addEventListener("canplaythrough", finish, { once: true });
    heroVideo.addEventListener("error", finish, { once: true });
  });

  // Các video khác (footer...) chỉ cần metadata
  const otherVideoMetadata = Array.from(document.querySelectorAll("video"))
    .filter((video) => video !== heroVideo)
    .map(
      (video) =>
        new Promise((resolve) => {
          if (video.readyState >= 1) {
            resolve();
            return;
          }
          let settled = false;
          const finish = () => {
            if (settled) return;
            settled = true;
            window.clearTimeout(timeoutId);
            resolve();
          };
          const timeoutId = window.setTimeout(finish, 4000);
          video.addEventListener("loadedmetadata", finish, { once: true });
          video.addEventListener("error", finish, { once: true });
        }),
    );

  const tasks = [
    ...pageImages.map(waitForImageElement),
    ...Array.from(archiveImageUrls, loadImage),
    Promise.resolve(document.fonts?.ready),
    waitForWindowLoad,
    waitForHeroVideo,
    ...otherVideoMetadata,
  ];
  let completedTasks = 0;
  const progressState = { value: 0 };
  let progressTween;

  const renderProgress = () => {
    const percentage = Math.min(99, Math.floor(progressState.value));
    percentLabel.textContent = `${percentage}%`;
    percentLabel.setAttribute("aria-valuenow", String(percentage));
  };

  // Giữ tween vào để còn kill khi bắt đầu exit
  let brandIn;
  if (window.gsap && brand) {
    brandIn = gsap.fromTo(
      brand,
      { autoAlpha: 0, y: 50 },
      {
        autoAlpha: 1,
        y: BRAND_Y,
        duration: 0.65,
        delay: 0.22,
        ease: "power2.out",
      },
    );
  }

  const updateProgress = () => {
    const percentage = Math.min(
      99,
      Math.round((completedTasks / tasks.length) * 100),
    );
    if (window.gsap && !document.hidden) {
      gsap.ticker.wake();
      progressTween?.kill();
      progressTween = gsap.to(progressState, {
        value: percentage,
        duration: 0.22,
        ease: "power1.out",
        onUpdate: renderProgress,
      });
    } else {
      progressTween?.kill();
      progressState.value = percentage;
      renderProgress();
    }
  };

  const trackedTasks = tasks.map((task) =>
    Promise.resolve(task)
      .catch(() => {})
      .finally(() => {
        completedTasks += 1;
        updateProgress();
      }),
  );

  Promise.all(trackedTasks).then(() => {
    const minimumDuration = 500;
    const remainingDuration = Math.max(
      0,
      minimumDuration - (performance.now() - startedAt),
    );

    window.setTimeout(() => {
      percentLabel.textContent = "100%";
      percentLabel.setAttribute("aria-valuenow", "100");

      const revealTargets = [
        ...document.querySelectorAll(
          document.body.dataset.page === "home"
            ? ".header, .sec-hero .hero-top, .sec-hero .hero-mid, .sec-hero .hero-bottom"
            : document.body.dataset.page === "project-detail"
              ? ".header, .project-detail-hero__title"
              : ".header, .project-hero h1",
        ),
      ];
      const headerLogo = document.querySelector(".header__logo");
      let animationFallbackId;
      let hasFinished = false;

      const playHeroVideo = () => {
        if (!heroVideo) return;
        const p = heroVideo.play();
        if (p && typeof p.catch === "function") p.catch(() => {});
      };

      const finishLoading = () => {
        if (hasFinished) return;
        hasFinished = true;
        window.clearTimeout(animationFallbackId);
        preloader.dataset.complete = "true";
        document.body.classList.add("page-ready");
        window.clearTimeout(window.__pagePreloaderFallback);
        window.setTimeout(() => preloader.remove(), 500);

        // Xong mới cho phép đổi video khi qua breakpoint
        if (heroVideo) desktopMQ.addEventListener("change", setHeroVideoSource);
      };

      if (!window.gsap || !imageReveal) {
        playHeroVideo();
        finishLoading();
        return;
      }

      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        gsap.set(imageReveal, { clipPath: CLIP_TO });
        gsap.set(brand, { autoAlpha: 0 });
        gsap.set(revealTargets, { clearProps: "opacity,visibility,transform" });
        playHeroVideo();
        finishLoading();
        return;
      }

      // Chốt logo ở trạng thái cuối của intro rồi mới đo
      brandIn?.kill();
      gsap.set(brand, { autoAlpha: 1, x: 0, y: BRAND_Y, scale: 1 });

      const brandBounds = brand.getBoundingClientRect();
      const logoBounds = headerLogo?.getBoundingClientRect();
      const logoScale = logoBounds ? logoBounds.width / brandBounds.width : 0.2;
      const logoX = logoBounds
        ? logoBounds.left +
          logoBounds.width / 2 -
          (brandBounds.left + brandBounds.width / 2)
        : 0;
      const logoY = logoBounds
        ? logoBounds.top +
          logoBounds.height / 2 -
          (brandBounds.top + brandBounds.height / 2)
        : 0;

      gsap.ticker.wake();
      gsap.set(revealTargets, { autoAlpha: 0, y: 14 });

      const CLIP_DURATION = 1.05;

      const revealTimeline = gsap
        .timeline({ onComplete: finishLoading })
        // fromTo + 4 giá trị: mở rộng đối xứng từ tâm
        .fromTo(
          imageReveal,
          { clipPath: CLIP_FROM },
          { clipPath: CLIP_TO, duration: CLIP_DURATION, ease: "power3.inOut" },
          0,
        )
        // delta nên dùng "+=" (cộng thêm vào vị trí hiện tại)
        .to(
          brand,
          {
            x: `+=${logoX}`,
            y: `+=${logoY}`,
            scale: logoScale,
            autoAlpha: 0,
            duration: 0.85,
            ease: "power3.inOut",
          },
          0,
        )
        .to(
          percentLabel,
          { autoAlpha: 0, y: 8, duration: 0.28, ease: "power2.in" },
          0.12,
        )
        .to(
          revealTargets,
          {
            autoAlpha: 1,
            y: 0,
            duration: 0.55,
            stagger: 0.08,
            ease: "power2.out",
          },
          0.85,
        )
        // Clip mở xong mới chạy video (nằm dưới preloader), rồi fade preloader đi
        .call(playHeroVideo, null, CLIP_DURATION)
        .to(
          preloader,
          { autoAlpha: 0, duration: 0.4, ease: "power1.out" },
          CLIP_DURATION,
        );

      animationFallbackId = window.setTimeout(() => {
        if (hasFinished) return;
        revealTimeline.kill();
        gsap.set(imageReveal, { clipPath: CLIP_TO });
        gsap.set(brand, { autoAlpha: 0 });
        gsap.set(revealTargets, { clearProps: "opacity,visibility,transform" });
        gsap.set(preloader, { autoAlpha: 0 });
        playHeroVideo();
        finishLoading();
      }, 3000);
    }, remainingDuration);
  });
};

initPagePreloader();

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

  headerBehavior();
  marquee();
  aboutJs();
  freatureJS();
  achiveJS();
  anchorScroll();
  projectsFooterCover();
  projectMarcellusJS();
  projectStylistJS();

  // Use FontFaceObserver for better font ready detection (optional improvement)
  // const font = new FontFaceObserver("YourFontName");
  // font.load().then(() => {
  //   document.documentElement.classList.add("fonts-loaded");
  // });
});

// ── Project Marcellus: scroll-reveal animations ──────────────
const projectMarcellusJS = () => {
  const wrapper = document.querySelector(".page-project-marcellus");
  if (!wrapper) return;
  if (!window.gsap || !window.ScrollTrigger) return;

  const reduceMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)",
  ).matches;
  if (reduceMotion) return;

  gsap.registerPlugin(ScrollTrigger);

  const revealEls = wrapper.querySelectorAll("[data-project-reveal]");
  revealEls.forEach((el) => {
    gsap.fromTo(
      el,
      { opacity: 0, y: 32 },
      {
        opacity: 1,
        y: 0,
        duration: 1,
        ease: "power2.out",
        scrollTrigger: {
          trigger: el,
          start: "top 88%",
          once: true,
        },
      },
    );
  });

  window.addEventListener("load", () => ScrollTrigger.refresh(), { once: true });
};

// ── Project Stylist: scroll reveal, user-group tabs, header colour, video ──
const projectStylistJS = () => {
  const wrapper = document.querySelector(".page-project-stylist");
  if (!wrapper) return;

  const reduceMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)",
  ).matches;

  // 0. Scrollbar width, so the fluid desktop sizes match the 1920 design
  //    (100vw includes the scrollbar; Figma frames do not)
  const setScrollbar = () =>
    document.documentElement.style.setProperty(
      "--stylist-sb",
      `${window.innerWidth - document.documentElement.clientWidth}px`,
    );
  setScrollbar();
  window.addEventListener("resize", setScrollbar);
  // the scrollbar appears only after the preloader unlocks scrolling
  if ("ResizeObserver" in window)
    new ResizeObserver(setScrollbar).observe(document.documentElement);

  // 0b. Scroll text fill (02 lead, 14 quote, 17 statement):
  //     every word starts in muted colour and turns primary as you scroll
  const fillTargets = wrapper.querySelectorAll("[data-stylist-fill]");
  if (fillTargets.length && window.gsap && window.ScrollTrigger && !reduceMotion) {
    gsap.registerPlugin(ScrollTrigger);
    const splitWords = (el) => {
      [...el.childNodes].forEach((node) => {
        if (node.nodeType === Node.TEXT_NODE) {
          const frag = document.createDocumentFragment();
          node.textContent.split(/(\s+)/).forEach((part) => {
            if (!part) return;
            if (/^\s+$/.test(part)) {
              frag.appendChild(document.createTextNode(part));
            } else {
              const w = document.createElement("span");
              w.className = "stylist-fill__w";
              w.textContent = part;
              frag.appendChild(w);
            }
          });
          node.replaceWith(frag);
        } else if (node.nodeType === Node.ELEMENT_NODE) {
          splitWords(node);
        }
      });
    };
    const primary =
      getComputedStyle(wrapper).getPropertyValue("--color-text-primary").trim() ||
      "#1a0c07";
    fillTargets.forEach((el) => {
      splitWords(el);
      const words = el.querySelectorAll(".stylist-fill__w");
      gsap.to(words, {
        color: primary,
        ease: "none",
        stagger: 0.1,
        scrollTrigger: {
          trigger: el,
          start: "top 80%",
          end: "bottom 45%",
          scrub: 0.5,
        },
      });
    });
  }

  // 1. Scroll reveal (same motion as Marcellus)
  if (window.gsap && window.ScrollTrigger && !reduceMotion) {
    gsap.registerPlugin(ScrollTrigger);
    wrapper.querySelectorAll("[data-project-reveal]").forEach((el) => {
      gsap.fromTo(
        el,
        { opacity: 0, y: 32 },
        {
          opacity: 1,
          y: 0,
          duration: 1,
          ease: "power2.out",
          scrollTrigger: { trigger: el, start: "top 88%", once: true },
        },
      );
    });
    window.addEventListener("load", () => ScrollTrigger.refresh(), {
      once: true,
    });
  }

  // 2. User-group tabs (WAI-ARIA tabs, automatic activation)
  wrapper.querySelectorAll("[data-stylist-tabs]").forEach((root) => {
    const tabs = [...root.querySelectorAll('[role="tab"]')];
    const panels = [...root.querySelectorAll('[role="tabpanel"]')];
    const images = [...root.querySelectorAll("[data-tab-image]")];

    const select = (tab, moveFocus) => {
      if (tab.getAttribute("aria-selected") === "true") return;
      tabs.forEach((t) => {
        const on = t === tab;
        t.setAttribute("aria-selected", String(on));
        t.tabIndex = on ? 0 : -1;
      });
      const panelId = tab.getAttribute("aria-controls");
      panels.forEach((p) => {
        const on = p.id === panelId;
        p.hidden = !on;
        p.classList.toggle("is-active", on);
        p.classList.remove("is-entering");
        if (on) {
          void p.offsetWidth; // restart the fade
          p.classList.add("is-entering");
        }
      });
      const key = document.getElementById(panelId)?.dataset.tab;
      images.forEach((img) =>
        img.classList.toggle("is-active", img.dataset.tabImage === key),
      );
      if (moveFocus) tab.focus();
    };

    tabs.forEach((tab, i) => {
      tab.addEventListener("click", () => select(tab, false));
      tab.addEventListener("keydown", (e) => {
        let next = null;
        if (e.key === "ArrowDown" || e.key === "ArrowRight")
          next = tabs[(i + 1) % tabs.length];
        else if (e.key === "ArrowUp" || e.key === "ArrowLeft")
          next = tabs[(i - 1 + tabs.length) % tabs.length];
        else if (e.key === "Home") next = tabs[0];
        else if (e.key === "End") next = tabs[tabs.length - 1];
        if (!next) return;
        e.preventDefault();
        select(next, true);
      });
    });

    // Load the other tab images early so switching has no blank frame
    images.forEach((img) => img.removeAttribute("loading"));
  });

  // 3. Header colour: dark logo/menu over light sections
  const header = document.querySelector(".header");
  const lightSections = wrapper.querySelectorAll("main [data-light]");
  const darkSections = wrapper.querySelectorAll("main [data-dark]");
  if (header && lightSections.length) {
    const hits = (list, y) =>
      [...list].some((s) => {
        const b = s.getBoundingClientRect();
        return b.top <= y && b.bottom > y;
      });
    const sync = () => {
      const b = header.getBoundingClientRect();
      const y = b.top + b.height / 2;
      header.toggleAttribute(
        "data-on-light",
        hits(lightSections, y) && !hits(darkSections, y),
      );
    };
    sync();
    window.addEventListener("scroll", sync, { passive: true });
    window.addEventListener("resize", sync);
  }

  // 4. MacBook video: load and play only while on screen
  wrapper.querySelectorAll("[data-stylist-video]").forEach((video) => {
    if (reduceMotion || !("IntersectionObserver" in window)) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          if (video.preload === "none") {
            video.preload = "auto";
            video.load();
          }
          const p = video.play();
          if (p && p.catch) p.catch(() => {});
        } else {
          video.pause();
        }
      },
      { threshold: 0.25 },
    );
    io.observe(video);
  });

  // 5. Image row carousel: swipe, drag, trackpad, click or arrow keys move
  //    the next image to the center, where it grows to the large size
  wrapper.querySelectorAll("[data-stylist-carousel]").forEach((row) => {
    const slides = Array.from(row.querySelectorAll(".stylist-works__row-img"));
    if (slides.length < 2) return;
    let index = Math.max(0, slides.findIndex((s) => s.classList.contains("is-active")));
    let startX = 0;
    let startY = 0;
    let dx = 0;
    let dragging = false;
    let moved = false;
    let pointerId = null;
    let wheelSum = 0;
    let wheelLock = 0;

    const go = (i) => {
      index = Math.max(0, Math.min(slides.length - 1, i));
      row.style.setProperty("--row-i", index);
      slides.forEach((s, n) => {
        s.classList.toggle("is-active", n === index);
        s.setAttribute("aria-current", n === index ? "true" : "false");
      });
    };
    const setDrag = (px) => row.style.setProperty("--row-drag", `${px}px`);
    const threshold = () => Math.min(80, row.clientWidth * 0.12);

    row.addEventListener("pointerdown", (e) => {
      if (e.pointerType === "mouse" && e.button !== 0) return;
      startX = e.clientX;
      startY = e.clientY;
      dx = 0;
      moved = false;
      dragging = true;
      pointerId = e.pointerId;
    });
    row.addEventListener("pointermove", (e) => {
      if (!dragging || e.pointerId !== pointerId) return;
      dx = e.clientX - startX;
      if (!moved) {
        if (Math.abs(dx) < 6) return;
        if (Math.abs(e.clientY - startY) > Math.abs(dx)) {
          dragging = false; // vertical gesture: let the page scroll
          return;
        }
        moved = true;
        row.classList.add("is-dragging");
        try {
          row.setPointerCapture(pointerId);
        } catch (err) {}
      }
      const atEdge = (dx > 0 && index === 0) || (dx < 0 && index === slides.length - 1);
      setDrag(atEdge ? dx * 0.3 : dx);
    });
    const end = () => {
      if (!dragging) return;
      dragging = false;
      row.classList.remove("is-dragging");
      setDrag(0);
      if (moved && Math.abs(dx) > threshold()) go(index + (dx < 0 ? 1 : -1));
    };
    row.addEventListener("pointerup", end);
    row.addEventListener("pointercancel", end);
    row.addEventListener("lostpointercapture", end);

    // A click on a side image brings it to the center (ignored after a drag)
    slides.forEach((s, n) =>
      s.addEventListener("click", () => {
        if (moved) return;
        go(n);
      }),
    );

    // Two-finger horizontal trackpad swipe
    row.addEventListener(
      "wheel",
      (e) => {
        if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
        e.preventDefault();
        const now = Date.now();
        if (now < wheelLock) return;
        wheelSum += e.deltaX;
        if (Math.abs(wheelSum) > 40) {
          go(index + (wheelSum > 0 ? 1 : -1));
          wheelSum = 0;
          wheelLock = now + 650;
        }
      },
      { passive: false },
    );

    row.addEventListener("keydown", (e) => {
      if (e.key === "ArrowRight") go(index + 1);
      else if (e.key === "ArrowLeft") go(index - 1);
      else return;
      e.preventDefault();
    });

    go(index);
  });
};
