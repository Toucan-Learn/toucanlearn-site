// BEGIN ENQUIRY RULES
var EnquiryRules = (function () {
  var limits = {
    "Contact name": 120, "Learner": 5, "Age or school year": 40,
    "Subject": 40, "Support requested": 1000, "Desired lesson rate": 60, "Preferred format": 9, "Town or postcode area": 80,
    "Reply method": 8, "email": 254, "phone": 40, "website": 200,
    "loaded_at": 13, "Campaign source": 120, "Traffic source": 120,
    "Traffic medium": 120, "Campaign name": 120
  };
  function clean(value) {
    return value.replace(/[\u0000-\u001f\u007f-\u009f]/g, "").trim();
  }
  function validate(input, now, shortForm) {
    var data = {}, errors = {};
    Object.keys(input).forEach(function (key) {
      if (!Object.prototype.hasOwnProperty.call(limits, key)) {
        errors.form = "Please use only the enquiry fields provided.";
      } else if (typeof input[key] !== "string" || input[key].length > limits[key]) {
        errors[key] = "Please keep this field within " + limits[key] + " characters.";
      } else {
        data[key] = clean(input[key]);
      }
    });
    function required(key, message) { if (!data[key]) errors[key] = message; }
    function choice(key, values, message, optional) {
      if ((!optional || data[key]) && values.indexOf(data[key]) === -1) errors[key] = message;
    }
    required("Contact name", "Enter your name.");
    choice("Learner", ["child", "adult"], "Choose who the tutoring is for.", shortForm);
    if (data.Learner === "child" && !shortForm) required("Age or school year", "Enter an age or school year.");
    choice("Subject", ["English", "Maths", "Science", "Languages", "Psychology", "Art & design", "Exam preparation", "SEN support", "Other"], "Choose a subject from the list, or leave it blank.", true);
    if (!shortForm) required("Support requested", "Briefly tell us what you would like help with.");
    choice("Preferred format", ["online", "in-person", "not-sure"], "Choose online, in person or not sure.", true);
    if (data["Preferred format"] === "in-person") required("Town or postcode area", "Enter a town or postcode area.");
    choice("Reply method", ["email", "call", "text", "whatsapp"], "Choose how you would like us to reply.");
    if (data["Reply method"] === "email") required("email", "Enter your email address.");
    if (["call", "text", "whatsapp"].indexOf(data["Reply method"]) !== -1) required("phone", "Enter your phone number.");
    if (data.email && !/^[^\s@<>]+@[^\s@<>.]+(?:\.[^\s@<>.]+)+$/.test(data.email)) errors.email = "Enter a valid email address.";
    if (data.phone) {
      var phone = data.phone.replace(/[ ()-]/g, "");
      // Owner, 12 Dec: a bare local number can't be reached. A phone needs + and its country code,
      // or to be a UK number written 0 + 10 digits (07…).
      if (!/^(?:\+[1-9]\d{6,14}|0\d{10})$/.test(phone)) errors.phone = "Add your country code, e.g. +34 600 000 000.";
    }
    if (!/^\d{13}$/.test(data.loaded_at || "") || Number(data.loaded_at) > now || now - Number(data.loaded_at) < 3000) {
      errors.loaded_at = "Please wait a few seconds, then send your enquiry.";
    }
    return { ok: Object.keys(errors).length === 0, data: data, errors: errors };
  }
  // The short form asks for an email (required) and a phone (optional), under the backend's own keys.
  function validateShort(input, now) {
    var data = Object.assign({}, input);
    // An empty phone box is left out; a phone, when given, is how we reply.
    if (typeof data.phone === "string" && !clean(data.phone)) delete data.phone;
    data["Reply method"] = data.phone ? "call" : "email";
    if ((data["Support requested"] || "").length > 200) {
      return { ok: false, data: data, errors: { "Support requested": "Please keep this field within 200 characters." } };
    }
    var result = validate(data, now, true);
    // Owner, 12 Dec: always ask for an email, so one mistyped phone number can't lose the enquiry.
    if (!result.data.email && !result.errors.email) { result.ok = false; result.errors.email = "Enter your email address."; }
    // Owner, 19 Nov: the help field is required, so we know who it's for and what they need.
    if (!(data["Support requested"] || "").trim()) { result.ok = false; result.errors["Support requested"] = "Tell us a little about what you'd like help with."; }
    return result;
  }
  return { validate: validate, validateShort: validateShort, clean: clean, limits: limits };
})();
// END ENQUIRY RULES

(function () {
  if (typeof module !== "undefined" && module.exports) {
    module.exports = EnquiryRules;
    return;
  }
  const form = document.getElementById("enquiry-form");
  if (!form) return;
  const shortForm = form.dataset.enquiryMode === "short";
  const messages = window.toucanText;
  const translate = message => {
    if (!messages) return message;
    if (messages[message]) return messages[message];
    const limit = message.match(/^Please keep (?:this field|your message) within (\d+) characters/);
    if (limit) return messages[message.replace(limit[1], '{limit}')].replace('{limit}', limit[1]);
    return message;
  };
  let submitted = false;
  let enquiryId = null;
  let lastPayload = null;
  const formFields = document.getElementById("enquiry-fields");
  const submitButton = document.getElementById("submit-button");
  const formMessage = document.getElementById("form-message");
  const formEndpoint = form.dataset.formEndpoint.trim();
  const endpointPattern = /^https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_-]+\/exec$/;
  const params = new URLSearchParams(window.location.search);
  const requestedService = params.get("service");
  const campaignSource = document.getElementById("campaign-source");
  if (["children", "english-work", "ielts", "qualifications", "languages", "maths", "in-person", "not-sure"].includes(requestedService)) {
    campaignSource.value = requestedService;
  }
  if (params.get("offer") === "launch") campaignSource.value = "launch-offer";
  document.getElementById("loaded-at").value = String(Date.now());
  form.noValidate = true;
  // HTML starts disabled so no-JavaScript visitors use the alternatives below.
  formFields.disabled = false;

  const controls = shortForm ? {
    "Contact name": "contact-name", "email": "contact-email", "phone": "contact-phone", "Support requested": "support-needed"
  } : {
    "Contact name": "contact-name", "Learner": "learner-child", "Age or school year": "age-year",
    "Subject": "subject", "Support requested": "support-needed", "Desired lesson rate": "desired-lesson-rate", "Preferred format": "format-online",
    "Town or postcode area": "location", "Reply method": "reply-email", "email": "email", "phone": "phone"
  };
  // Owner, 19 Dec: the country code is picked from a list beside the phone box, never typed.
  // The list is built here so the country names read in the page's language.
  const phoneCode = shortForm ? document.getElementById("contact-phone-code") : null;
  const dialCodes = {};
  ("AF93 AL355 DZ213 AS1 AD376 AO244 AI1 AG1 AR54 AM374 AW297 AU61 AT43 AZ994 BS1 BH973 BD880 BB1 BY375 BE32 BZ501 BJ229 BM1 " +
    "BT975 BO591 BA387 BW267 BR55 BN673 BG359 BF226 BI257 KH855 CM237 CA1 CV238 KY1 CF236 TD235 CL56 CN86 CO57 KM269 CG242 CD243 " +
    "CR506 CI225 HR385 CU53 CW599 CY357 CZ420 DK45 DJ253 DM1 DO1 EC593 EG20 SV503 GQ240 ER291 EE372 SZ268 ET251 FO298 FJ679 FI358 " +
    "FR33 GF594 PF689 GA241 GM220 GE995 DE49 GH233 GI350 GR30 GL299 GD1 GP590 GU1 GT502 GG44 GN224 GW245 GY592 HT509 HN504 HK852 " +
    "HU36 IS354 IN91 ID62 IR98 IQ964 IE353 IM44 IL972 IT39 JM1 JP81 JE44 JO962 KZ7 KE254 KI686 XK383 KW965 KG996 LA856 LV371 LB961 " +
    "LS266 LR231 LY218 LI423 LT370 LU352 MO853 MG261 MW265 MY60 MV960 ML223 MT356 MH692 MQ596 MR222 MU230 YT262 MX52 FM691 MD373 " +
    "MC377 MN976 ME382 MS1 MA212 MZ258 MM95 NA264 NR674 NP977 NL31 NC687 NZ64 NI505 NE227 NG234 KP850 MK389 NO47 OM968 PK92 PW680 " +
    "PS970 PA507 PG675 PY595 PE51 PH63 PL48 PT351 PR1 QA974 RE262 RO40 RU7 RW250 KN1 LC1 VC1 WS685 SM378 ST239 SA966 SN221 RS381 " +
    "SC248 SL232 SG65 SX1 SK421 SI386 SB677 SO252 ZA27 KR82 SS211 ES34 LK94 SD249 SR597 SE46 CH41 SY963 TW886 TJ992 TZ255 TH66 " +
    "TL670 TG228 TO676 TT1 TN216 TR90 TM993 TC1 TV688 UG256 UA380 AE971 GB44 US1 UY598 UZ998 VU678 VA39 VE58 VN84 VG1 VI1 YE967 " +
    "ZM260 ZW263").replace(/([A-Z]{2})(\d+)/g, (_, country, code) => { dialCodes[country] = code; });
  // In these countries a number keeps its leading 0 after the country code.
  const keepsZero = ["IT", "SM", "VA", "CI", "CG"];
  // Owner, 19 Dec: the ads run in 31 countries, so someone in Athens reads the English page. The code starts on where
  // the visitor is (the device's time zone), then the browser's country, then the page's language.
  const zoneCountries = {};
  ("Europe/London:GB Europe/Belfast:GB Europe/Jersey:JE Europe/Guernsey:GG Europe/Isle_of_Man:IM Europe/Gibraltar:GI " +
    "Europe/Dublin:IE Europe/Madrid:ES Africa/Ceuta:ES Atlantic/Canary:ES Europe/Andorra:AD Europe/Paris:FR Europe/Monaco:MC " +
    "Europe/Rome:IT Europe/San_Marino:SM Europe/Vatican:VA Europe/Berlin:DE Europe/Busingen:DE Europe/Lisbon:PT " +
    "Atlantic/Madeira:PT Atlantic/Azores:PT Europe/Amsterdam:NL Europe/Brussels:BE Europe/Luxembourg:LU Europe/Vienna:AT " +
    "Europe/Zurich:CH Europe/Vaduz:LI Europe/Copenhagen:DK Europe/Stockholm:SE Europe/Oslo:NO Europe/Helsinki:FI " +
    "Europe/Mariehamn:FI Atlantic/Reykjavik:IS Europe/Athens:GR Europe/Prague:CZ,SK Europe/Bratislava:SK Europe/Warsaw:PL " +
    "Europe/Budapest:HU Europe/Bucharest:RO Europe/Sofia:BG Europe/Belgrade:HR,SI,RS,BA,MK,ME Europe/Zagreb:HR " +
    "Europe/Ljubljana:SI Europe/Tallinn:EE Europe/Riga:LV Europe/Vilnius:LT Europe/Malta:MT Asia/Nicosia:CY Europe/Nicosia:CY " +
    "Asia/Famagusta:CY Asia/Ho_Chi_Minh:VN Asia/Saigon:VN").split(" ").forEach(pair => { zoneCountries[pair.split(":")[0]] = pair.split(":")[1].split(","); });
  function likelyCountry() {
    const ofLanguage = { en: "GB", es: "ES", ca: "ES", fr: "FR", it: "IT", vi: "VN", cs: "CZ", sk: "SK", hr: "HR", sl: "SI", sr: "RS", bs: "BA", mk: "MK" };
    const page = (document.documentElement.lang || "en").toLowerCase().split("-")[0];
    const locale = String((navigator.languages && navigator.languages[0]) || navigator.language || "");
    const browser = locale.toLowerCase().split(/[-_]/)[0];
    const region = ((locale.match(/[-_]([A-Za-z]{2})$/) || [])[1] || "").toUpperCase();
    let zone = "";
    try { zone = Intl.DateTimeFormat().resolvedOptions().timeZone || ""; } catch (_) {}
    // Some time zones cover several countries (browsers report Prague for Slovakia too): the browser's language settles it.
    const here = zoneCountries[zone];
    if (here) return here.indexOf(region) !== -1 ? region : here.indexOf(ofLanguage[browser]) !== -1 ? ofLanguage[browser] : here[0];
    // en-US is the setting browsers ship with, so it says nothing about where someone lives.
    const known = dialCodes[region] && locale.toLowerCase() !== "en-us" ? region : "";
    return known || (browser !== "en" && ofLanguage[browser]) || ofLanguage[page] || "GB";
  }
  function showPhoneCode() {
    form.querySelector(".phone-code-text").textContent = "+" + (dialCodes[phoneCode.value] || "44");
  }
  function buildPhoneCodes() {
    const language = document.documentElement.lang || "en";
    let names = null;
    try { names = new Intl.DisplayNames([language], { type: "region" }); } catch (_) {}
    const nameOf = country => { try { return (names && names.of(country)) || country; } catch (_) { return country; } };
    const option = country => {
      const item = document.createElement("option");
      item.value = country;
      item.textContent = nameOf(country) + " (+" + dialCodes[country] + ")";
      return item;
    };
    const all = Object.keys(dialCodes).map(country => [nameOf(country), country]);
    try { all.sort((a, b) => a[0].localeCompare(b[0], language)); } catch (_) { all.sort(); }
    const rule = document.createElement("option");
    rule.disabled = true;
    rule.textContent = "──────────";
    phoneCode.replaceChildren(...["GB", "ES", "FR", "IT", "VN"].map(option), rule, ...all.map(entry => option(entry[1])));
    phoneCode.value = likelyCountry();
    showPhoneCode();
    phoneCode.addEventListener("change", showPhoneCode);
    window.addEventListener("pageshow", showPhoneCode);
  }
  if (phoneCode) buildPhoneCodes();
  // The number as we will dial it: the picked code, then what was typed without its leading 0.
  // A number typed with + or 00 already has its code, so the picker is ignored.
  function fullPhone(typed) {
    const number = EnquiryRules.clean(typed).replace(/[.\/]/g, " ").trim();
    if (!number) return { phone: "", picked: "" };
    if (/^(?:\+|00)/.test(number)) return { phone: number.replace(/^00/, "+"), picked: "" };
    const country = phoneCode.value;
    const code = dialCodes[country] || "44";
    let rest = keepsZero.indexOf(country) === -1 ? number.replace(/^0/, "") : number;
    if (code === "1" && rest.replace(/\D/g, "").length === 11) rest = rest.replace(/^1[ -]*/, "");
    return { phone: "+" + code + " " + rest.trim(), picked: "+" + code };
  }
  function selected(name) {
    const checked = form.querySelector('input[name="' + name + '"]:checked');
    return checked ? checked.value : "";
  }
  function prefillSubject() {
    if (shortForm) return;
    // campaigns.js captures data-service links before navigation cleans the URL.
    const subject = {
      maths: "Maths", languages: "Languages", "english-work": "English",
      ielts: "English", qualifications: "Exam preparation"
    }[requestedService || campaignSource.value];
    const select = document.getElementById("subject");
    if (typeof subject === "string" && !select.value && !subjectChanged) {
      select.value = subject;
      select.dispatchEvent(new Event("change", { bubbles: true }));
    }
  }
  let subjectChanged = false;
  if (!shortForm) document.getElementById("subject").addEventListener("change", () => { subjectChanged = true; });
  prefillSubject();
  document.addEventListener("DOMContentLoaded", prefillSubject, { once: true });
  function errorControl(id) {
    const control = document.getElementById(id);
    return id === "subject" && control.hidden ? document.getElementById("subject-button") : control;
  }
  function clearErrors() {
    Object.keys(controls).forEach((key) => {
      const control = document.getElementById(controls[key]);
      document.getElementById(control.id + "-error").textContent = "";
    });
    form.querySelectorAll('[aria-invalid="true"]').forEach((control) => control.removeAttribute("aria-invalid"));
    formMessage.classList.remove("is-visible");
    formMessage.replaceChildren();
  }
  function syncConditional() {
    if (shortForm) return;
    const reply = selected("Reply method");
    const active = {
      "age-year": selected("Learner") === "child",
      "location": selected("Preferred format") === "in-person",
      "email": reply === "email",
      "phone": ["call", "text", "whatsapp"].includes(reply)
    };
    Object.keys(active).forEach((id) => {
      const control = document.getElementById(id);
      const slot = document.getElementById(id + "-field");
      slot.hidden = !active[id];
      slot.inert = !active[id];
      control.disabled = !active[id];
      control.required = active[id];
    });
  }
  form.addEventListener("change", () => { syncConditional(); clearErrors(); });
  // Owner, 19 Dec: clear the error messages as soon as someone types. They used to clear only when the corrected box
  // lost focus, which is the moment of the tap on Send: the button jumped up and that tap missed it.
  form.addEventListener("input", clearErrors);
  syncConditional();

  function showMessage(message) {
    const email = document.createElement("a");
    email.href = "mailto:hello@toucanlearn.co.uk";
    email.textContent = "hello@toucanlearn.co.uk";
    const phone = document.createElement("a");
    phone.href = "tel:+447309639095";
    phone.textContent = "07309 639095";
    const whatsapp = document.createElement("a");
    whatsapp.href = "https://wa.me/447307045816";
    whatsapp.textContent = "WhatsApp +44 7307 045816";
    formMessage.replaceChildren(message + " " + translate("You can email") + " ", email, translate(", call") + " ", phone, " " + translate("or use") + " ", whatsapp, ".");
    formMessage.classList.add("is-visible");
  }
  // The optional subject travels inside "Support requested", so the existing form backend needs no change.
  function withSubjectInMessage(body) {
    const sent = new URLSearchParams(body);
    const subject = sent.get("Subject");
    sent.delete("Subject");
    // A visible separator: the enquiry email drops line breaks, which ran the subject into the message.
    if (subject) sent.set("Support requested", "Subject: " + subject + " | " + (sent.get("Support requested") || ""));
    return sent;
  }
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (submitted || form.getAttribute("aria-busy") === "true") return;
    clearErrors();
    syncConditional();
    const body = new URLSearchParams(new FormData(form));
    const entries = Object.fromEntries(body);
    let phoneTyped = "", codePicked = "";
    if (phoneCode && typeof entries.phone === "string") {
      const joined = fullPhone(entries.phone);
      phoneTyped = EnquiryRules.clean(entries.phone);
      codePicked = joined.picked;
      entries.phone = joined.phone;
    }
    const result = shortForm
      ? EnquiryRules.validateShort(entries, Date.now())
      : EnquiryRules.validate(entries, Date.now());
    // With the code picked, a refused phone is a number of the wrong length, not a missing code.
    if (phoneCode && result.errors.phone === "Add your country code, e.g. +34 600 000 000.") result.errors.phone = "Check your phone number.";
    const sent = withSubjectInMessage(shortForm ? new URLSearchParams(result.data) : body);
    const supportLimit = EnquiryRules.limits["Support requested"];
    if ((sent.get("Support requested") || "").length > supportLimit) {
      const prefixLength = (sent.get("Support requested") || "").length - (body.get("Support requested") || "").length;
      result.ok = false;
      result.errors["Support requested"] = "Please keep your message within " + (supportLimit - prefixLength) + " characters (1000 including the selected subject).";
    }
    // Keep the number exactly as it was typed, and the code picked, where we will read it. The backend takes no new
    // fields, so it rides in the message, and only when the message stays inside the short form's 200 characters.
    if (result.ok && codePicked) {
      const noted = (sent.get("Support requested") || "") + " | Phone as typed: " + phoneTyped + ", code picked: " + codePicked;
      if (noted.length <= 200) sent.set("Support requested", noted);
    }
    if (!result.ok) {
      showMessage(translate("Please check your enquiry.") + " " + Object.values(result.errors).map(translate).join(" "));
      Object.keys(result.errors).forEach((key) => {
        const id = controls[key];
        if (!id) return;
        document.getElementById(id + "-error").textContent = translate(result.errors[key]);
        form.querySelectorAll('[name="' + key + '"]').forEach((control) => control.setAttribute("aria-invalid", "true"));
        errorControl(id).setAttribute("aria-invalid", "true");
      });
      const first = Object.keys(controls).find((key) => result.errors[key]);
      (first ? errorControl(controls[first]) : formMessage).focus();
      return;
    }
    if (!endpointPattern.test(formEndpoint)) {
      showMessage(translate("The enquiry form is being set up; no information has been sent."));
      formMessage.focus();
      return;
    }
    // Keep an id stable for retries of the same content; never persist personal data in the browser.
    const payloadSignature = sent.toString();
    if (!enquiryId || lastPayload !== payloadSignature) {
      enquiryId = typeof crypto.randomUUID === 'function' ? crypto.randomUUID() : Array.from(crypto.getRandomValues(new Uint8Array(16)), byte => byte.toString(16).padStart(2, '0')).join('');
      lastPayload = payloadSignature;
    }
    sent.set('Enquiry ID', enquiryId);
    if (window.toucanMeasurement) Object.entries(window.toucanMeasurement.fields()).forEach(([key, value]) => sent.set(key, value));
    submitButton.disabled = true;
    submitButton.textContent = translate("Sending…");
    form.setAttribute("aria-busy", "true");
    const requestController = new AbortController();
    const requestTimeout = window.setTimeout(() => requestController.abort(), 20000);
    try {
      const response = await fetch(formEndpoint, {
        method: "POST", credentials: "omit", redirect: "follow", cache: "no-store",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: sent, signal: requestController.signal
      });
      const receipt = await response.json();
      if (!response.ok || receipt.ok !== true) throw new Error("Enquiry failed");
      try { if (window.clarity) window.clarity('event', 'enquiry_accepted'); } catch (_) {}
      // Tracking failure must never turn an accepted enquiry into a form error.
      try { await window.toucanMeasurement?.accepted(receipt.id || enquiryId); } catch (_) {}
      if (form.dataset.successMessage) {
        submitted = true;
        formFields.disabled = true;
        formMessage.textContent = form.dataset.successMessage;
        formMessage.classList.add("is-visible");
        formMessage.setAttribute("role", "status");
        formMessage.setAttribute("aria-live", "polite");
        formMessage.focus();
      } else {
        window.location.assign("thank-you");
      }
    } catch (error) {
      try { if (window.clarity) window.clarity('event', 'enquiry_failed'); } catch (_) {}
      showMessage(translate("Your enquiry may not have sent. Please contact us using one of these options."));
      formMessage.focus();
    } finally {
      window.clearTimeout(requestTimeout);
      form.removeAttribute("aria-busy");
      submitButton.disabled = submitted;
      submitButton.textContent = translate("Send my enquiry");
    }
  });
})();
