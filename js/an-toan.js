/* Mã hóa tệp sao lưu. Làm ngay trên máy, không gửi gì cho dịch vụ khác. */
(function () {
  "use strict";
  /* ---------- Tệp sao lưu: AES-GCM 256, khóa lấy từ mật khẩu tệp ---------- */
  var VONG = 600000;
  function b64(u) { var s = ""; for (var i = 0; i < u.length; i += 32768) s += String.fromCharCode.apply(null, u.subarray(i, i + 32768)); return btoa(s); }
  function tu64(s) { return Uint8Array.from(atob(s), function (c) { return c.charCodeAt(0); }); }
  function khoa(mk, muoi, viec) {
    return crypto.subtle.importKey("raw", new TextEncoder().encode(mk.normalize("NFC")), "PBKDF2", false, ["deriveKey"]).then(function (k) {
      return crypto.subtle.deriveKey({ name: "PBKDF2", hash: "SHA-256", iterations: VONG, salt: muoi }, k, { name: "AES-GCM", length: 256 }, false, [viec]);
    });
  }
  function dong(du, mk) {
    var muoi = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12));
    return khoa(mk, muoi, "encrypt").then(function (k) { return crypto.subtle.encrypt({ name: "AES-GCM", iv: iv }, k, new TextEncoder().encode(JSON.stringify(du))); })
      .then(function (x) { return new Blob([JSON.stringify({ loai: "ktgs-sao-luu", ban: 1, luc: du.luc, muoi: b64(muoi), iv: b64(iv), du: b64(new Uint8Array(x)) })], { type: "application/octet-stream" }); });
  }
  function mo(chu, mk) {
    var t; try { t = JSON.parse(chu); } catch (e) { t = null; }
    if (!t || t.loai !== "ktgs-sao-luu" || t.ban !== 1) return Promise.reject(new Error("Tệp đã chọn không phải bản sao lưu của trang."));
    return Promise.resolve().then(function () { return khoa(mk, tu64(t.muoi), "decrypt"); }).then(function (k) { return crypto.subtle.decrypt({ name: "AES-GCM", iv: tu64(t.iv) }, k, tu64(t.du)); })
      .then(function (x) { return JSON.parse(new TextDecoder().decode(x)); }, function () { throw new Error("Mật khẩu tệp không đúng, hoặc tệp đã hỏng."); });
  }
  window.AN_TOAN = { dong: dong, mo: mo };
})();
