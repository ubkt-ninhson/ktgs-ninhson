/* Mã QR cho ứng dụng xác thực và mã hóa tệp sao lưu. Làm ngay trên máy, không gửi gì cho dịch vụ khác. */
(function () {
  "use strict";
  /* ---------- Mã QR: phiên bản 6, mức sửa lỗi L, tối đa 134 ký tự ---------- */
  var N = 41, DU = 136, KHOI = 68, SUA = 18;
  function nhan(a, b) { var r = 0; for (var i = 7; i >= 0; i--) { r = (r << 1) ^ ((r >>> 7) * 0x11d); r ^= ((b >>> i) & 1) * a; } return r & 255; }
  function suaLoi(d) {
    var g = [], i, j, r = 1; for (i = 0; i < SUA; i++) g.push(i === SUA - 1 ? 1 : 0);
    for (i = 0; i < SUA; i++) { for (j = 0; j < SUA; j++) { g[j] = nhan(g[j], r); if (j + 1 < SUA) g[j] ^= g[j + 1]; } r = nhan(r, 2); }
    var k = g.map(function () { return 0; });
    d.forEach(function (b) { var f = b ^ k.shift(); k.push(0); g.forEach(function (c, i) { k[i] ^= nhan(c, f); }); });
    return k;
  }
  function qr(chu) {
    var b = [].slice.call(new TextEncoder().encode(chu)), bit = [], i, j, x, y;
    if (b.length > 134) throw new Error("Nội dung mã QR quá dài.");
    var them = function (v, n) { for (var i = n - 1; i >= 0; i--) bit.push((v >>> i) & 1); };
    them(4, 4); them(b.length, 8); b.forEach(function (v) { them(v, 8); }); them(0, Math.min(4, DU * 8 - bit.length)); while (bit.length % 8) bit.push(0);
    var d = []; for (i = 0; i < bit.length; i += 8) d.push(parseInt(bit.slice(i, i + 8).join(""), 2));
    for (i = 0; d.length < DU; i++) d.push(i % 2 ? 0x11 : 0xec);
    var k = [d.slice(0, KHOI), d.slice(KHOI)], s = k.map(suaLoi), ma = [];
    for (i = 0; i < KHOI; i++) ma.push(k[0][i], k[1][i]);
    for (i = 0; i < SUA; i++) ma.push(s[0][i], s[1][i]);
    var o = [], giu = []; for (y = 0; y < N; y++) { o.push(new Array(N).fill(0)); giu.push(new Array(N).fill(0)); }
    var dat = function (x, y, v) { if (x >= 0 && y >= 0 && x < N && y < N) { o[y][x] = v ? 1 : 0; giu[y][x] = 1; } };
    for (i = 0; i < N; i++) { dat(6, i, i % 2 === 0); dat(i, 6, i % 2 === 0); }
    [[3, 3], [N - 4, 3], [3, N - 4]].forEach(function (c) { for (y = -4; y <= 4; y++) for (x = -4; x <= 4; x++) { var m = Math.max(Math.abs(x), Math.abs(y)); dat(c[0] + x, c[1] + y, m !== 2 && m !== 4); } });
    for (y = -2; y <= 2; y++) for (x = -2; x <= 2; x++) dat(34 + x, 34 + y, Math.max(Math.abs(x), Math.abs(y)) !== 1);
    var dang = 0x77c4, g = function (i) { return (dang >>> i) & 1; }; // mức L, mặt nạ 0
    for (i = 0; i <= 5; i++) dat(8, i, g(i)); dat(8, 7, g(6)); dat(8, 8, g(7)); dat(7, 8, g(8)); for (i = 9; i < 15; i++) dat(14 - i, 8, g(i));
    for (i = 0; i < 8; i++) dat(N - 1 - i, 8, g(i)); for (i = 8; i < 15; i++) dat(8, N - 15 + i, g(i)); dat(8, N - 8, 1);
    i = 0;
    for (var p = N - 1; p >= 1; p -= 2) { if (p === 6) p = 5; for (var v = 0; v < N; v++) for (j = 0; j < 2; j++) {
      x = p - j; y = ((p + 1) & 2) === 0 ? N - 1 - v : v; if (giu[y][x]) continue;
      var t = i < ma.length * 8 ? (ma[i >>> 3] >>> (7 - (i & 7))) & 1 : 0; i++; o[y][x] = t ^ ((x + y) % 2 === 0 ? 1 : 0);
    } }
    return o;
  }
  function hinhQr(chu) {
    var o = qr(chu), d = ""; o.forEach(function (h, y) { h.forEach(function (v, x) { if (v) d += "M" + (x + 4) + " " + (y + 4) + "h1v1h-1z"; }); });
    return '<svg class="qr" viewBox="0 0 49 49" role="img" aria-label="Mã QR để thêm vào ứng dụng xác thực" shape-rendering="crispEdges"><path fill="#fff" d="M0 0h49v49H0z"/><path fill="#000" d="' + d + '"/></svg>';
  }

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
  window.AN_TOAN = { qr: qr, hinhQr: hinhQr, dong: dong, mo: mo };
})();
