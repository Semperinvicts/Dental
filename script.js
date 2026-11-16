(function () {
  "use strict";
  var TZ = "Asia/Manila";
  var DAY_SHORT = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  var DAY_FULL = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  var MONTH_SHORT = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  var MONTH_FULL = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  var WEEK_SLOTS = ["10:00", "10:30", "11:00", "11:30", "12:00", "12:30", "13:00", "13:30", "14:00", "14:30"];
  var SAT_SLOTS = ["10:00", "10:30", "11:00", "11:30", "12:00"];

  var SERVICES = [
    { name: "Check-up and cleaning", img: "checkup.jpg",desc: "A full exam of your teeth and gums, scaling to remove plaque and tartar, and polishing. We look for cavities and gum problems early.", visit: "About 45 minutes", tip: "Tell us about any sensitivity or bleeding when you brush." },
    { name: "Fillings", img: "filling.jpg", desc: "Tooth-coloured fillings repair cavities and chipped teeth. The tooth is numbed first, then cleaned and rebuilt in one visit.", visit: "45 to 60 minutes", tip: "Avoid chewing on the treated side until the numbness wears off." },
    { name: "Tooth extraction", img: "tooth-extraction.jpeg", desc: "Removal of a tooth that is damaged, infected or crowded. We take an X-ray first and explain aftercare before you leave.", visit: "30 to 60 minutes", tip: "Tell us about blood thinners or other medicines you take." },
    { name: "Root canal", img: "root-canal.jpg", desc: "Treatment for a tooth with a deep infection or severe pain. The inside of the tooth is cleaned and sealed. It often takes more than one visit.", visit: "60 to 90 minutes per visit", tip: "If you have swelling or severe pain, say so in your request." },
    { name: "Braces and aligners", img: "braces.jpg", desc: "A consultation to check your bite, take photos and go through braces and aligner options, and what each involves.", visit: "About 30 minutes", tip: "Bring any earlier dental X-rays you have." },
    { name: "Teeth whitening", img: "teeth-whitening.jpg", desc: "Professional whitening lifts stains from coffee, tea and age. We check your teeth and gums first to make sure it suits you.", visit: "About 60 minutes", tip: "Whitening works on natural teeth. It does not change crowns or fillings." },
    { name: "Crowns and dentures", img: "crowns.jpg", desc: "Crowns protect a weakened tooth and dentures replace missing ones. We start with an exam and impressions, then fit them at later visits.", visit: "Planning visit of about 45 minutes", tip: "Fitting takes several visits, so book the planning visit first." },
    { name: "Children’s dentistry", img: "children-dentistry.jpg", desc: "Gentle check-ups, cleanings and fluoride for children, with advice on brushing and diet. Short visits help children feel at ease.", visit: "About 30 minutes", tip: "A parent can stay with the child throughout." }
  ];
  var EXTRA_REASONS = ["Tooth pain or emergency", "Not sure, I need advice", "Something else"];
  var reduceQuery = window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : { matches: false };
  function $(id) { return document.getElementById(id); }
  function pad(n) { return String(n).padStart(2, "0"); }

  /* ---------- Dates in Manila time ---------- */
  function manilaNow() {
    var parts = new Intl.DateTimeFormat("en-US", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(new Date());
    var o = {};
    parts.forEach(function (p) { o[p.type] = p.value; });
    return { y: +o.year, m: +o.month, d: +o.day, h: +o.hour, mi: +o.minute };
  }
  function addDays(date, n) { return new Date(date.getTime() + n * 86400000); }
  function ymd(date) { return date.toISOString().slice(0, 10); }
  function fromYmd(s) { return new Date(s + "T00:00:00Z"); }
  function fmtTime(t) {
    var p = t.split(":"), h = +p[0], m = +p[1];
    return (h % 12 || 12) + ":" + pad(m) + " " + (h >= 12 ? "PM" : "AM");
  }
  function fmtMin(min) { return fmtTime(pad(Math.floor(min / 60)) + ":" + pad(min % 60)); }
  function slotsFor(dateStr) { return fromYmd(dateStr).getUTCDay() === 6 ? SAT_SLOTS : WEEK_SLOTS; }
  function longDate(dateStr) {
    var d = fromYmd(dateStr);
    return DAY_FULL[d.getUTCDay()] + " " + d.getUTCDate() + " " + MONTH_FULL[d.getUTCMonth()] + " " + d.getUTCFullYear();
  }
  function shortDate(dateStr) {
    var d = fromYmd(dateStr);
    return DAY_SHORT[d.getUTCDay()] + " " + d.getUTCDate() + " " + MONTH_SHORT[d.getUTCMonth()];
  }

  var now = manilaNow();
  var today = new Date(Date.UTC(now.y, now.m - 1, now.d));
  var tomorrow = ymd(addDays(today, 1));

  function openDays(count) {
    var out = [], i = 1;
    while (out.length < count) {
      var d = addDays(today, i++);
      if (d.getUTCDay() !== 0) out.push(ymd(d));
    }
    return out;
  }

  /* ---------- Hero time picker ---------- */
  var days = openDays(6);
  var activeDay = days[0];
  var chosen = null;
  var daysEl = $("days"), timesEl = $("times"), pickBtn = $("pickBook");

  function renderDays() {
    daysEl.innerHTML = "";
    days.forEach(function (ds) {
      var d = fromYmd(ds);
      var b = document.createElement("button");
      b.type = "button";
      b.className = "day";
      b.setAttribute("aria-pressed", ds === activeDay ? "true" : "false");
      b.setAttribute("aria-label", DAY_FULL[d.getUTCDay()] + " " + d.getUTCDate() + " " + MONTH_FULL[d.getUTCMonth()]);
      b.innerHTML = '<span class="dn">' + DAY_SHORT[d.getUTCDay()] + '</span><span class="dd">' + d.getUTCDate() + "</span>";
      b.addEventListener("click", function () {
        activeDay = ds;
        renderDays();
        renderTimes(true);
        /* the buttons were rebuilt, so put keyboard focus back on the chosen day */
        var cur = daysEl.querySelector('[aria-pressed="true"]');
        if (cur) cur.focus({ preventScroll: true });
        announcePick("Showing times for " + longDate(ds) + ".");
      });
      daysEl.appendChild(b);
    });
  }
  function renderTimes(animate, first, popTime) {
    timesEl.classList.toggle("enter", !!animate);
    timesEl.classList.toggle("first", !!first);
    timesEl.innerHTML = "";
    slotsFor(activeDay).forEach(function (t, i) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "slot";
      b.style.setProperty("--i", i);
      b.textContent = fmtTime(t);
      b.setAttribute("aria-pressed", chosen && chosen.date === activeDay && chosen.time === t ? "true" : "false");
      if (popTime === t) b.classList.add("pop");
      b.addEventListener("click", function () {
        chosen = { date: activeDay, time: t };
        renderTimes(false, false, t);
        updatePickBtn(true);
        var cur = timesEl.querySelector('[aria-pressed="true"]');
        if (cur) cur.focus({ preventScroll: true });
        announcePick("Selected " + longDate(activeDay) + " at " + fmtTime(t) + ".");
      });
      timesEl.appendChild(b);
    });
  }
  function updatePickBtn(bump) {
    if (chosen) {
      pickBtn.disabled = false;
      pickBtn.textContent = "Book " + fmtTime(chosen.time) + ", " + shortDate(chosen.date);
      if (bump) {
        pickBtn.classList.remove("bump");
        void pickBtn.offsetWidth;
        pickBtn.classList.add("bump");
      }
    } else {
      pickBtn.disabled = true;
      pickBtn.textContent = "Choose a time";
    }
  }
  function announcePick(msg) { $("pickLive").textContent = msg; }
  function goToForm(focusName) {
    $("book").scrollIntoView({ behavior: reduceQuery.matches ? "auto" : "smooth", block: "start" });
    if (focusName) setTimeout(function () { $("last_name").focus({ preventScroll: true }); }, reduceQuery.matches ? 0 : 450);
  }
  pickBtn.addEventListener("click", function () {
    if (!chosen) return;
    dateEl.value = chosen.date;
    buildTimeOptions(chosen.date);
    timeEl.value = chosen.time;
    check("date");
    check("time");
    showPrefill("Your day and time are filled in: " + shortDate(chosen.date) + " at " + fmtTime(chosen.time) + ". You can change them below.");
    goToForm(true);
  });

  /* ---------- Services: tabs ---------- */
  var tabsEl = $("tabs"), detailEl = $("detail");
  var activeSvc = 0;

  function renderTabs() {
    tabsEl.innerHTML = "";
    SERVICES.forEach(function (s, i) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "tab";
      b.id = "tab-" + i;
      b.setAttribute("role", "tab");
      b.setAttribute("aria-controls", "detail");
      b.setAttribute("aria-selected", i === activeSvc ? "true" : "false");
      b.tabIndex = i === activeSvc ? 0 : -1;
      b.textContent = s.name;
      b.addEventListener("click", function () { selectSvc(i, false); });
      b.addEventListener("keydown", function (e) {
        var n = SERVICES.length, next = null;
        if (e.key === "ArrowDown" || e.key === "ArrowRight") next = (i + 1) % n;
        else if (e.key === "ArrowUp" || e.key === "ArrowLeft") next = (i - 1 + n) % n;
        else if (e.key === "Home") next = 0;
        else if (e.key === "End") next = n - 1;
        if (next !== null) { e.preventDefault(); selectSvc(next, true); }
      });
      tabsEl.appendChild(b);
    });
  }
  function renderDetail() {
    var s = SERVICES[activeSvc];
    detailEl.setAttribute("aria-labelledby", "tab-" + activeSvc);
    detailEl.classList.remove("fade");
    void detailEl.offsetWidth;
    detailEl.classList.add("fade");
    detailEl.innerHTML =
      '<div class="detail-grid">' +
        '<figure class="detail-photo">' +
          '<img src="images/' + s.img + '" alt="' + s.name + '" loading="lazy">' +
        '</figure>' +
        '<div class="detail-content">' +
          '<h3>' + s.name + '</h3>' +
          '<p class="desc">' + s.desc + '</p>' +
          '<dl class="facts"><div><dt>Usual visit</dt><dd>' + s.visit + '</dd></div><div><dt>Good to know</dt><dd>' + s.tip + '</dd></div></dl>' +
          '<button class="btn" type="button" id="svcBook">Book a visit</button>' +
        '</div>' +
      '</div>';

    var fig = detailEl.querySelector(".detail-photo");
    var img = fig.querySelector("img");
    img.addEventListener("error", function() {
      fig.classList.add("missing");
    });
    if (img.complete && img.naturalWidth === 0) {
      fig.classList.add("missing");
    }

    $("svcBook").addEventListener("click", function () {
      reasonEl.value = s.name;
      check("reason");
      showPrefill("The reason for your visit is set to " + s.name + ". You can change it below.");
      goToForm(true);
    });
  }

  function paintTabs() {
    Array.prototype.forEach.call(tabsEl.children, function (b, i) {
      b.setAttribute("aria-selected", i === activeSvc ? "true" : "false");
      b.tabIndex = i === activeSvc ? 0 : -1;
    });
  }
  function updateTabFade() {
    var max = tabsEl.scrollWidth - tabsEl.clientWidth;
    var on = max > 2 && getComputedStyle(tabsEl).flexDirection === "row";
    if (on && tabsEl.scrollLeft > 2) tabsEl.setAttribute("data-more-start", ""); else tabsEl.removeAttribute("data-more-start");
    if (on && tabsEl.scrollLeft < max - 2) tabsEl.setAttribute("data-more-end", ""); else tabsEl.removeAttribute("data-more-end");
  }
  function keepTabInView(i) {
    var b = tabsEl.children[i];
    if (!b || getComputedStyle(tabsEl).flexDirection !== "row") return;
    var target = b.offsetLeft - (tabsEl.clientWidth - b.offsetWidth) / 2;
    if (tabsEl.scrollTo) tabsEl.scrollTo({ left: Math.max(0, target), behavior: reduceQuery.matches ? "auto" : "smooth" });
    else tabsEl.scrollLeft = Math.max(0, target);
  }
  tabsEl.addEventListener("scroll", updateTabFade, { passive: true });
  window.addEventListener("resize", updateTabFade);

  function selectSvc(i, focus) {
    activeSvc = i;
    paintTabs();
    renderDetail();
    if (focus) $("tab-" + i).focus({ preventScroll: true });
    keepTabInView(i);
  }

  /* ---------- Booking form ---------- */
  var form = $("form"), lastEl = $("last_name"), firstEl = $("first_name"), middleEl = $("middle_name"), phoneEl = $("phone"), emailEl = $("email"), reasonEl = $("reason"), dateEl = $("date"), timeEl = $("time"), notesEl = $("notes"), consentEl = $("consent");
  var FIELDS = ["last_name", "first_name", "middle_name", "phone", "email", "reason", "date", "time", "notes", "consent"];
  var NOTES_MAX = 1000;
  var EMAIL_OK = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  var DATE_HINT = "Monday to Saturday. Closed on Sundays.";
  var CALL_TEL = "+639285069896", CALL_TEXT = "+63 928 506 9896";
  var SERVER_FIELD = { consent_required: "consent", invalid_first_name: "first_name", invalid_last_name: "last_name", invalid_middle_name: "middle_name", invalid_phone: "phone", invalid_email: "email", invalid_reason: "reason", notes_too_long: "notes", invalid_time: "time", date_too_soon: "date" };
  var DOMAIN_FIX = { "gmial.com": "gmail.com", "gmai.com": "gmail.com", "gamil.com": "gmail.com", "gmail.con": "gmail.com", "gmail.cmo": "gmail.com", "yaho.com": "yahoo.com", "yahooo.com": "yahoo.com", "yahoo.con": "yahoo.com", "hotmial.com": "hotmail.com", "hotmail.con": "hotmail.com", "outlok.com": "outlook.com", "outlook.con": "outlook.com" };
  var typed = {};          
  var lastCountStep = -1;

  function buildReasons() {
    reasonEl.innerHTML = '<option value="">Choose a reason</option>';
    SERVICES.map(function (s) { return s.name; }).concat(EXTRA_REASONS).forEach(function (r) {
      var o = document.createElement("option");
      o.value = r; o.textContent = r;
      reasonEl.appendChild(o);
    });
  }
  function buildTimeOptions(dateStr) {
    var keep = timeEl.value;
    timeEl.innerHTML = "";
    if (!dateStr || fromYmd(dateStr).getUTCDay() === 0) {
      timeEl.disabled = true;
      timeEl.innerHTML = '<option value="">Choose a date first</option>';
      return;
    }
    timeEl.disabled = false;
    var first = document.createElement("option");
    first.value = ""; first.textContent = "Choose a time";
    timeEl.appendChild(first);
    slotsFor(dateStr).forEach(function (t) {
      var o = document.createElement("option");
      o.value = t; o.textContent = fmtTime(t);
      timeEl.appendChild(o);
    });
    if (keep && slotsFor(dateStr).indexOf(keep) !== -1) timeEl.value = keep;
  }
  function setError(key, msg) {
    var p = $(key + "-err");
    if (!p) return;
    p.textContent = msg;
    var input = $(key);
    if (input) { if (msg) input.setAttribute("aria-invalid", "true"); else input.removeAttribute("aria-invalid"); }
  }
  function setValid(key, on) {
    var el = $(key), field = el && el.closest ? el.closest(".field") : null;
    if (field) field.classList.toggle("is-valid", !!on);
  }
  function fmtPhone(e164) { return "+63 " + e164.slice(3, 6) + " " + e164.slice(6, 9) + " " + e164.slice(9); }
  function hoursFor(dateStr) { var w = windows(fromYmd(dateStr).getUTCDay())[0]; return w ? fmtMin(w[0]) + " to " + fmtMin(w[1]) : ""; }
  function emailSuggestion() {
    var v = emailEl.value.trim(), at = v.lastIndexOf("@");
    if (at < 1 || !EMAIL_OK.test(v)) return "";
    var fix = DOMAIN_FIX[v.slice(at + 1).toLowerCase()];
    return fix ? v.slice(0, at + 1) + fix : "";
  }

  function normalizePhone(raw) {
    var d = String(raw).replace(/\D/g, "");
    if (/^63\d{10}$/.test(d)) return "+" + d;
    if (/^0\d{10}$/.test(d)) return "+63" + d.slice(1);
    if (/^9\d{9}$/.test(d)) return "+63" + d;
    return null;
  }
  function cleanName(s) { return String(s).replace(/\s+/g, " ").trim(); }
  var NAME_OK = /^[\p{L}\p{M}][\p{L}\p{M}\s.'\u2019-]*$/u;
  function displayName(p) { return [p.first_name, p.middle_name, p.last_name].filter(Boolean).join(" "); }
  function collectBooking() {
    return {
      last_name: cleanName(lastEl.value),
      first_name: cleanName(firstEl.value),
      middle_name: cleanName(middleEl.value) || null,
      phone_e164: normalizePhone(phoneEl.value),
      email: emailEl.value.trim() || null,
      reason: reasonEl.value,
      notes: notesEl.value.trim() || null,
      requested_start: dateEl.value + "T" + timeEl.value + ":00+08:00",
      consent_given: consentEl.checked
    };
  }
  function fieldErr(k) {
    var v;
    switch (k) {
      case "last_name":
      case "first_name":
        v = cleanName($(k).value);
        if (!v) return "Enter your " + (k === "last_name" ? "last" : "first") + " name.";
        if (!NAME_OK.test(v)) return "Use letters only. Spaces, periods, hyphens and apostrophes are fine.";
        return "";
      case "middle_name":
        v = cleanName(middleEl.value);
        return v && !NAME_OK.test(v) ? "Use letters only, or leave this blank." : "";
      case "phone":
        if (normalizePhone(phoneEl.value)) return "";
        return phoneEl.value.replace(/\D/g, "") ? "That does not look like a Philippine mobile number. Try 0917 123 4567." : "Enter your mobile number, like 0917 123 4567.";
      case "email":
        v = emailEl.value.trim();
        return v && !EMAIL_OK.test(v) ? "Check the email address. It should look like name@example.com." : "";
      case "reason":
        return reasonEl.value ? "" : "Choose a reason for your visit.";
      case "date":
        if (!dateEl.value) return "Choose a date.";
        if (dateEl.value < tomorrow) return "Choose a date from tomorrow onward.";
        if (fromYmd(dateEl.value).getUTCDay() === 0) return "The clinic is closed on Sundays. Choose Monday to Saturday.";
        return "";
      case "time":
        return timeEl.value ? "" : "Choose a time.";
      case "consent":
        return consentEl.checked ? "" : "Tick the box to continue.";
    }
    return "";
  }
  function isEmpty(k) { var el = $(k); return k === "consent" ? !el.checked : !String(el.value).trim(); }
  function help(k) {
    var p, n, fix;
    if (k === "phone") {
      p = $("phone-hint");
      n = normalizePhone(phoneEl.value);
      p.textContent = n ? "We will use " + fmtPhone(n) + "." : "";
      p.classList.toggle("ok", !!n);
    } else if (k === "email") {
      p = $("email-hint");
      p.textContent = "";
      fix = emailSuggestion();
      if (fix) {
        p.appendChild(document.createTextNode("Did you mean "));
        var strong = document.createElement("strong"); strong.textContent = fix;
        p.appendChild(strong);
        p.appendChild(document.createTextNode("? "));
        var use = document.createElement("button"); use.type = "button"; use.textContent = "Use it";
        use.addEventListener("click", function () { emailEl.value = fix; check("email"); emailEl.focus(); });
        p.appendChild(use);
      }
    } else if (k === "date") {
      p = $("date-hint");
      var ok = dateEl.value && !fieldErr("date");
      p.textContent = ok ? longDate(dateEl.value) + ": open " + hoursFor(dateEl.value) + "." : DATE_HINT;
      p.classList.toggle("ok", !!ok);
    }
  }
  function check(k) {
    var msg = fieldErr(k);
    setError(k, msg);
    setValid(k, !msg && k !== "consent" && k !== "notes" && !isEmpty(k) && !(k === "email" && emailSuggestion()));
    help(k);
    return msg;
  }
  function updateCount() {
    var n = notesEl.value.length, left = NOTES_MAX - n;
    $("notes-count").textContent = n + " / " + NOTES_MAX;
    $("notes-count").classList.toggle("warn", left <= 100);
    var step = left <= 0 ? 0 : left <= 20 ? 20 : left <= 50 ? 50 : left <= 100 ? 100 : -1;
    if (step !== lastCountStep) {
      lastCountStep = step;
      $("notes-left").textContent = step < 0 ? "" : step === 0 ? "Character limit reached." : left + " characters left.";
    }
  }
  function validate() {
    var errs = {};
    FIELDS.forEach(function (k) { var m = fieldErr(k); if (m) errs[k] = m; });
    return errs;
  }

  function showPrefill(msg) { var p = $("prefill"); p.textContent = msg; p.hidden = false; }
  function hidePrefill() { $("prefill").hidden = true; }
  function clearFeedback() {
    typed = {};
    FIELDS.forEach(function (k) { setError(k, ""); setValid(k, false); });
    $("phone-hint").textContent = ""; $("phone-hint").classList.remove("ok");
    $("email-hint").textContent = "";
    help("date");
    updateCount();
    $("form-err").textContent = "";
    hidePrefill();
  }

  dateEl.min = tomorrow;
  buildReasons();
  buildTimeOptions("");
  updateCount();
  dateEl.addEventListener("change", function () {
    buildTimeOptions(dateEl.value);
    setError("time", "");
    if (timeEl.value) check("time"); else setValid("time", false);
  });
  [dateEl, timeEl, reasonEl].forEach(function (el) { el.addEventListener("change", hidePrefill); });

  FIELDS.forEach(function (k) {
    var el = $(k);
    var isChoice = el.tagName === "SELECT" || el.type === "checkbox" || el.type === "date";
    el.addEventListener("input", function () {
      $("form-err").textContent = "";
      typed[k] = true;
      if (k === "notes") updateCount();
      if (isChoice) return;
      if (el.getAttribute("aria-invalid") === "true") check(k);    
      else { setValid(k, false); help(k); }                        
    });
    el.addEventListener("change", function () { typed[k] = true; if (isChoice) check(k); });
    el.addEventListener("blur", function () { if (typed[k] && k !== "notes") check(k); });
  });

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var formErr = $("form-err");
    formErr.textContent = "";
    var bad = [];
    FIELDS.forEach(function (k) { typed[k] = true; if (check(k)) bad.push(k); });
    if (bad.length) {
      formErr.textContent = bad.length === 1 ? "Please fix the field marked below." : "Please fix the " + bad.length + " fields marked below.";
      $(bad[0]).focus();
      return;
    }

    var payload = collectBooking();
    var btn = $("submit");
    function busy(on) {
      btn.disabled = on;
      btn.classList.toggle("is-busy", on);
      btn.textContent = on ? "Sending request" : "Request appointment";
      form.setAttribute("aria-busy", on ? "true" : "false");
      $("form-status").textContent = on ? "Sending your request." : "";
    }
    function finish(sent) { busy(false); showDone(payload, sent); }
    function showSendError(msg, callUs) {
      formErr.textContent = msg;
      if (callUs) {
        formErr.appendChild(document.createTextNode(" Or call us on "));
        var a = document.createElement("a"); a.href = "tel:" + CALL_TEL; a.textContent = CALL_TEXT;
        formErr.appendChild(a);
        formErr.appendChild(document.createTextNode("."));
      }
    }

    if (!window.ClinicAPI || !window.ClinicAPI.isConfigured()) { finish(false); return; }
    if (navigator.onLine === false) { showSendError("You look offline. Reconnect and try again. Your details are still here.", true); return; }

    busy(true);
    window.ClinicAPI.submitBooking(payload)
      .then(function () { finish(true); })
      .catch(function (err) {
        busy(false);
        var key = err && err.body && err.body.message;
        var field = SERVER_FIELD[key];
        if (field && err.userMessage) {  
          setValid(field, false);
          setError(field, err.userMessage);
          formErr.textContent = "Please fix the field marked below.";
          $(field).focus();
        } else if (err && err.userMessage) {
          showSendError(err.userMessage, true);
        } else {
          showSendError("We could not send your request. Your details are still here, so you can try again.", true);
        }
      });
  });

  function showDone(p, sent) {
    var list = $("done-list");
    list.innerHTML = "";
    [["Name", displayName(p)], ["Time requested", longDate(p.requested_start.slice(0, 10)) + ", " + fmtTime(p.requested_start.slice(11, 16))], ["Reason", p.reason], ["Mobile", p.phone_e164]].forEach(function (row) {
      var wrap = document.createElement("div");
      var dt = document.createElement("dt"); dt.textContent = row[0];
      var dd = document.createElement("dd"); dd.textContent = row[1];
      wrap.appendChild(dt); wrap.appendChild(dd);
      list.appendChild(wrap);
    });
    $("done-preview").hidden = sent;
    hidePrefill();
    form.hidden = true;
    $("done").hidden = false;
    $("done-h").focus();
  }
  $("again").addEventListener("click", function () {
    form.reset();
    buildTimeOptions("");
    clearFeedback();
    $("done").hidden = true;
    form.hidden = false;
    lastEl.focus();
  });

  function windows(dow) {
    if (dow === 0) return [];
    if (dow === 6) return [[600, 720]];   
    return [[600, 870]];   
  }
  function statusText() {
    var n = manilaNow();
    var base = new Date(Date.UTC(n.y, n.m - 1, n.d));
    var nowMin = n.h * 60 + n.mi;
    var tw = windows(base.getUTCDay());
    for (var i = 0; i < tw.length; i++) {
      if (nowMin >= tw[i][0] && nowMin < tw[i][1]) return "Open now until " + fmtMin(tw[i][1]) + ".";
    }
    for (var off = 0; off < 8; off++) {
      var day = addDays(base, off);
      var ws = windows(day.getUTCDay());
      for (var j = 0; j < ws.length; j++) {
        if (off > 0 || ws[j][0] > nowMin) {
          var when = off === 0 ? "today" : off === 1 ? "tomorrow" : DAY_FULL[day.getUTCDay()];
          return "Closed now. Opens " + when + " at " + fmtMin(ws[j][0]) + ".";
        }
      }
    }
    return "See the hours below.";
  }

  (function () {
    var slides = Array.prototype.slice.call(document.querySelectorAll("#stage .slide"));
    if (!slides.length) return;
    var dotsEl = $("dots"), live = $("showLive"), stage = $("stage");
    var current = 0, startX = null, startY = null, leaveTimer = null;
    slides.forEach(function (slide) {
      var fig = slide.querySelector(".photo");
      var img = fig.querySelector("img");
      function missing() { fig.classList.add("missing"); }
      img.addEventListener("error", missing);
      if (img.complete && img.naturalWidth === 0 && img.getAttribute("src")) missing();
    });

    slides.forEach(function (slide, i) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "dot";
      b.setAttribute("aria-label", "Show " + slide.querySelector("h3").textContent);
      b.addEventListener("click", function () { go(i, true, i > current ? "next" : "prev"); });
      dotsEl.appendChild(b);
    });

    function go(i, announce, dir) {
      var previous = current;
      current = (i + slides.length) % slides.length;
      slides.forEach(function (slide) { slide.classList.remove("is-leaving"); });
      if (dir) stage.setAttribute("data-dir", dir);
      if (dir && previous !== current) {
        slides[previous].classList.add("is-leaving");
        clearTimeout(leaveTimer);
        leaveTimer = setTimeout(function () { slides[previous].classList.remove("is-leaving"); }, 320);
      }
      slides.forEach(function (slide, k) { slide.classList.toggle("is-active", k === current); });
      Array.prototype.forEach.call(dotsEl.children, function (dot, k) {
        if (k === current) dot.setAttribute("aria-current", "true"); else dot.removeAttribute("aria-current");
      });
      if (announce) {
        live.textContent = slides[current].querySelector("h3").textContent + ", photo " + (current + 1) + " of " + slides.length;
      }
    }

    $("showPrev").addEventListener("click", function () { go(current - 1, true, "prev"); });
    $("showNext").addEventListener("click", function () { go(current + 1, true, "next"); });
    $("show").addEventListener("keydown", function (e) {
      if (e.key === "ArrowLeft") { e.preventDefault(); go(current - 1, true, "prev"); }
      else if (e.key === "ArrowRight") { e.preventDefault(); go(current + 1, true, "next"); }
    });

    stage.addEventListener("pointerdown", function (e) { startX = e.clientX; startY = e.clientY; });
    stage.addEventListener("pointerup", function (e) {
      if (startX === null) return;
      var dx = e.clientX - startX, dy = e.clientY - startY;
      startX = startY = null;
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) go(current + (dx < 0 ? 1 : -1), true, dx < 0 ? "next" : "prev");
    });
    stage.addEventListener("pointercancel", function () { startX = startY = null; });

    go(0, false);
  })();

  (function () {
    var blocks = document.querySelectorAll(".reveal");
    if (!("IntersectionObserver" in window)) {
      Array.prototype.forEach.call(blocks, function (el) { el.classList.add("in"); });
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("in");
          io.unobserve(entry.target);
        }
      });
    }, { rootMargin: "0px 0px -10% 0px", threshold: 0.08 });
    Array.prototype.forEach.call(blocks, function (el) { io.observe(el); });
  })();

  (function () {
    var bar = $("bar"), book = $("book");
    if (!bar || !book || !("IntersectionObserver" in window)) return;
    new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) { bar.classList.toggle("is-away", entry.isIntersecting); });
    }, { threshold: 0.05 }).observe(book);
  })();

  (function () {
    var root = document.documentElement;
    var buttons = document.querySelectorAll(".theme-toggle");
    var meta = document.querySelector('meta[name="theme-color"]');
    var mq = window.matchMedia ? window.matchMedia("(prefers-color-scheme: dark)") : null;
    function saved() { try { var t = localStorage.getItem("theme"); return t === "dark" || t === "light" ? t : null; } catch (e) { return null; } }
    function apply(theme) {
      root.setAttribute("data-theme", theme);
      if (meta) meta.setAttribute("content", theme === "dark" ? "#141020" : "#FFFFFF");
      /* the label names what a tap will do */
      Array.prototype.forEach.call(buttons, function (b) { b.setAttribute("aria-label", theme === "dark" ? "Switch to light mode" : "Switch to dark mode"); });
    }
    Array.prototype.forEach.call(buttons, function (b) {
      b.addEventListener("click", function () {
        var next = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
        apply(next);
        try { localStorage.setItem("theme", next); } catch (e) {}
      });
    });
    if (mq) {
      var onSystem = function (e) { if (!saved()) apply(e.matches ? "dark" : "light"); };
      if (mq.addEventListener) mq.addEventListener("change", onSystem); else if (mq.addListener) mq.addListener(onSystem);
    }
    apply(root.getAttribute("data-theme") === "dark" ? "dark" : "light");
  })();

  (function () {
    var STEPS = [
      { target: "days", title: "Pick a day", body: "These are the next days we are open. The clinic is closed on Sundays." },
      { target: "times", title: "Pick a time", body: "Choose the time that suits you. The dentist confirms it afterwards." },
      { target: "pickBook", title: "Go to the form", body: "This button lights up once you pick a time. It takes you to a short form with your day and time already filled in." }
    ];
    var KEY = "tourSeen";
    var root = null, spot = null, card = null, elStep, elTitle, elBody, btnBack, btnNext, btnSkip;
    var idx = 0, opener = null, raf = 0, autoTimer = 0;

    function seen() { try { return localStorage.getItem(KEY) === "1"; } catch (e) { return false; } }
    function remember() { try { localStorage.setItem(KEY, "1"); } catch (e) {} }

    function build() {
      root = document.createElement("div");
      root.className = "tour";
      root.setAttribute("role", "dialog");
      root.setAttribute("aria-modal", "true");
      root.setAttribute("aria-labelledby", "tour-title");
      root.setAttribute("aria-describedby", "tour-body");
      root.innerHTML =
        '<div class="tour-spot" aria-hidden="true"></div>' +
        '<div class="tour-card" tabindex="-1">' +
          '<div aria-live="polite">' +
            '<p class="tour-step"></p>' +
            '<h3 id="tour-title"></h3>' +
            '<p class="tour-body" id="tour-body"></p>' +
          '</div>' +
          '<div class="tour-foot">' +
            '<button type="button" class="tour-skip">Skip tour</button>' +
            '<span class="tour-nav"><button type="button" class="tour-back">Back</button><button type="button" class="btn tour-next">Next</button></span>' +
          '</div>' +
        '</div>';
      spot = root.querySelector(".tour-spot");
      card = root.querySelector(".tour-card");
      elStep = root.querySelector(".tour-step");
      elTitle = root.querySelector("h3");
      elBody = root.querySelector(".tour-body");
      btnBack = root.querySelector(".tour-back");
      btnNext = root.querySelector(".tour-next");
      btnSkip = root.querySelector(".tour-skip");
      btnSkip.addEventListener("click", function () { close(); });
      btnBack.addEventListener("click", function () { show(idx - 1); });
      btnNext.addEventListener("click", function () { if (idx === STEPS.length - 1) close(); else show(idx + 1); });
      root.addEventListener("keydown", onKey);
      document.body.appendChild(root);
    }

    function place() {
      if (!root) return;
      var el = $(STEPS[idx].target);
      if (!el) return;
      var r = el.getBoundingClientRect(), pad = 8, gap = 14, m = 12;
      spot.style.left = (r.left - pad) + "px";
      spot.style.top = (r.top - pad) + "px";
      spot.style.width = (r.width + pad * 2) + "px";
      spot.style.height = (r.height + pad * 2) + "px";
      var vw = window.innerWidth, vh = window.innerHeight, cw = card.offsetWidth, ch = card.offsetHeight;
      var below = vh - (r.bottom + pad) - m, above = r.top - pad - m, top;
      if (below >= ch + gap) top = r.bottom + pad + gap;
      else if (above >= ch + gap) top = r.top - pad - gap - ch;
      else top = Math.max(m, vh - ch - m);                    
      card.style.top = top + "px";
      card.style.left = Math.min(Math.max(m, r.left + r.width / 2 - cw / 2), Math.max(m, vw - cw - m)) + "px";
    }
    function schedulePlace() { if (!raf) raf = requestAnimationFrame(function () { raf = 0; place(); }); }

    function show(i) {
      idx = Math.max(0, Math.min(STEPS.length - 1, i));
      var step = STEPS[idx], el = $(step.target);
      try { el.scrollIntoView({ block: "center", behavior: "instant" }); } catch (e) { el.scrollIntoView(); }
      elStep.textContent = "Step " + (idx + 1) + " of " + STEPS.length;
      elTitle.textContent = step.title;
      elBody.textContent = step.body;
      btnBack.hidden = idx === 0;
      btnNext.textContent = idx === STEPS.length - 1 ? "Got it" : "Next";
      card.classList.remove("swap");
      void card.offsetWidth;
      card.classList.add("swap");
      place();
      btnNext.focus({ preventScroll: true });
    }

    function onKey(e) {
      if (e.key === "Escape") { e.preventDefault(); close(); return; }
      if (e.key !== "Tab") return;
      var f = Array.prototype.filter.call(card.querySelectorAll("button"), function (b) { return !b.hidden; });
      var first = f[0], last = f[f.length - 1];
      if (e.shiftKey && (document.activeElement === first || document.activeElement === card)) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }

    function start(from) {
      if (root) return;
      cancelAuto();
      opener = from || null;
      build();
      window.addEventListener("resize", schedulePlace);
      window.addEventListener("scroll", schedulePlace, { passive: true });
      show(0);
    }
    function close() {
      if (!root) return;
      remember();
      window.removeEventListener("resize", schedulePlace);
      window.removeEventListener("scroll", schedulePlace);
      root.parentNode.removeChild(root);
      root = null;
      if (opener && opener.focus) opener.focus({ preventScroll: true });
      opener = null;
    }

    function cancelAuto() {
      clearTimeout(autoTimer);
      ["pointerdown", "keydown", "wheel", "touchstart"].forEach(function (t) { document.removeEventListener(t, cancelAuto, true); });
    }
    $("tourReplay").addEventListener("click", function () { start(this); });
    if (!seen() && !location.hash && window.scrollY < 200) {
      ["pointerdown", "keydown", "wheel", "touchstart"].forEach(function (t) { document.addEventListener(t, cancelAuto, true); });
      autoTimer = setTimeout(function () { cancelAuto(); if (document.visibilityState === "visible") start(null); }, 1800);
    }
  })();

  renderDays();
  renderTimes(true, true);
  updatePickBtn();
  renderTabs();
  renderDetail();
  updateTabFade();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(updateTabFade);
  $("status").textContent = statusText();
})();