(function () {
  "use strict";
  var CONFIG = {
    SUPABASE_URL: "https://awiywuejsmxcmpiapwpt.supabase.co",
    SUPABASE_ANON_KEY: "sb_publishable_yY-AeByLTTsBJ9M4xJrM5A_I1ofr6VP",   // the publishable key (starts with sb_publishable_). Never the secret key.
    RPC_NAME: "submit_booking",

    TIMEOUT_MS: 15000
  };
  var FRIENDLY = {
    consent_required: "Please tick the privacy consent box to continue.",
    invalid_first_name: "Please check your first name.",
    invalid_last_name: "Please check your last name.",
    invalid_middle_name: "Please check your middle name, or leave it blank.",
    invalid_phone: "Please check your mobile number. It should look like 0917 123 4567.",
    invalid_email: "Please check your email address.",
    invalid_reason: "Please choose a reason for your visit.",
    invalid_appointment_type: "That visit type is not available. Please choose another.",
    notes_too_long: "Your note is too long. Please shorten it.",
    invalid_time: "That time is outside clinic hours. Please choose another.",
    date_too_soon: "Please choose a date from tomorrow onward.",
    too_many_pending: "You already have several pending requests. Please wait for the clinic to reply, or call us.",
    busy_try_later: "We are getting a lot of requests right now. Please try again in a few minutes, or call us."
  };

  function trimSlash(s) { return String(s).replace(/\/+$/, ""); }

  function isConfigured() {
    return !!((CONFIG.EDGE_FUNCTION_URL) || (CONFIG.SUPABASE_URL && CONFIG.SUPABASE_ANON_KEY));
  }

  function toRpcArgs(p) {
    return {
      p_first_name: p.first_name,
      p_middle_name: p.middle_name,
      p_last_name: p.last_name,
      p_phone_e164: p.phone_e164,
      p_email: p.email,
      p_reason: p.reason,
      p_notes: p.notes,
      p_requested_start: p.requested_start,
      p_consent_given: p.consent_given,
      p_appointment_type_id: p.appointment_type_id || null
    };
  }

  function headers() {
    var h = { "Content-Type": "application/json", "apikey": CONFIG.SUPABASE_ANON_KEY };
    if (/^eyJ/.test(CONFIG.SUPABASE_ANON_KEY)) h["Authorization"] = "Bearer " + CONFIG.SUPABASE_ANON_KEY;
    return h;
  }

  function fail(message, userMessage, extra) {
    var e = new Error(message);
    e.userMessage = userMessage || null;   /* script.js shows this text when it is set */
    if (extra) { for (var k in extra) e[k] = extra[k]; }
    return e;
  }
  function rpc(name, args, url) {
    var options = { method: "POST", headers: headers(), body: JSON.stringify(args) };
    url = url || (trimSlash(CONFIG.SUPABASE_URL) + "/rest/v1/rpc/" + name);

    var timer = null;
    if (typeof AbortController !== "undefined") {
      var ctl = new AbortController();
      options.signal = ctl.signal;
      timer = setTimeout(function () { ctl.abort(); }, CONFIG.TIMEOUT_MS);
    }

    return fetch(url, options)
      .then(function (res) {
        return res.text().then(function (text) {
          var body = null;
          try { body = text ? JSON.parse(text) : null; } catch (e) { body = null; }
          if (!res.ok) {
            if (window.console) console.error(name + " failed", res.status, body || text);
            var key = body && typeof body.message === "string" ? body.message : "";
            throw fail("HTTP " + res.status + (key ? " " + key : ""), FRIENDLY[key], { status: res.status, body: body });
          }
          return body;
        });
      })
      .then(function (r) { if (timer) clearTimeout(timer); return r; },
            function (e) { if (timer) clearTimeout(timer); throw e; });
  }
  function submitBooking(payload) {
    if (!isConfigured()) return Promise.reject(fail("ClinicAPI is not configured"));
    var p = CONFIG.EDGE_FUNCTION_URL
      ? rpc("book-appointment", payload, CONFIG.EDGE_FUNCTION_URL)
      : rpc(CONFIG.RPC_NAME, toRpcArgs(payload));
    return p.then(function (body) {
      if (typeof body === "string") return { id: body, code: null };
      return { id: (body && body.id) || null, code: (body && body.code) || null };
    });
  }
  function listAppointmentTypes() {
    if (!CONFIG.SUPABASE_URL || !CONFIG.SUPABASE_ANON_KEY) return Promise.resolve([]);
    return rpc("list_appointment_types", {}).then(function (rows) { return Array.isArray(rows) ? rows : []; })
      .catch(function () { return []; });
  }
  function getBookingStatus(code) {
    if (!CONFIG.SUPABASE_URL || !CONFIG.SUPABASE_ANON_KEY) return Promise.reject(fail("ClinicAPI is not configured"));
    return rpc("get_booking_status", { p_code: code }).then(function (rows) {
      return Array.isArray(rows) && rows.length ? rows[0] : null;
    });
  }
  function getBusySlots(fromYmd, toYmd) {
    if (!CONFIG.SUPABASE_URL || !CONFIG.SUPABASE_ANON_KEY) return Promise.resolve([]);
    return rpc("get_busy_slots", { p_from: fromYmd, p_to: toYmd }).then(function (rows) {
      if (!Array.isArray(rows)) return [];
      return rows.map(function (r) { return { start: Date.parse(r.starts_at), end: Date.parse(r.ends_at) }; })
                 .filter(function (r) { return isFinite(r.start) && isFinite(r.end); });
    }).catch(function () { return []; });
  }

  window.ClinicAPI = { isConfigured: isConfigured, submitBooking: submitBooking, listAppointmentTypes: listAppointmentTypes, getBookingStatus: getBookingStatus, getBusySlots: getBusySlots };
})();
