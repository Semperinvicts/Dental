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
  function goToForm(focusName) {
    $("book").scrollIntoView({ behavior: reduceQuery.matches ? "auto" : "smooth", block: "start" });
    if (focusName) setTimeout(function () { $("last_name").focus({ preventScroll: true }); }, reduceQuery.matches ? 0 : 450);
  }
  pickBtn.addEventListener("click", function () {
    if (!chosen) return;
    dateEl.value = chosen.date;
    buildTimeOptions(chosen.date);
    timeEl.value = chosen.time;
    ["date", "time"].forEach(function (k) { setError(k, ""); });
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
      setError("reason", "");
      goToForm(true);
    });
  }

  /* Tabs are built once and updated in place. Rebuilding them reset the horizontal scroll on phones. */
  function paintTabs() {
    Array.prototype.forEach.call(tabsEl.children, function (b, i) {
      b.setAttribute("aria-selected", i === activeSvc ? "true" : "false");
      b.tabIndex = i === activeSvc ? 0 : -1;
    });
  }
  /* On phones the tabs scroll sideways: keep the chosen one in view and fade the edge that hides more */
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
  function normalizePhone(raw) {
    var d = String(raw).replace(/\D/g, "");
    if (/^63\d{10}$/.test(d)) return "+" + d;
    if (/^0\d{10}$/.test(d)) return "+63" + d.slice(1);
    if (/^9\d{9}$/.test(d)) return "+63" + d;
    return null;
  }
  /* THE HAND-OFF POINT. Returns exactly what the form collected, already validated and cleaned:
       last_name        string          "Santos"
       first_name       string          "Maria"
       middle_name      string | null   "Reyes", or null when left blank
       phone_e164       string          "+639171234567"   (always +63 and 10 digits)
       email            string | null   null when left blank
       reason           string          the chosen treatment, or "Tooth pain or emergency" etc.
       notes            string | null   free text from the patient
       requested_start  string          ISO 8601 with Manila offset, "2026-11-09T10:30:00+08:00"
       consent_given    boolean         always true (the form cannot be submitted without it)
     Call this only after validate() returned no errors. booking-api.js turns it into the Supabase call. */
  /* Trim and squash repeated spaces: "  Dela   Cruz " -> "Dela Cruz" */
  function cleanName(s) { return String(s).replace(/\s+/g, " ").trim(); }
  /* Letters (any language), spaces, and . ' - are allowed: "Ma. Teresa", "Dela Cruz", "O'Brien", "Jr." */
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
  function validate() {
    var errs = {};
    var last = cleanName(lastEl.value), first = cleanName(firstEl.value), middle = cleanName(middleEl.value);
    if (!last) errs.last_name = "Enter your last name.";
    else if (!NAME_OK.test(last)) errs.last_name = "Use letters only. Spaces, periods, hyphens and apostrophes are fine.";
    if (!first) errs.first_name = "Enter your first name.";
    else if (!NAME_OK.test(first)) errs.first_name = "Use letters only. Spaces, periods, hyphens and apostrophes are fine.";
    if (middle && !NAME_OK.test(middle)) errs.middle_name = "Use letters only, or leave this blank.";
    if (!normalizePhone(phoneEl.value)) errs.phone = "Enter a Philippine mobile number, like 0917 123 4567.";
    if (emailEl.value.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(emailEl.value.trim())) errs.email = "Check the email address. It should look like name@example.com.";
    if (!reasonEl.value) errs.reason = "Choose a reason for your visit.";
    if (!dateEl.value) errs.date = "Choose a date.";
    else if (dateEl.value < tomorrow) errs.date = "Choose a date from tomorrow onward.";
    else if (fromYmd(dateEl.value).getUTCDay() === 0) errs.date = "The clinic is closed on Sundays. Choose Monday to Saturday.";
    if (!timeEl.value) errs.time = "Choose a time.";
    if (!consentEl.checked) errs.consent = "Tick the box to continue.";
    return errs;
  }

  dateEl.min = tomorrow;
  buildReasons();
  buildTimeOptions("");
  dateEl.addEventListener("change", function () { buildTimeOptions(dateEl.value); });
  ["last_name", "first_name", "middle_name", "phone", "email", "reason", "date", "time", "consent"].forEach(function (k) {
    var el = $(k);
    el.addEventListener("input", function () { setError(k, ""); $("form-err").textContent = ""; });
    el.addEventListener("change", function () { setError(k, ""); });
  });

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    $("form-err").textContent = "";
    var errs = validate();
    var order = ["last_name", "first_name", "middle_name", "phone", "email", "reason", "date", "time", "consent"];
    var firstBad = null;
    order.forEach(function (k) {
      setError(k, errs[k] || "");
      if (errs[k] && !firstBad) firstBad = k;
    });
    if (firstBad) { $(firstBad).focus(); return; }

    var payload = collectBooking();
    var btn = $("submit");
    btn.disabled = true;
    btn.textContent = "Sending request";

    function finish(sent) {
      btn.disabled = false;
      btn.textContent = "Request appointment";
      showDone(payload, sent);
    }
    /* No Supabase config yet: show the confirmation card as a preview and send nothing */
    if (!window.ClinicAPI || !window.ClinicAPI.isConfigured()) { finish(false); return; }
    window.ClinicAPI.submitBooking(payload)
      .then(function () { finish(true); })
      .catch(function (err) {
        btn.disabled = false;
        btn.textContent = "Request appointment";
        $("form-err").textContent = (err && err.userMessage) || "We could not send your request. Check your connection and try again.";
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
    form.hidden = true;
    $("done").hidden = false;
    $("done-h").focus();
  }
  $("again").addEventListener("click", function () {
    form.reset();
    buildTimeOptions("");
    $("done").hidden = true;
    form.hidden = false;
    lastEl.focus();
  });

  /* ---------- Open or closed, in Manila time ---------- */
  function windows(dow) {
    if (dow === 0) return [];
    if (dow === 6) return [[600, 720]];   /* Saturday 10:00 AM to 12:00 PM */
    return [[600, 870]];                  /* Monday to Friday 10:00 AM to 2:30 PM */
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

  /* ---------- Clinic showcase ---------- */
  (function () {
    var slides = Array.prototype.slice.call(document.querySelectorAll("#stage .slide"));
    if (!slides.length) return;
    var dotsEl = $("dots"), live = $("showLive"), stage = $("stage");
    var current = 0, startX = null, startY = null, leaveTimer = null;

    /* A slide whose photo file is missing shows a labelled placeholder instead of a broken image */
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

    /* dir is "next" or "prev" for moves the visitor made. The first call passes none, so nothing animates on load. */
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

    /* Swipe on touch screens */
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

  /* ---------- Scroll reveals ----------
     Four large blocks ease into place the first time they come into view.
     They start partly visible (see .reveal in the CSS), so nothing is ever hidden outright. */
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

  /* ---------- Phone bottom bar: step aside while the booking form is on screen ---------- */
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

  renderDays();
  renderTimes(true, true);
  updatePickBtn();
  renderTabs();
  renderDetail();
  updateTabFade();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(updateTabFade);
  $("status").textContent = statusText();
})();