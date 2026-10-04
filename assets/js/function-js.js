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
  const imagePaths = [1, 2, 3, 4, 5,6,7,8,9].map((index) =>
    `assets/img/rotate/achive-${index}.png`,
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
    const triggerOffset = window.innerHeight * 0.85;
    const travelDistance =
      section.offsetHeight - window.innerHeight + triggerOffset;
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
    const gridProgress = clampValue(
      (horizontalProgress - PG) / (1 - PG),
    );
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
      const exitProgress = clampValue(
        (horizontalProgress - 0.04) / 0.38,
      );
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
      const transitionLift =
        TRANSITION_LIFT * Math.sin(Math.PI * cardProgress);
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
          const waveTime =
            motionTime * 2.2 + gridProgress * 18 + index * 2.1;
          const waveX =
            waveEnvelope *
            (Math.sin(waveTime + normalizedX * 6 + normalizedY * 4) * 0.24 +
              Math.cos(
                waveTime * 0.73 + normalizedX * 12 - normalizedY * 8,
              ) * 0.1);
          const waveY =
            waveEnvelope *
            (Math.cos(
              waveTime * 0.91 + normalizedX * 7 + normalizedY * 6,
            ) * 0.55 +
              Math.sin(
                waveTime * 0.61 + normalizedX * 10 - normalizedY * 9,
              ) * 0.22);
          const waveZ =
            waveEnvelope *
            (Math.sin(waveTime * 0.82 + normalizedX * 8 + normalizedY * 5) *
              0.4 +
              Math.cos(
                waveTime * 0.57 + normalizedX * 13 - normalizedY * 7,
              ) * 0.14);
          x =
            gridX +
            localGridX +
            startX * remaining +
            waveX;
          y =
            gridY +
            localGridY +
            startY * remaining +
            waveY +
            transitionLift;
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
    if (hovered === -1) return;     // không hover thẻ nào
    const url = CARD_LINKS[hovered];
    if (url) window.open(url, "_blank", "noopener,noreferrer");
  });
  window.addEventListener("resize", resize);
  resize();
  gsap.ticker.add((time, deltaTime) => {
    update(Math.min(deltaTime / 1000, 0.05));
  });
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

  headerBehavior()
  marquee();
  aboutJs();
  freatureJS();
  achiveJS();

  // Use FontFaceObserver for better font ready detection (optional improvement)
  // const font = new FontFaceObserver("YourFontName");
  // font.load().then(() => {
  //   document.documentElement.classList.add("fonts-loaded");
  // });
});
