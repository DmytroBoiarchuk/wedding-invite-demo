// Demo wedding invitation. Everything runs in the browser; answers are kept in localStorage only.
(function () {
  "use strict";

  // In the real product each guest gets a secret link and these come from the server.
  var GUESTS = {
    "olya-seryozha": { label: "Оля и Серёжа (2 места)", greeting: "Дорогие Оля и Серёжа", to: "Оли и Серёжи", you: "вас", seats: 2, people: ["Оля", "Серёжа"] },
    "babushka-valya": { label: "Бабушка Валя (1 место)", greeting: "Дорогая бабушка Валя", to: "любимой бабушки Вали", you: "тебя", seats: 1 },
    "maksim": { label: "Максим (1 место, +1)", greeting: "Дорогой Максим", to: "Максима", you: "тебя", seats: 2, single: true, people: ["Максим", "Твоя пара (+1)"] },
    "family-ivanov": { label: "Семья Ивановых (4 места)", greeting: "Дорогие Ивановы", to: "семьи Ивановых", you: "вас", seats: 4, people: ["Иван", "Марина", "Саша", "Катя"] }
  };
  var DEFAULT_GUEST = "olya-seryozha";
  var WEDDING = { start: new Date(2027, 8, 11, 15, 0, 0), end: new Date(2027, 8, 11, 23, 59, 0) };

  var params = new URLSearchParams(location.search);
  // Messengers sometimes glue a ")" or "." to a copied link, so keep only the letters and dashes of the key
  var rawKey = (params.get("g") || "").toLowerCase().replace(/[^a-z-]/g, "");
  var guestKey = Object.prototype.hasOwnProperty.call(GUESTS, rawKey) ? rawKey : DEFAULT_GUEST;
  var guest = GUESTS[guestKey];
  var plural = guest.seats > 1 && !guest.single;
  var storeKey = "wedding-demo-rsvp:" + guestKey;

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
  $$("[data-to]").forEach(function (el) { el.textContent = guest.to; });
  $$("[data-you]").forEach(function (el) { el.textContent = guest.you; });
  if (plural) $$("[data-plural]").forEach(function (el) { el.textContent = el.getAttribute("data-plural"); });
  document.title = guest.greeting + " — приглашение на свадьбу Анны и Петра";

  // ---------- Envelope ----------
  var intro = $("#intro");
  var envelope = $("#envelope");
  var opened = false;

  function reveal() {
    document.body.classList.add("is-revealed");
  }
  function openEnvelope() {
    if (opened) return;
    opened = true;
    envelope.classList.add("is-open");
    var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    setTimeout(function () {
      intro.classList.add("is-gone");
      document.body.classList.remove("is-locked");
      reveal();
    }, reduce ? 50 : 1900);
    setTimeout(function () { intro.remove(); }, reduce ? 200 : 2800);
  }

  // Skip the envelope when landing on a section link or after a reload in the same tab.
  var seen = false;
  try { seen = sessionStorage.getItem("wedding-demo-opened") === guestKey; } catch (e) { /* ignore */ }
  if (seen || location.hash) {
    intro.remove();
    reveal();
  } else {
    document.body.classList.add("is-locked");
    // One handler for the whole envelope: a tap anywhere on it (or Enter on the seal button) opens it.
    envelope.addEventListener("click", function () {
      try { sessionStorage.setItem("wedding-demo-opened", guestKey); } catch (e) { /* ignore */ }
      openEnvelope();
    });
  }

  // ---------- Reveal on scroll ----------
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          io.unobserve(entry.target);
        }
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.12 });
    $$(".reveal").forEach(function (el) { io.observe(el); });
  } else {
    $$(".reveal").forEach(function (el) { el.classList.add("is-visible"); });
  }

  // ---------- Countdown ----------
  var cd = { d: $('[data-cd="d"]'), h: $('[data-cd="h"]'), m: $('[data-cd="m"]'), s: $('[data-cd="s"]') };
  function pad(n) { return n < 10 ? "0" + n : String(n); }
  function tick() {
    var diff = Math.max(0, WEDDING.start.getTime() - Date.now());
    var s = Math.floor(diff / 1000);
    cd.d.textContent = String(Math.floor(s / 86400));
    cd.h.textContent = pad(Math.floor((s % 86400) / 3600));
    cd.m.textContent = pad(Math.floor((s % 3600) / 60));
    cd.s.textContent = pad(s % 60);
  }
  tick();
  setInterval(tick, 1000);

  // ---------- Calendar ----------
  function stamp(d) {
    return d.getFullYear() + pad(d.getMonth() + 1) + pad(d.getDate()) + "T" + pad(d.getHours()) + pad(d.getMinutes()) + "00";
  }
  var calTitle = "Свадьба Анны и Петра";
  var calPlace = "Загородный клуб «Оливковая роща»";
  var calText = "Сбор гостей в 15:00. Дресс-код: природные оттенки.";
  $("#gcal").href =
    "https://calendar.google.com/calendar/render?action=TEMPLATE" +
    "&text=" + encodeURIComponent(calTitle) +
    "&dates=" + stamp(WEDDING.start) + "/" + stamp(WEDDING.end) +
    "&details=" + encodeURIComponent(calText) +
    "&location=" + encodeURIComponent(calPlace);
  $("#ics").addEventListener("click", function () {
    var ics = [
      "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//wedding-demo//RU", "CALSCALE:GREGORIAN",
      "BEGIN:VEVENT",
      "UID:anna-petr-20270911@wedding-demo",
      "DTSTAMP:" + new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, ""), // UTC, ends with Z
      "DTSTART:" + stamp(WEDDING.start),
      "DTEND:" + stamp(WEDDING.end),
      "SUMMARY:" + calTitle,
      "LOCATION:" + calPlace,
      "DESCRIPTION:" + calText,
      "END:VEVENT", "END:VCALENDAR"
    ].join("\r\n");
    var url = URL.createObjectURL(new Blob([ics], { type: "text/calendar;charset=utf-8" }));
    var a = document.createElement("a");
    a.href = url;
    a.download = "svadba-anna-petr.ics";
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
  });

  // ---------- RSVP ----------
  var form = $("#rsvpForm");
  var thanks = $("#thanks");
  var cancelBtn = $("#cancelEdit");
  var people = guest.people || [];
  var LABELS = {
    people: "Кто придёт",
    food: "Ограничения в еде",
    drinks: "Напитки",
    transfer: "Трансфер",
    song: "Песня для танцпола",
    stream: "Онлайн-трансляция",
    wish: "Пожелание"
  };

  // One checkbox per invited person. Everyone starts ticked (form.reset() returns to that); guests untick who can't come.
  var CHECK_SVG = '<svg viewBox="0 0 12 10" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M1 5l3.5 3.5L11 1"/></svg>';
  people.forEach(function (name) {
    var label = document.createElement("label");
    label.className = "person";
    var input = document.createElement("input");
    input.type = "checkbox";
    input.name = "people";
    input.value = name;
    input.defaultChecked = true;
    var box = document.createElement("span");
    box.className = "person__box";
    box.innerHTML = CHECK_SVG;
    var title = document.createElement("span");
    title.className = "person__name";
    title.textContent = name;
    var state = document.createElement("span");
    state.className = "person__state";
    state.setAttribute("aria-hidden", "true");
    label.appendChild(input);
    label.appendChild(box);
    label.appendChild(title);
    label.appendChild(state);
    $("#peopleList").appendChild(label);
  });

  function attendingValue() {
    var checked = $('input[name="attending"]:checked', form);
    return checked ? checked.value : null;
  }

  function updateVisibility() {
    var a = attendingValue();
    $$("[data-show]", form).forEach(function (el) {
      var when = el.getAttribute("data-show");
      var show = a !== null && (when === "always" || when === a);
      if (el.hasAttribute("data-seats") && !people.length) show = false;
      el.hidden = !show;
    });
    if (a) $("#err-attending").hidden = true;
  }

  function clearErrors() {
    $$(".field.has-error", form).forEach(function (el) {
      el.classList.remove("has-error");
      var err = $(".field__error", el);
      if (err) err.hidden = true;
    });
  }

  function collect() {
    var data = { attending: attendingValue() === "yes", answers: {} };
    $$("[data-show]", form).forEach(function (field) {
      if (field.hidden) return;
      $$("input, textarea, select", field).forEach(function (input) {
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
    return data;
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
    $("#thanksTitle").textContent = data.attending ? "Ура, до встречи!" : "Очень жаль!";
    $("#thanksText").textContent = data.attending
      ? "Спасибо, что ответили. Мы уже ждём " + guest.you + " в нашем оливковом саду."
      : "Спасибо, что предупредили. Будем скучать и обязательно поднимем бокал за " + guest.you + ".";
    var summary = $("#thanksSummary");
    summary.innerHTML = "";
    var rows = [["Ответ", data.attending ? (plural ? "придём" : "приду") : (plural ? "не сможем" : "не смогу")]];
    Object.keys(LABELS).forEach(function (key) {
      var v = data.answers[key];
      if (v === undefined) return;
      rows.push([LABELS[key], Array.isArray(v) ? v.join(", ") : v]);
      if (key === "people") {
        var absent = people.filter(function (name) { return v.indexOf(name) === -1; });
        if (absent.length) rows.push(["Не смогут", absent.join(", ")]);
      }
    });
    rows.forEach(function (row) {
      var wrap = document.createElement("div");
      var dt = document.createElement("dt");
      var dd = document.createElement("dd");
      dt.textContent = row[0];
      dd.textContent = row[1];
      wrap.appendChild(dt);
      wrap.appendChild(dd);
      summary.appendChild(wrap);
    });
  }

  function showForm(editing) {
    thanks.hidden = true;
    form.hidden = false;
    cancelBtn.hidden = !editing;
    $('button[type="submit"]', form).textContent = editing ? "Сохранить изменения" : "Отправить ответ";
  }

  function scrollToRsvp() {
    $("#rsvp").scrollIntoView({ behavior: "smooth", block: "start" });
  }

  form.addEventListener("change", function (e) {
    if (e.target.name === "attending") updateVisibility();
    var field = e.target.closest(".field");
    if (field && field.classList.contains("has-error")) {
      field.classList.remove("has-error");
      $(".field__error", field).hidden = true;
    }
  });

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    clearErrors();
    if (!attendingValue()) {
      $("#err-attending").hidden = false;
      return;
    }
    var data = collect();
    var missing = $$("[data-required]", form).filter(function (field) {
      return !field.hidden && !data.answers[field.getAttribute("data-required")];
    });
    if (missing.length) {
      missing.forEach(function (field) {
        field.classList.add("has-error");
        $(".field__error", field).hidden = false;
      });
      missing[0].scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    data.savedAt = new Date().toISOString();
    storageSet(data);
    showThanks(data);
    scrollToRsvp();
    if (data.attending) confetti();
  });

  $("#editAnswer").addEventListener("click", function () {
    var saved = storageGet();
    if (saved) fill(saved);
    showForm(true);
  });
  cancelBtn.addEventListener("click", function () {
    var saved = storageGet();
    if (saved) showThanks(saved);
  });

  // First-screen buttons: preselect the answer, open the form and scroll to it. Nothing is sent yet.
  $$("[data-choose]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var value = btn.getAttribute("data-choose");
      var saved = storageGet();
      if (saved) fill(saved);
      $('input[name="attending"][value="' + value + '"]', form).checked = true;
      updateVisibility();
      showForm(Boolean(saved));
      scrollToRsvp();
    });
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
    var colors = ["#8E2A2E", "#5F6B3F", "#A3AD84", "#D8C3A0", "#B4664A", "#F5F0E6"];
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
    updateVisibility();
    showForm(false);
    toast("Ответ сброшен — можно заполнить анкету заново");
    scrollToRsvp();
  });
})();
