/*
 * Google Analytics 4 for hoanglinh.digital
 *
 * Sends, on top of GA4's automatic page_view:
 *   section_view  - a section reaches the middle of the screen (once per page view)
 *   scroll_depth  - 25 / 50 / 75 / 100 % of the page
 *   cv_download   - click on the resume link
 *   contact_click - mailto / tel / LinkedIn / Behance
 *   project_click - link to a case study page or a project demo
 *   tab_click     - click on a [role="tab"] (e.g. persona tabs)
 *   page_leave    - when the visitor leaves the page: last section seen,
 *                   how many sections they saw, deepest scroll, seconds on page
 *
 * Name a section explicitly with data-ga-section="..."; otherwise the name
 * comes from the section's id, then from its first class (prefix stripped).
 *
 * Only hoanglinh.digital sends normal traffic. Any other host (test site,
 * localhost) sends with debug_mode, which shows in GA4 DebugView and is
 * dropped by a "Developer traffic" data filter.
 * Opt out on a device (e.g. the owner's own visits): open any page with
 * ?notrack=1 ; undo with ?notrack=0.
 */
(function () {
  var MEASUREMENT_ID = "G-VJ7P68BZ5K";
  var PRODUCTION_HOSTS = ["hoanglinh.digital", "www.hoanglinh.digital"];

  try {
    var flag = new URLSearchParams(location.search).get("notrack");
    if (flag === "1") localStorage.setItem("ga_notrack", "1");
    if (flag === "0") localStorage.removeItem("ga_notrack");
    if (localStorage.getItem("ga_notrack") === "1") {
      window["ga-disable-" + MEASUREMENT_ID] = true;
      return;
    }
  } catch (e) {}

  var isProduction = PRODUCTION_HOSTS.indexOf(location.hostname) !== -1;

  window.dataLayer = window.dataLayer || [];
  function gtag() {
    window.dataLayer.push(arguments);
  }
  window.gtag = window.gtag || gtag;

  var pageName = (location.pathname.split("/").pop() || "index.html").replace(/\.html$/, "") || "index";

  // gtag does not copy config params onto events, so page_view is sent by
  // hand and every event carries page_name (and debug_mode off production).
  gtag("js", new Date());
  gtag("config", MEASUREMENT_ID, { send_page_view: false });

  var loader = document.createElement("script");
  loader.async = true;
  loader.src = "https://www.googletagmanager.com/gtag/js?id=" + MEASUREMENT_ID;
  document.head.appendChild(loader);

  function send(name, params) {
    params = params || {};
    params.page_name = pageName;
    if (!isProduction) params.debug_mode = true;
    window.gtag("event", name, params);
  }

  send("page_view");

  function clean(text, max) {
    return (text || "").replace(/\s+/g, " ").trim().slice(0, max || 80);
  }

  var startedAt = Date.now();
  var lastSection = "(none)";
  var seenSections = 0;
  var maxScroll = 0;

  function sectionBaseName(el) {
    if (el.dataset.gaSection) return el.dataset.gaSection;
    if (el.id) return el.id;
    if (el.tagName === "FOOTER") return "footer";
    var first = el.classList[0] === "section" ? el.classList[1] : el.classList[0];
    if (!first) return "section";
    return first.replace(/^(project-detail|stylist|sec)-/, "");
  }

  function initSections() {
    var main = document.querySelector("main") || document.body;
    var sections = Array.prototype.slice.call(
      main.querySelectorAll(":scope > section, :scope > div > section, [data-ga-section]")
    );
    var footer = document.querySelector("footer.footer");
    if (footer && footer.offsetParent !== null) sections.push(footer);

    var counts = {};
    var info = new Map();
    sections.forEach(function (el, i) {
      if (info.has(el)) return;
      var base = sectionBaseName(el);
      counts[base] = (counts[base] || 0) + 1;
      var heading = el.querySelector("h1, h2, h3");
      info.set(el, {
        name: counts[base] > 1 ? base + "-" + counts[base] : base,
        heading: heading ? clean(heading.textContent, 80) : "",
        index: i + 1,
      });
    });

    if (!("IntersectionObserver" in window) || !info.size) return;

    // A section counts as viewed when it crosses the horizontal middle of
    // the screen, which works for short and very tall sections alike.
    var observer = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          var data = info.get(entry.target);
          lastSection = data.name;
          seenSections += 1;
          send("section_view", {
            section_name: data.name,
            section_heading: data.heading,
            section_index: data.index,
          });
          observer.unobserve(entry.target);
        });
      },
      { rootMargin: "-50% 0px -50% 0px", threshold: 0 }
    );
    info.forEach(function (_, el) {
      observer.observe(el);
    });
  }

  function initScroll() {
    var marks = [25, 50, 75, 100];
    var sent = {};
    var ticking = false;
    function check() {
      ticking = false;
      var doc = document.documentElement;
      var scrollable = doc.scrollHeight - window.innerHeight;
      var percent = scrollable <= 0 ? 100 : Math.round((window.scrollY / scrollable) * 100);
      if (percent > maxScroll) maxScroll = Math.min(percent, 100);
      marks.forEach(function (m) {
        if (!sent[m] && percent >= m - 1) {
          sent[m] = true;
          send("scroll_depth", { percent_scrolled: m });
        }
      });
    }
    window.addEventListener(
      "scroll",
      function () {
        if (!ticking) {
          ticking = true;
          window.requestAnimationFrame(check);
        }
      },
      { passive: true }
    );
  }

  function initClicks() {
    document.addEventListener(
      "click",
      function (event) {
        var tab = event.target.closest('[role="tab"]');
        if (tab) {
          send("tab_click", { tab_label: clean(tab.textContent, 60) });
          return;
        }
        var link = event.target.closest("a[href]");
        if (!link) return;
        var href = link.getAttribute("href") || "";
        var label = clean(link.textContent, 60) || link.getAttribute("aria-label") || "";
        var custom = link.dataset.gaEvent;

        if (custom) {
          send(custom, { link_url: link.href, link_text: label });
        } else if (/docs\.google\.com\/uc|\.pdf($|\?)|resume|\bcv\b/i.test(href) || /resume|\bcv\b/i.test(label)) {
          send("cv_download", { link_url: link.href, link_text: label });
        } else if (/^mailto:/i.test(href)) {
          send("contact_click", { method: "email", link_text: label });
        } else if (/^tel:/i.test(href)) {
          send("contact_click", { method: "phone", link_text: label });
        } else if (/linkedin\.com|behance\.net|dribbble\.com|github\.com/i.test(href)) {
          send("contact_click", { method: link.hostname.replace(/^www\./, ""), link_url: link.href });
        } else if (/project-[\w-]+\.html/i.test(href) || /myshopify\.com|notion\.site|themes\.shopify\.com|landbase\.vn/i.test(href)) {
          send("project_click", { link_url: link.href, link_text: label });
        }
      },
      true
    );
  }

  function initLeave() {
    var done = false;
    function leave() {
      if (done) return;
      done = true;
      send("page_leave", {
        last_section: lastSection,
        sections_seen: seenSections,
        max_scroll_percent: maxScroll,
        seconds_on_page: Math.round((Date.now() - startedAt) / 1000),
      });
    }
    window.addEventListener("pagehide", leave);
  }

  function start() {
    initSections();
    initScroll();
    initClicks();
    initLeave();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start);
  } else {
    start();
  }
})();
