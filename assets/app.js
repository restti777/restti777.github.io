/* =========================================================
   Сайт-визитка — общий скрипт
   Тема, мобильное меню, появление блоков, счётчики,
   фильтр проектов. Без зависимостей.
   ========================================================= */
(function () {
  "use strict";

  var root = document.documentElement;
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- ТЕМА ---------- */
  var THEME_KEY = "portfolio-theme";
  var themeBtn = document.getElementById("themeBtn");

  function applyTheme(name) {
    root.setAttribute("data-theme", name);
    if (!themeBtn) return;
    var label = name === "dark" ? "Включить светлую тему" : "Включить тёмную тему";
    themeBtn.textContent = name === "dark" ? "\u2600" : "\u263E";
    themeBtn.setAttribute("aria-label", label);
    themeBtn.title = label;
  }

  var saved = null;
  try { saved = localStorage.getItem(THEME_KEY); } catch (e) { saved = null; }
  applyTheme(saved || root.getAttribute("data-theme") || "dark");

  if (themeBtn) {
    themeBtn.addEventListener("click", function () {
      var next = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
      applyTheme(next);
      try { localStorage.setItem(THEME_KEY, next); } catch (e) {}
    });
  }

  /* ---------- МОБИЛЬНОЕ МЕНЮ ---------- */
  var nav = document.getElementById("siteNav");
  var menuBtn = document.getElementById("menuBtn");

  if (nav && menuBtn) {
    menuBtn.addEventListener("click", function () {
      var open = nav.classList.toggle("menu-open");
      menuBtn.setAttribute("aria-expanded", open ? "true" : "false");
    });

    nav.addEventListener("click", function (event) {
      var link = event.target.closest ? event.target.closest("a") : null;
      if (!link) return;
      nav.classList.remove("menu-open");
      menuBtn.setAttribute("aria-expanded", "false");
    });

    document.addEventListener("keydown", function (event) {
      if (event.key !== "Escape") return;
      nav.classList.remove("menu-open");
      menuBtn.setAttribute("aria-expanded", "false");
    });
  }

  /* ---------- ТЕНЬ У ШАПКИ ПРИ ПРОКРУТКЕ ---------- */
  if (nav) {
    var onScroll = function () {
      nav.classList.toggle("scrolled", window.scrollY > 8);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
  }

  /* ---------- АКТИВНЫЙ ПУНКТ МЕНЮ ---------- */
  var page = document.body.getAttribute("data-page");
  if (page) {
    var links = document.querySelectorAll(".nav-links a[data-page-link]");
    for (var i = 0; i < links.length; i++) {
      if (links[i].getAttribute("data-page-link") === page) {
        links[i].classList.add("active");
        links[i].setAttribute("aria-current", "page");
      }
    }
  }

  /* ---------- ПОЯВЛЕНИЕ ПРИ СКРОЛЛЕ ---------- */
  var revealEls = Array.prototype.slice.call(document.querySelectorAll(".reveal"));

  if (reduceMotion || !("IntersectionObserver" in window)) {
    revealEls.forEach(function (el) { el.classList.add("in"); });
  } else {
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        var delay = Number(entry.target.getAttribute("data-delay") || 0);
        entry.target.style.transitionDelay = delay + "ms";
        entry.target.classList.add("in");
        observer.unobserve(entry.target);
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });

    revealEls.forEach(function (el) { observer.observe(el); });
  }

  /* ---------- СЧЁТЧИКИ ---------- */
  function runCounter(el) {
    var target = Number(el.getAttribute("data-count"));
    var suffix = el.getAttribute("data-suffix") || "";
    var prefix = el.getAttribute("data-prefix") || "";

    if (reduceMotion) {
      el.textContent = prefix + target + suffix;
      return;
    }

    var start = performance.now();
    var duration = 1200;

    function frame(now) {
      var progress = Math.min((now - start) / duration, 1);
      var eased = 1 - Math.pow(1 - progress, 3);
      el.textContent = prefix + Math.round(target * eased) + suffix;
      if (progress < 1) requestAnimationFrame(frame);
    }

    el.textContent = prefix + "0" + suffix;
    requestAnimationFrame(frame);

    /* страховка: если браузер тормозит rAF, число всё равно доедет до цели */
    setTimeout(function () {
      el.textContent = prefix + target + suffix;
    }, duration + 250);
  }

  var counters = Array.prototype.slice.call(document.querySelectorAll("[data-count]"));

  if (counters.length) {
    if (!("IntersectionObserver" in window)) {
      counters.forEach(runCounter);
    } else {
      var counterIO = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          runCounter(entry.target);
          counterIO.unobserve(entry.target);
        });
      }, { threshold: 0.5 });
      counters.forEach(function (el) { counterIO.observe(el); });
    }
  }

  /* ---------- ПОДСВЕТКА КАРТОЧЕК ПОД КУРСОРОМ ---------- */
  var glowCards = Array.prototype.slice.call(document.querySelectorAll(".card, .project"));

  if (glowCards.length && !reduceMotion) {
    glowCards.forEach(function (card) {
      card.addEventListener("pointermove", function (event) {
        var rect = card.getBoundingClientRect();
        card.style.setProperty("--mx", (event.clientX - rect.left) + "px");
        card.style.setProperty("--my", (event.clientY - rect.top) + "px");
      });
    });
  }

  /* ---------- ФИЛЬТР ПРОЕКТОВ ---------- */
  var filterBar = document.getElementById("filterBar");

  if (filterBar) {
    var projectCards = Array.prototype.slice.call(document.querySelectorAll("[data-tags]"));
    var counter = document.getElementById("projectCount");

    function applyFilter(value) {
      var visible = 0;

      projectCards.forEach(function (card) {
        var tags = (card.getAttribute("data-tags") || "").split(" ");
        var match = value === "all" || tags.indexOf(value) !== -1;
        card.classList.toggle("is-hidden", !match);
        if (match) visible++;
      });

      if (counter) counter.textContent = visible;
    }

    filterBar.addEventListener("click", function (event) {
      var btn = event.target.closest ? event.target.closest(".filter-btn") : null;
      if (!btn) return;

      var buttons = filterBar.querySelectorAll(".filter-btn");
      for (var i = 0; i < buttons.length; i++) {
        buttons[i].classList.remove("active");
        buttons[i].setAttribute("aria-pressed", "false");
      }

      btn.classList.add("active");
      btn.setAttribute("aria-pressed", "true");
      applyFilter(btn.getAttribute("data-filter") || "all");
    });
  }

  /* ---------- КОПИРОВАНИЕ (кнопки [data-copy] на странице контактов) ---------- */
  var copyBtns = Array.prototype.slice.call(document.querySelectorAll("[data-copy]"));

  copyBtns.forEach(function (btn) {
    btn.addEventListener("click", function () {
      var value = btn.getAttribute("data-copy");
      var original = btn.textContent;

      function done(ok) {
        btn.textContent = ok ? "Скопировано" : "Не вышло";
        setTimeout(function () { btn.textContent = original; }, 1800);
      }

      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(value).then(function () { done(true); }, function () { done(false); });
        return;
      }

      var tmp = document.createElement("textarea");
      tmp.value = value;
      tmp.setAttribute("readonly", "");
      tmp.style.position = "fixed";
      tmp.style.opacity = "0";
      document.body.appendChild(tmp);
      tmp.select();
      try { done(document.execCommand("copy")); } catch (e) { done(false); }
      document.body.removeChild(tmp);
    });
  });

  /* ---------- ДЕМО-ЧАТ В HERO: ПОВТОРИТЬ ПЕРЕПИСКУ ---------- */
  var demoChat = document.getElementById("demoChat");
  var demoReplay = document.getElementById("demoReplay");
  if (demoChat && demoReplay) {
    demoReplay.addEventListener("click", function () {
      demoChat.classList.remove("replay");
      void demoChat.offsetWidth;
      demoChat.classList.add("replay");
    });
  }

  /* ---------- ГОД В ПОДВАЛЕ ---------- */
  var years = document.querySelectorAll(".site-footer .year");
  for (var y = 0; y < years.length; y++) {
    years[y].textContent = new Date().getFullYear();
  }
})();




