(function () {
  "use strict";
  var CONFIG = {
    SUPABASE_URL: "https://vyshkwpijnilyipgwzzj.supabase.co",
    SUPABASE_ANON_KEY: "sb_publishable_nPVOHvNDHf54wGqV3bKcGA_Q5RcN73V",  
    RPC_NAME: "submit_booking",
    EDGE_FUNCTION_URL: "",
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
    not_found: "We could not find that request. Please check your code.",
    not_waiting: "This request is not waiting for your answer any more. Check it again for the latest.",
    expired: "The time to answer has passed. Please call the clinic and we will sort out a time with you.",
    slot_taken: "Sorry, that time was just taken by someone else. Please call the clinic to choose another time.",
    too_many_emails: "We already sent several emails to that address. Please check your inbox and spam folder, or call the clinic.",
    too_many_resends: "We already sent the email a few times. Please check your spam folder, or call the clinic.",
    wait: "Please wait a minute before asking for another email.",
    already_verified: "This request is already verified."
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
    e.userMessage = userMessage || null;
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
      return { id: (body && body.id) || null, code: (body && body.code) || null, verify: !!(body && body.verify) };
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
  function respondToBooking(code, accept) {
    if (!CONFIG.SUPABASE_URL || !CONFIG.SUPABASE_ANON_KEY) return Promise.reject(fail("ClinicAPI is not configured"));
    return rpc("respond_to_booking", { p_code: code, p_accept: !!accept }).then(function (body) {
      return body && body.status ? body.status : null;
    });
  }
  function verifyBooking(token) {
    if (!CONFIG.SUPABASE_URL || !CONFIG.SUPABASE_ANON_KEY) return Promise.reject(fail("ClinicAPI is not configured"));
    return rpc("verify_booking", { p_token: token });
  }
  function resendVerification(code) {
    if (!CONFIG.SUPABASE_URL || !CONFIG.SUPABASE_ANON_KEY) return Promise.reject(fail("ClinicAPI is not configured"));
    return rpc("resend_verification", { p_code: code });
  }
  function getBusySlots(fromYmd, toYmd) {
    if (!CONFIG.SUPABASE_URL || !CONFIG.SUPABASE_ANON_KEY) return Promise.resolve([]);
    return rpc("get_busy_slots", { p_from: fromYmd, p_to: toYmd }).then(function (rows) {
      if (!Array.isArray(rows)) return [];
      return rows.map(function (r) { return { start: Date.parse(r.starts_at), end: Date.parse(r.ends_at) }; })
                 .filter(function (r) { return isFinite(r.start) && isFinite(r.end); });
    }).catch(function () { return []; });
  }

  window.ClinicAPI = { isConfigured: isConfigured, submitBooking: submitBooking, listAppointmentTypes: listAppointmentTypes, getBookingStatus: getBookingStatus, respondToBooking: respondToBooking, verifyBooking: verifyBooking, resendVerification: resendVerification, getBusySlots: getBusySlots };
})();