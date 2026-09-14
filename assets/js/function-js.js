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

if (window.SplitText) {
  gsap.registerPlugin(SplitText);
}
if (window.ScrollTrigger) {
  gsap.registerPlugin(ScrollTrigger);
}
if (window.lenis) {
  const lenis = new Lenis({
    duration: 1,
    easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
    infinite: false,
  });

  lenis.on("scroll", () => {
    ScrollTrigger.update();
  });

  const update = (time) => {
    lenis.raf(time * 1000);
  };
  gsap.ticker.add(update);
  gsap.ticker.lagSmoothing(0);
}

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

  // Use FontFaceObserver for better font ready detection (optional improvement)
  // const font = new FontFaceObserver("YourFontName");
  // font.load().then(() => {
  //   document.documentElement.classList.add("fonts-loaded");
  // });
});
