/* =========================================================
   Сайт-визитка — общий скрипт
   Тема, мобильное меню, появление блоков, счётчики,
   фильтр проектов, отправка заявки в Telegram. Без зависимостей.
   ========================================================= */
(function () {
  "use strict";

  var root = document.documentElement;
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* =========================================================
     НАСТРОЙКА ЗАЯВОК — безопасно, через Cloudflare Worker
     ---------------------------------------------------------
     Токен бота в этот файл НЕ вписывать: всё, что здесь лежит,
     видно любому посетителю сайта. Токен и chat_id живут
     только как секреты Worker (BOT_TOKEN и CHAT_ID),
     а сюда вписывается только адрес Worker, например:
       var LEADS_URL = "https://re-leads.workers.dev";
     Пока адрес пустой, форма честно пишет,
     что отправка не настроена. Подробности — в WORKER-SETUP.md.
     ========================================================= */
  var LEADS_URL = "https://solitary-dawn-3b10.pahaselez323.workers.dev";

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

  /* ---------- ЗАЯВКА В TELEGRAM (через Worker-прокси) ---------- */
  function sendLead(payload) {
    if (!("fetch" in window)) {
      return Promise.reject(new Error("fetch не поддерживается"));
    }

    // Токен здесь не используется и не хранится: его знает только Worker.
    return fetch(LEADS_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: payload.name,
        contact: payload.contact,
        message: payload.message
      })
    }).then(function (response) {
      if (!response.ok) throw new Error("HTTP " + response.status);
      return response.json();
    }).then(function (data) {
      if (!data || !data.ok) {
        throw new Error((data && data.description) || "Worker вернул ошибку");
      }
      return true;
    });
  }

  /* ---------- ВАЛИДАЦИЯ И ОТПРАВКА ФОРМЫ ---------- */
  var form = document.getElementById("contactForm");

  if (form) {
    var result = document.getElementById("formSuccess");
    var submitBtn = document.getElementById("submitBtn");
    var submitLabel = submitBtn ? submitBtn.textContent : "";

    function fieldOf(input) { return input.closest(".field"); }

    function setError(input, message) {
      var field = fieldOf(input);
      var box = field ? field.querySelector(".field-error") : null;
      if (field) field.classList.toggle("invalid", Boolean(message));
      if (box) box.textContent = message || "";
      input.setAttribute("aria-invalid", message ? "true" : "false");
    }

    function validate(input) {
      var value = input.value.trim();

      if (input.hasAttribute("required") && !value) {
        setError(input, "Пожалуйста, заполните это поле.");
        return false;
      }

      if (input.type === "email" && value && !/^[^\s@]+@[^\s@]+\.[a-zA-Zа-яА-Я]{2,}$/.test(value)) {
        setError(input, "Похоже, в адресе опечатка: нужен вид name@domain.ru");
        return false;
      }

      var min = Number(input.getAttribute("data-min") || 0);
      if (min && value.length < min) {
        setError(input, "Нужно минимум " + min + " символов, сейчас " + value.length + ".");
        return false;
      }

      setError(input, "");
      return true;
    }

    function showResult(state, title, text) {
      if (!result) return;
      var icon = result.querySelector(".check");
      var heading = result.querySelector("b");
      var body = result.querySelector("div span");

      result.classList.add("show");
      result.classList.remove("is-error");
      result.classList.remove("is-notice");
      if (state === "error") result.classList.add("is-error");
      if (state === "notice") result.classList.add("is-notice");

      if (icon) icon.textContent = state === "ok" ? "\u2713" : (state === "notice" ? "i" : "!");
      if (heading) heading.textContent = title;
      if (body) body.textContent = text;
    }

    function hideResult() {
      if (!result) return;
      result.classList.remove("show");
      result.classList.remove("is-error");
      result.classList.remove("is-notice");
    }

    function setBusy(state) {
      if (!submitBtn) return;
      submitBtn.disabled = state;
      submitBtn.textContent = state ? "Отправляю…" : submitLabel;
    }

    var inputs = Array.prototype.slice.call(form.querySelectorAll("input, textarea"));

    inputs.forEach(function (input) {
      input.addEventListener("blur", function () { validate(input); });
      input.addEventListener("input", function () {
        var field = fieldOf(input);
        if (field && field.classList.contains("invalid")) validate(input);
      });
    });

    form.addEventListener("submit", function (event) {
      event.preventDefault();

      var firstBad = null;
      inputs.forEach(function (input) {
        if (!validate(input) && !firstBad) firstBad = input;
      });

      if (firstBad) {
        firstBad.focus();
        hideResult();
        return;
      }

      var payload = {
        name: form.querySelector("#name").value.trim(),
        contact: form.querySelector("#contact").value.trim(),
        message: form.querySelector("#message").value.trim()
      };

      if (!LEADS_URL) {
        showResult(
          "notice",
          "Отправка пока не настроена",
          "Worker ещё не подключён: впишите его адрес в LEADS_URL в assets/app.js (см. WORKER-SETUP.md)."
        );
        if (window.console && console.info) {
          console.info("Заявки не уходят: задайте LEADS_URL в assets/app.js");
        }
        return;
      }

      setBusy(true);

      sendLead(payload).then(function () {
        form.reset();
        inputs.forEach(function (input) { setError(input, ""); });
        showResult(
          "ok",
          "Спасибо, " + payload.name.split(" ")[0] + "!",
          "Заявка ушла мне в Telegram — отвечу в течение дня."
        );
        setBusy(false);
      }, function () {
        showResult(
          "error",
          "Не удалось отправить",
          "Похоже, нет связи или бот недоступен. Напишите напрямую в Telegram — заявка не дошла."
        );
        setBusy(false);
      });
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


