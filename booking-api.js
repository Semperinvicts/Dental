(function () {
  "use strict";

  /* Pa fill  */
  var CONFIG = {
    SUPABASE_URL: "", 
    SUPABASE_ANON_KEY: "",   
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
    notes_too_long: "Your note is too long. Please shorten it.",
    invalid_time: "That time is outside clinic hours. Please choose another.",
    date_too_soon: "Please choose a date from tomorrow onward.",
    too_many_pending: "You already have several pending requests. Please wait for the clinic to reply, or call us."
  };

  function trimSlash(s) { return String(s).replace(/\/+$/, ""); }

  function isConfigured() {
    return !!((CONFIG.EDGE_FUNCTION_URL) || (CONFIG.SUPABASE_URL && CONFIG.SUPABASE_ANON_KEY));
  }

  /* MGA VALUES */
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
      p_consent_given: p.consent_given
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

  function submitBooking(payload) {
    if (!isConfigured()) return Promise.reject(fail("ClinicAPI is not configured"));

    var url, options;
    if (CONFIG.EDGE_FUNCTION_URL) {
      url = CONFIG.EDGE_FUNCTION_URL;
      options = { method: "POST", headers: headers(), body: JSON.stringify(payload) };
    } else {
      url = trimSlash(CONFIG.SUPABASE_URL) + "/rest/v1/rpc/" + CONFIG.RPC_NAME;
      options = { method: "POST", headers: headers(), body: JSON.stringify(toRpcArgs(payload)) };
    }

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
            if (window.console) console.error("Booking failed", res.status, body || text);
            var key = body && typeof body.message === "string" ? body.message : "";
            throw fail("HTTP " + res.status + (key ? " " + key : ""), FRIENDLY[key], { status: res.status, body: body });
          }
          return { id: typeof body === "string" ? body : (body && body.id) || null };
        });
      })
      .then(function (r) { if (timer) clearTimeout(timer); return r; },
            function (e) { if (timer) clearTimeout(timer); throw e; });
  }

  window.ClinicAPI = { isConfigured: isConfigured, submitBooking: submitBooking };
})();
