// Demo v2 of the wedding invitation. Everything runs in the browser; answers are kept in localStorage only.
(function () {
  "use strict";

  document.documentElement.classList.add("js");

  // In the real product each guest gets a secret link and these come from the server.
  var GUESTS = {
    "olya-seryozha": { label: "Оля и Серёжа (2 места)", greeting: "Дорогие Оля и Серёжа", you: "вас", with: "вами", seats: 2 },
    "babushka-valya": { label: "Бабушка Валя (1 место)", greeting: "Дорогая бабушка Валя", you: "тебя", with: "тобой", seats: 1 },
    "maksim": { label: "Максим (1 место, +1)", greeting: "Дорогой Максим", you: "тебя", with: "тобой", seats: 2 },
    "family-ivanov": { label: "Семья Ивановых (4 места)", greeting: "Дорогие Ивановы", you: "вас", with: "вами", seats: 4 }
  };
  var DEFAULT_GUEST = "olya-seryozha";
  // 23 September 2027, 16:00 in Perast (UTC+2); the celebration lasts 22–24 September.
  var WEDDING = { start: new Date(Date.UTC(2027, 8, 23, 14, 0, 0)), firstDay: "20270922", dayAfterLast: "20270925" };

  var params = new URLSearchParams(location.search);
  // Messengers sometimes glue a ")" or "." to a copied link, so keep only the letters and dashes of the key
  var rawKey = (params.get("g") || "").toLowerCase().replace(/[^a-z-]/g, "");
  var guestKey = Object.prototype.hasOwnProperty.call(GUESTS, rawKey) ? rawKey : DEFAULT_GUEST;
  var guest = GUESTS[guestKey];
  var storeKey = "wedding-demo-v2-rsvp:" + guestKey;

  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };

  function storageGet() {
    try { return JSON.parse(localStorage.getItem(storeKey) || "null"); } catch (e) { return null; }
  }
  function storageSet(value) {
    try { localStorage.setItem(storeKey, JSON.stringify(value)); } catch (e) { /* private mode: keep in memory only */ }
  }
  function storageClear() {
    try { localStorage.removeItem(storeKey); } catch (e) { /* ignore */ }
  }

  var toastTimer;
  function toast(text) {
    var el = $("#toast");
    el.textContent = text;
    el.classList.add("is-shown");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove("is-shown"); }, 2600);
  }

  // ---------- Personalisation ----------
  $$("[data-greeting]").forEach(function (el) { el.textContent = guest.greeting; });
  document.title = guest.greeting + " — приглашение на свадьбу Олеси и Андриса";

  // ---------- Appear on scroll ----------
  var reveals = $$(".reveal");
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-visible");
        io.unobserve(entry.target);
      });
    }, { rootMargin: "0px 0px -8% 0px" });
    reveals.forEach(function (el) { io.observe(el); });
  } else {
    reveals.forEach(function (el) { el.classList.add("is-visible"); });
  }

  // ---------- Countdown ----------
  function pad(n) { return n < 10 ? "0" + n : String(n); }
  // Russian plural: 1 день, 2 дня, 5 дней
  function pluralForm(n, forms) {
    var a = n % 10, b = n % 100;
    if (a === 1 && b !== 11) return forms[0];
    if (a >= 2 && a <= 4 && (b < 12 || b > 14)) return forms[1];
    return forms[2];
  }
  var CD_FORMS = { d: ["день", "дня", "дней"], h: ["час", "часа", "часов"], m: ["минута", "минуты", "минут"], s: ["секунда", "секунды", "секунд"] };
  var cd = {};
  ["d", "h", "m", "s"].forEach(function (k) {
    cd[k] = { value: $('[data-cd="' + k + '"]'), label: $('[data-cd-label="' + k + '"]') };
  });
  function setUnit(k, n, padded) {
    cd[k].value.textContent = padded ? pad(n) : String(n);
    cd[k].label.textContent = pluralForm(n, CD_FORMS[k]);
  }
  function tick() {
    var s = Math.floor(Math.max(0, WEDDING.start.getTime() - Date.now()) / 1000);
    setUnit("d", Math.floor(s / 86400), false);
    setUnit("h", Math.floor((s % 86400) / 3600), true);
    setUnit("m", Math.floor((s % 3600) / 60), true);
    setUnit("s", s % 60, true);
  }
  tick();
  setInterval(tick, 1000);

  // ---------- Calendar ----------
  // All three days as one all-day event, so there is no time zone to get wrong.
  var calTitle = "Свадьба Олеси и Андриса";
  var calPlace = "Пераст, Черногория";
  var calText = "22 — вечер встречи, 23 — свадьба (16:00), 24 — второй день.";
  $("#gcal").href =
    "https://calendar.google.com/calendar/render?action=TEMPLATE" +
    "&text=" + encodeURIComponent(calTitle) +
    "&dates=" + WEDDING.firstDay + "/" + WEDDING.dayAfterLast +
    "&details=" + encodeURIComponent(calText) +
    "&location=" + encodeURIComponent(calPlace);
  $("#ics").addEventListener("click", function () {
    var ics = [
      "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//wedding-demo//RU", "CALSCALE:GREGORIAN",
      "BEGIN:VEVENT",
      "UID:olesya-andris-20270922@wedding-demo",
      "DTSTAMP:" + new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, ""), // UTC, ends with Z
      "DTSTART;VALUE=DATE:" + WEDDING.firstDay,
      "DTEND;VALUE=DATE:" + WEDDING.dayAfterLast,
      "SUMMARY:" + calTitle,
      "LOCATION:" + calPlace.replace(/,/g, "\\,"),
      "DESCRIPTION:" + calText.replace(/,/g, "\\,"),
      "END:VEVENT", "END:VCALENDAR"
    ].join("\r\n");
    var url = URL.createObjectURL(new Blob([ics], { type: "text/calendar;charset=utf-8" }));
    var a = document.createElement("a");
    a.href = url;
    a.download = "svadba-olesya-andris.ics";
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
  });

  // ---------- Plane flying around the travel text ----------
  // The route is laid around the text for the current screen; scrolling down flies the plane forward
  // and draws the dashed trail behind it, scrolling up flies it back.
  (function () {
    var stage = $("#flightStage");
    var svg = $("#flight");
    var trail = $("#flightTrail");
    if (!stage || !svg || !trail || typeof trail.getTotalLength !== "function") return;
    var reveal = $("#flightReveal");
    var plane = $("#flightPlane");
    var icon = $("#flightIcon");
    var blocks = [$(".travel__text", stage), $(".travel__transfer", stage)];
    var still = window.matchMedia("(prefers-reduced-motion: reduce)");
    var total = 0, size = 30, cur = 0, target = 0, dir = 1, raf = 0;

    // Catmull-Rom through the points, written as cubic curves, so the route bends smoothly
    function smooth(pts) {
      var f = function (n) { return n.toFixed(1); };
      var d = "M" + f(pts[0][0]) + " " + f(pts[0][1]);
      for (var i = 0; i < pts.length - 1; i++) {
        var p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2;
        d += " C" + [
          p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6,
          p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6,
          p2[0], p2[1]
        ].map(f).join(" ");
      }
      return d;
    }

    function layout() {
      var W = stage.clientWidth, H = stage.clientHeight;
      var cs = getComputedStyle(stage);
      var padX = parseFloat(cs.paddingLeft), padT = parseFloat(cs.paddingTop), padB = parseFloat(cs.paddingBottom);
      // offset* ignore the appear-on-scroll shift, so the route does not jump when the text fades in
      var l = Infinity, t = Infinity, r = -Infinity, b = -Infinity;
      blocks.forEach(function (el) {
        l = Math.min(l, el.offsetLeft);
        t = Math.min(t, el.offsetTop);
        r = Math.max(r, el.offsetLeft + el.offsetWidth);
        b = Math.max(b, el.offsetTop + el.offsetHeight);
      });
      var w = r - l, h = b - t;
      var side = padX * 0.55, top = padT * 0.5;
      var lr = Math.min(padB * 0.34, w * 0.09, 58); // the little loop under the text
      var cx = l + w * 0.6, cy = b + padB * 0.48;
      // starts on the left, crosses above the text, goes down the right side and loops underneath
      var d = smooth([
        [l - side, t + h * 0.4],
        [l + w * 0.04, t - top * 0.8],
        [l + w * 0.5, t - top * 1.15],
        [r - w * 0.06, t - top],
        [r + side, t + h * 0.3],
        [r + side, b - h * 0.12],
        [r - w * 0.04, b + padB * 0.42],
        [cx + lr * 0.4, cy + lr * 1.05],
        [cx - lr, cy + lr * 0.1],
        [cx, cy - lr],
        [cx + lr, cy],
        [cx - lr * 0.3, cy + lr],
        [l + w * 0.3, b + padB * 0.62],
        [l + w * 0.06, b + padB * 0.3]
      ]);
      svg.setAttribute("viewBox", "0 0 " + W + " " + H);
      trail.setAttribute("d", d);
      reveal.setAttribute("d", d);
      total = trail.getTotalLength();
      size = Math.max(28, Math.min(46, W * 0.045));
      icon.setAttribute("width", size);
      icon.setAttribute("height", size);
      icon.setAttribute("x", -size / 2);
      icon.setAttribute("y", -size / 2);
      draw(cur);
    }

    function draw(p) {
      if (!total) return;
      var len = p * total;
      var at = trail.getPointAtLength(len);
      var a = trail.getPointAtLength(Math.max(0, len - 2));
      var z = trail.getPointAtLength(Math.min(total, len + 2));
      var angle = Math.atan2(z.y - a.y, z.x - a.x) * 180 / Math.PI;
      plane.setAttribute("transform", "translate(" + at.x.toFixed(1) + " " + at.y.toFixed(1) + ") rotate(" + angle.toFixed(1) + ")");
      // the trail ends just behind the tail
      reveal.style.strokeDasharray = Math.max(0, len - size * 0.5) + " " + (total + 20);
    }

    // 0 when the block comes up from the bottom of the screen, 1 when its end is well in view
    function progress() {
      if (still.matches) return 1;
      var q = stage.getBoundingClientRect(), vh = window.innerHeight;
      return Math.min(1, Math.max(0, (vh * 0.85 - q.top) / (q.height + vh * 0.1)));
    }

    function step() {
      raf = 0;
      var diff = target - cur;
      if (Math.abs(diff) < 0.0005) {
        cur = target;
      } else {
        cur += diff * 0.12;
        raf = requestAnimationFrame(step);
      }
      draw(cur);
    }

    function onScroll() {
      var next = progress();
      if (next > target + 0.0005) dir = 1;
      else if (next < target - 0.0005) dir = -1;
      target = next;
      svg.classList.toggle("is-back", dir < 0);
      if (!raf) raf = requestAnimationFrame(step);
    }

    cur = target = progress();
    layout();
    window.addEventListener("scroll", onScroll, { passive: true });
    if ("ResizeObserver" in window) new ResizeObserver(layout).observe(stage);
    else window.addEventListener("resize", layout);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(layout);
  })();

  // ---------- RSVP ----------
  var form = $("#rsvpForm");
  var thanks = $("#thanks");
  var cancelBtn = $("#cancelEdit");
  var formError = $("#formError");
  var adults = $("#adults");
  var LABELS = {
    days: "Дни",
    adults: "Взрослых",
    kids: "Дети",
    stay: "Где остановитесь",
    stayDays: "Дни в отеле",
    arrival: "Прилёт",
    food: "Питание",
    music: "Любимая музыка",
    song: "Песня для танцпола",
    wish: "Тёплые слова"
  };

  // The guest's link says how many seats they have; one seat means there is nothing to ask.
  adults.max = String(guest.seats);
  adults.defaultValue = String(guest.seats);
  $("#adultsHint").textContent = guest.seats > 1 ? "В приглашении мест: " + guest.seats : "";

  function attendingValue() {
    var checked = $('input[name="attending"]:checked', form);
    return checked ? checked.value : null;
  }

  function setError(field, on, text) {
    field.classList.toggle("has-error", on);
    var err = $(".field__error", field);
    if (!err) return;
    if (text) err.textContent = text;
    err.hidden = !on;
  }

  // data-show-if="name=value": shown only when that option is picked in an earlier question.
  function picked(name, value) {
    return $$('[name="' + name + '"]', form).some(function (input) { return input.checked && input.value === value; });
  }

  function updateVisibility() {
    var a = attendingValue();
    $$("[data-show]", form).forEach(function (el) {
      var when = el.getAttribute("data-show");
      var show = a !== null && (when === "always" || when === a);
      if (el.hasAttribute("data-seats") && guest.seats < 2) show = false;
      var cond = el.getAttribute("data-show-if");
      if (show && cond) {
        var eq = cond.indexOf("=");
        show = picked(cond.slice(0, eq), cond.slice(eq + 1));
      }
      el.hidden = !show;
    });
  }

  function clearErrors() {
    $$(".field.has-error", form).forEach(function (el) { setError(el, false); });
    formError.hidden = true;
  }

  function collect() {
    var data = { attending: attendingValue() === "yes", answers: {} };
    $$("[data-show]", form).forEach(function (field) {
      if (field.hidden) return;
      $$("input, textarea", field).forEach(function (input) {
        var name = input.name;
        if (!name) return;
        if (input.type === "checkbox") {
          if (input.checked) (data.answers[name] = data.answers[name] || []).push(input.value);
        } else if (input.type === "radio") {
          if (input.checked) data.answers[name] = input.value;
        } else if (input.value.trim()) {
          data.answers[name] = input.value.trim();
        }
      });
    });
    if (data.attending && guest.seats < 2) data.answers.adults = "1";
    return data;
  }

  // Returns the fields that block sending, with an error shown on each.
  function validate(data) {
    var bad = [];
    $$("[data-required]", form).forEach(function (field) {
      if (field.hidden) return;
      var name = field.getAttribute("data-required");
      if (name === "attending") return;
      var value = data.answers[name];
      if (name === "adults") {
        var n = Number(value);
        if (!value || !Number.isInteger(n) || n < 1 || n > guest.seats) {
          setError(field, true, guest.seats > 1 ? "Укажите число от 1 до " + guest.seats : "Укажите 1");
          bad.push(field);
        }
        return;
      }
      if (!value || (Array.isArray(value) && !value.length)) {
        setError(field, true);
        bad.push(field);
      }
    });
    return bad;
  }

  function fill(data) {
    form.reset();
    $('input[name="attending"][value="' + (data.attending ? "yes" : "no") + '"]', form).checked = true;
    Object.keys(data.answers).forEach(function (name) {
      var value = data.answers[name];
      $$('[name="' + name + '"]', form).forEach(function (input) {
        if (input.type === "checkbox") input.checked = value.indexOf(input.value) !== -1;
        else if (input.type === "radio") input.checked = input.value === value;
        else input.value = value;
      });
    });
    updateVisibility();
  }

  function showThanks(data) {
    form.hidden = true;
    thanks.hidden = false;
    $("#thanksText").textContent = data.attending
      ? "Спасибо! Мы очень ждём встречи с " + guest.with + "."
      : "Очень жаль! Будем скучать и обязательно поднимем бокал за " + guest.you + ".";
    var plural = guest.seats > 1 && Number(data.answers.adults || 1) > 1;
    $("#thanksAnswer").textContent = "Ваш ответ: " + (data.attending ? (plural ? "будем с вами" : "буду с вами") : "не получится");

    var summary = $("#thanksSummary");
    summary.innerHTML = "";
    Object.keys(LABELS).forEach(function (key) {
      var v = data.answers[key];
      if (v === undefined || (key === "adults" && guest.seats < 2)) return;
      var wrap = document.createElement("div");
      var dt = document.createElement("dt");
      var dd = document.createElement("dd");
      dt.textContent = LABELS[key];
      dd.textContent = Array.isArray(v) ? v.join(", ") : v;
      wrap.appendChild(dt);
      wrap.appendChild(dd);
      summary.appendChild(wrap);
    });
  }

  function showForm(editing) {
    thanks.hidden = true;
    form.hidden = false;
    cancelBtn.hidden = !editing;
    $('button[type="submit"]', form).textContent = editing ? "Сохранить изменения" : "Готово ❤️";
  }

  function scrollToForm() {
    $(".rsvp__card").scrollIntoView({ behavior: "smooth", block: "start" });
  }

  form.addEventListener("change", function (e) {
    if (e.target.type === "radio" || e.target.type === "checkbox") updateVisibility();
    var field = e.target.closest(".field");
    if (field && field.classList.contains("has-error")) setError(field, false);
    if (!$(".field.has-error", form)) formError.hidden = true;
  });

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    clearErrors();
    var attendingField = $('input[name="attending"]', form).closest(".field");
    if (!attendingValue()) {
      setError(attendingField, true);
      attendingField.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    var data = collect();
    var bad = validate(data);
    if (bad.length) {
      formError.hidden = false;
      bad[0].scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    data.savedAt = new Date().toISOString();
    storageSet(data);
    showThanks(data);
    scrollToForm();
    if (data.attending) confetti();
  });

  $("#editAnswer").addEventListener("click", function () {
    var saved = storageGet();
    if (saved) fill(saved);
    showForm(true);
  });
  cancelBtn.addEventListener("click", function () {
    clearErrors();
    var saved = storageGet();
    if (saved) showThanks(saved);
  });

  var existing = storageGet();
  if (existing) {
    fill(existing);
    showThanks(existing);
  } else {
    updateVisibility();
    showForm(false);
  }

  // ---------- Confetti ----------
  function confetti() {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    var host = $("#confetti");
    var colors = ["#EFDAD7", "#E4C7BE", "#BE9D69", "#FFFFFF", "#F6C4D6", "#5D4D49"];
    for (var n = 0; n < 70; n++) {
      var piece = document.createElement("i");
      piece.style.left = Math.random() * 100 + "vw";
      piece.style.setProperty("--c", colors[n % colors.length]);
      piece.style.setProperty("--x", (Math.random() * 30 - 15) + "vw");
      piece.style.setProperty("--r", (Math.random() * 720 - 360) + "deg");
      piece.style.setProperty("--t", (2.2 + Math.random() * 1.6) + "s");
      piece.style.setProperty("--delay", (Math.random() * 0.4) + "s");
      host.appendChild(piece);
    }
    setTimeout(function () { host.innerHTML = ""; }, 4500);
  }

  // ---------- Demo-only links ----------
  $$("[data-demo-link]").forEach(function (btn) {
    btn.addEventListener("click", function () { toast("В демо-версии эта ссылка отключена"); });
  });

  // ---------- Demo panel ----------
  var demoToggle = $("#demoToggle");
  var demoPanel = $("#demoPanel");
  var demoGuest = $("#demoGuest");
  Object.keys(GUESTS).forEach(function (key) {
    var o = document.createElement("option");
    o.value = key;
    o.textContent = GUESTS[key].label;
    demoGuest.appendChild(o);
  });
  demoGuest.value = guestKey;
  demoToggle.addEventListener("click", function () {
    var open = demoPanel.hidden;
    demoPanel.hidden = !open;
    demoToggle.setAttribute("aria-expanded", String(open));
  });
  demoGuest.addEventListener("change", function () {
    var url = new URL(location.href);
    url.searchParams.set("g", demoGuest.value);
    url.hash = "";
    location.href = url.toString();
  });
  $("#demoReset").addEventListener("click", function () {
    storageClear();
    form.reset();
    clearErrors();
    updateVisibility();
    showForm(false);
    toast("Ответ сброшен — можно заполнить анкету заново");
    scrollToForm();
  });
})();
