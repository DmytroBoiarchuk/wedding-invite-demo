// Demo wedding invitation. Everything runs in the browser; answers are kept in localStorage only.
(function () {
  "use strict";

  // In the real product each guest gets a secret link and these come from the server.
  // to: "для …" on the envelope; you: "приглашаем …"; with: "встречи с …".
  var GUESTS = {
    "olya-seryozha": { label: "Оля и Серёжа (2 места)", greeting: "Дорогие Оля и Серёжа", to: "Оли и Серёжи", you: "вас", with: "вами", seats: 2, people: ["Оля", "Серёжа"] },
    "babushka-valya": { label: "Бабушка Валя (1 место)", greeting: "Дорогая бабушка Валя", to: "любимой бабушки Вали", you: "тебя", with: "тобой", seats: 1 },
    "maksim": { label: "Максим (1 место, +1)", greeting: "Дорогой Максим", to: "Максима", you: "тебя", with: "тобой", seats: 2, single: true, people: ["Максим", "Твоя пара (+1)"] },
    "family-ivanov": { label: "Семья Ивановых (4 места)", greeting: "Дорогие Ивановы", to: "семьи Ивановых", you: "вас", with: "вами", seats: 4, people: ["Иван", "Марина", "Саша", "Катя"] }
  };
  var DEFAULT_GUEST = "olya-seryozha";
  // Counts down to the wedding day, 23 September, midnight in Perast (UTC+2); the celebration lasts 22–24 September.
  var WEDDING = { start: new Date(Date.UTC(2027, 8, 22, 22, 0, 0)), firstDay: "20270922", dayAfterLast: "20270925" };

  var params = new URLSearchParams(location.search);
  // Messengers sometimes glue a ")" or "." to a copied link, so keep only the letters and dashes of the key
  var rawKey = (params.get("g") || "").toLowerCase().replace(/[^a-z-]/g, "");
  var guestKey = Object.prototype.hasOwnProperty.call(GUESTS, rawKey) ? rawKey : DEFAULT_GUEST;
  var guest = GUESTS[guestKey];
  var plural = guest.seats > 1 && !guest.single;
  var storeKey = "wedding-demo-rsvp-v2:" + guestKey; // v2: new questions
  var envelopeKey = "wedding-demo-envelope:" + guestKey;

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
  document.title = guest.greeting + " — приглашение на свадьбу Олеси и Андриса";

  // ---------- Envelope ----------
  // closed → (click) opening: CSS lifts the flap, slides the card out and shows the answer buttons.
  // open: already opened earlier in this tab, drawn in its final state without animation.
  var envRoot = $("#envRoot");
  var envelope = $("#envelope");
  var seal = $("#openEnvelope");
  var cue = $(".env-cue");

  function setEnvelope(state) {
    envRoot.setAttribute("data-state", state);
    envelope.setAttribute("data-state", state);
    seal.disabled = state !== "closed";
    cue.tabIndex = state === "closed" ? -1 : 0;
    // Nothing to scroll to until the envelope is opened.
    document.documentElement.classList.toggle("is-sealed", state === "closed");
  }
  // Older iPhones scroll the page with a finger even when it is overflow: hidden.
  document.addEventListener("touchmove", function (e) {
    if (envelopeState() === "closed" && e.touches.length === 1 && !e.target.closest(".demo")) e.preventDefault();
  }, { passive: false });
  function envelopeState() { return envelope.getAttribute("data-state"); }

  var seen = false;
  try { seen = sessionStorage.getItem(envelopeKey) === "1"; } catch (e) { /* ignore */ }
  setEnvelope(seen || location.hash ? "open" : "closed");

  // A tap anywhere on the envelope (or Enter on the seal button) opens it.
  envelope.addEventListener("click", function () {
    if (envelopeState() !== "closed") return;
    try { sessionStorage.setItem(envelopeKey, "1"); } catch (e) { /* ignore */ }
    setEnvelope("opening");
  });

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
  var calText = "22 — вечер встречи, 23 — свадьба, 24 — второй день.";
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

  // ---------- RSVP ----------
  var form = $("#rsvpForm");
  var thanks = $("#thanks");
  var cancelBtn = $("#cancelEdit");
  var formError = $("#formError");
  var attendingField = $('input[name="attending"]', form).closest(".field");
  var people = guest.people || [];
  var LABELS = {
    days: "Дни",
    kids: "Дети",
    stay: "Где остановитесь",
    stayDays: "Дни в отеле",
    arrival: "Прилёт",
    food: "Питание",
    music: "Любимая музыка",
    song: "Песня для танцпола",
    wish: "Тёплые слова"
  };

  // One bar per invited person. Everyone starts ticked (form.reset() returns to that); guests untick who can't come.
  people.forEach(function (name) {
    var label = document.createElement("label");
    label.className = "bar";
    var input = document.createElement("input");
    input.type = "checkbox";
    input.name = "people";
    input.value = name;
    input.defaultChecked = true;
    var tick = document.createElement("i");
    tick.className = "tick";
    var title = document.createElement("span");
    title.className = "person__name";
    title.textContent = name;
    var state = document.createElement("small");
    state.className = "person__state";
    state.setAttribute("aria-hidden", "true");
    label.appendChild(input);
    label.appendChild(tick);
    label.appendChild(title);
    label.appendChild(state);
    $("#peopleList").appendChild(label);
  });

  function attendingValue() {
    var checked = $('input[name="attending"]:checked', form);
    return checked ? checked.value : null;
  }

  function setError(field, on) {
    field.classList.toggle("has-error", on);
    var err = $(".field__error", field);
    if (err) err.hidden = !on;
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
      if (el.hasAttribute("data-seats") && !people.length) show = false;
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
    $("#thanksText").textContent = data.attending
      ? "Спасибо! Мы очень ждём встречи с " + guest.with + "."
      : "Очень жаль! Будем скучать и обязательно поднимем бокал за " + guest.you + ".";

    var going = data.answers.people || [];
    var answer = data.attending ? (plural ? "придём" : "приду") : (plural ? "не сможем прийти" : "не смогу прийти");
    if (data.attending && guest.seats > 1 && going.length) answer += " (" + going.length + " чел.)";
    $("#thanksAnswer").textContent = "Ваш ответ: " + answer;

    var rows = [];
    if (data.attending && going.length) {
      rows.push(["Придут", going.join(", ")]);
      var absent = people.filter(function (name) { return going.indexOf(name) === -1; });
      if (absent.length) rows.push(["Не смогут", absent.join(", ")]);
    }
    Object.keys(LABELS).forEach(function (key) {
      var v = data.answers[key];
      if (v === undefined) return;
      rows.push([LABELS[key], Array.isArray(v) ? v.join(", ") : v]);
    });
    var summary = $("#thanksSummary");
    summary.innerHTML = "";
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
    if (e.target.type === "radio" || e.target.type === "checkbox") updateVisibility();
    var field = e.target.closest(".field");
    if (field && field.classList.contains("has-error")) setError(field, false);
    if (!$(".field.has-error", form)) formError.hidden = true;
  });

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    clearErrors();
    if (!attendingValue()) {
      setError(attendingField, true);
      attendingField.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    var data = collect();
    var missing = $$("[data-required]", form).filter(function (field) {
      return !field.hidden && !data.answers[field.getAttribute("data-required")];
    });
    if (missing.length) {
      missing.forEach(function (field) { setError(field, true); });
      formError.hidden = false;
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
    clearErrors();
    var saved = storageGet();
    if (saved) showThanks(saved);
  });

  // Buttons on the opened envelope: preselect the answer, open the form and scroll to it. Nothing is sent yet.
  $$("[data-choose]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var value = btn.getAttribute("data-choose");
      var saved = storageGet();
      if (saved) fill(saved);
      clearErrors();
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
    var colors = ["#C5D0DA", "#F6C4D6", "#FBDFCB", "#A3AD84", "#FFFFFF", "#5D4D49"];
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
    scrollToRsvp();
  });
  $("#demoEnvelope").addEventListener("click", function () {
    try { sessionStorage.removeItem(envelopeKey); } catch (e) { /* ignore */ }
    window.scrollTo({ top: 0, behavior: "instant" });
    setEnvelope("closed");
  });
})();
