"use strict";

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
