"use strict";

const mobileMenuButton = document.querySelector(".header__menu-btn");
const mobileMenu = document.querySelector("#mobile-navigation");

if (mobileMenuButton && mobileMenu) {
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

const featuredShowcase = document.querySelector(
  ".project-detail-featured__showcase",
);

if (featuredShowcase) {
  if (typeof window.Swiper !== "function") {
    throw new Error("Swiper is required for the Marcellus featured showcase.");
  }

  new window.Swiper(featuredShowcase, {
    centeredSlides: true,
    grabCursor: true,
    initialSlide: 1,
    keyboard: {
      enabled: true,
      onlyInViewport: true,
    },
    slidesPerView: "auto",
    spaceBetween: -167,
    speed: 600,
    breakpoints: {
      0: {
        spaceBetween: -22,
      },
      768: {
        spaceBetween: -167,
      },
    },
  });
}
