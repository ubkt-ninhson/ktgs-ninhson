/* Hàm dùng chung: đọc CSV, ngày tháng, link Google Drive, tìm kiếm không dấu. */
window.KTGS = (function () {
  "use strict";

  /** Bỏ dấu tiếng Việt, đưa về chữ thường để so khớp. */
  function fold(s) {
    return String(s == null ? "" : s)
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[đĐ]/g, "d")
      .toLowerCase()
      .replace(/\s+/g, " ")
      .trim();
  }

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  /** Dấu phân cách: đếm trên dòng đầu, bỏ qua phần trong ngoặc kép. */
  function detectDelimiter(text) {
    var count = { ",": 0, ";": 0, "\t": 0 };
    var quoted = false;
    for (var i = 0; i < text.length; i++) {
      var c = text[i];
      if (c === '"') quoted = !quoted;
      else if (!quoted && (c === "\n" || c === "\r")) break;
      else if (!quoted && c in count) count[c]++;
    }
    return Object.keys(count).reduce(function (a, b) { return count[b] > count[a] ? b : a; }, ",");
  }

  /**
   * Đọc CSV theo RFC 4180: dấu phẩy, xuống dòng và "" trong ngoặc kép,
   * BOM UTF-8, CRLF/LF. Trả về mảng các dòng, bỏ dòng trống.
   */
  function parseCSV(input) {
    var text = String(input || "").replace(/^\uFEFF/, "");
    var delim = detectDelimiter(text);
    var rows = [], row = [], cell = "", quoted = false;

    function endCell() { row.push(cell.trim()); cell = ""; }
    function endRow() {
      endCell();
      if (row.some(function (v) { return v !== ""; })) rows.push(row);
      row = [];
    }

    for (var i = 0; i < text.length; i++) {
      var c = text[i];
      if (quoted) {
        if (c !== '"') cell += c;
        else if (text[i + 1] === '"') { cell += '"'; i++; }
        else quoted = false;
      } else if (c === '"' && cell.trim() === "") { cell = ""; quoted = true; }
      else if (c === delim) endCell();
      else if (c === "\n") endRow();
      else if (c === "\r") { if (text[i + 1] !== "\n") endRow(); }
      else cell += c;
    }
    if (cell !== "" || row.length) endRow();
    return rows;
  }

  function headerKey(s) {
    return fold(s).replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "");
  }

  /**
   * Chuyển CSV thành danh sách đối tượng. columns = { thuộc tính: "tên_cột" }.
   * Thiếu cột trong required thì báo lỗi; thiếu cột khác thì ghi vào .missing.
   * Thứ tự cột tùy ý, cột thừa được bỏ qua.
   */
  function csvToObjects(text, columns, required) {
    var rows = parseCSV(text);
    if (!rows.length) throw new Error("Tệp CSV trống.");
    var head = rows[0].map(headerKey), keys = Object.keys(columns);
    var lost = keys.filter(function (k) { return head.indexOf(columns[k]) === -1; });
    var name = function (k) { return columns[k]; };
    var fatal = lost.filter(function (k) { return required.indexOf(k) !== -1; });
    if (fatal.length) throw new Error("Thiếu cột " + fatal.map(name).join(", ") + " trong CSV.");
    var list = rows.slice(1).map(function (r) {
      var o = {};
      keys.forEach(function (k) { o[k] = r[head.indexOf(columns[k])] || ""; });
      return o;
    });
    list.missing = lost.map(name);
    return list;
  }
  /** Nhận yyyy-mm-dd và dd/mm/yyyy (kèm giờ hoặc không). Sai thì trả null. */
  function parseDate(s) {
    s = String(s || "").trim();
    var y, m, d, t;
    var a = s.match(/^(\d{4})[-\/.](\d{1,2})[-\/.](\d{1,2})(?:[T ]+(\d{1,2}):(\d{2}))?/);
    if (a) { y = +a[1]; m = +a[2]; d = +a[3]; t = a; }
    else {
      a = s.match(/^(\d{1,2})[-\/.](\d{1,2})[-\/.](\d{4})(?:[T ,]+(\d{1,2}):(\d{2}))?/);
      if (!a) return null;
      d = +a[1]; m = +a[2]; y = +a[3]; t = a;
    }
    var date = new Date(y, m - 1, d, +(t[4] || 0), +(t[5] || 0));
    return date.getFullYear() === y && date.getMonth() === m - 1 && date.getDate() === d ? date : null;
  }

  function two(n) { return (n < 10 ? "0" : "") + n; }
  function formatDate(d) {
    return d ? two(d.getDate()) + "/" + two(d.getMonth() + 1) + "/" + d.getFullYear() : "";
  }
  function formatDateTime(d) {
    return two(d.getHours()) + ":" + two(d.getMinutes()) + " ngày " + formatDate(d);
  }

  /** Cập nhật trong n ngày gần nhất, tính theo ngày lịch; ngày tương lai không tính. */
  function isRecent(d, days, now) {
    if (!d) return false;
    now = now || new Date();
    var today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    var that = new Date(d.getFullYear(), d.getMonth(), d.getDate());
    var diff = Math.round((today - that) / 86400000);
    return diff >= 0 && diff <= days;
  }

  /**
   * Chuẩn hóa link: /file/d/ID/view, /open?id=ID, /uc?id=ID, Google Docs/Sheets/Slides.
   * Trả { view, download, folder, external } hoặc null nếu link trống/không hợp lệ.
   * external là tên miền khi link không thuộc Google Drive/Docs.
   */
  function driveLinks(raw) {
    var s = String(raw || "").trim();
    if (!s) return null;
    if (/^(drive|docs)\.google\.com\//i.test(s)) s = "https://" + s;
    var u;
    try { u = new URL(s); } catch (e) { return null; }
    if (u.protocol !== "https:" && u.protocol !== "http:") return null;

    var plain = { view: u.href, download: u.href, folder: false };
    if (!/^(drive|docs|drive\.usercontent)\.google\.com$/i.test(u.hostname)) { plain.external = u.hostname; return plain; }
    if (/\/folders\//.test(u.pathname)) { plain.folder = true; return plain; }

    var rk = u.searchParams.get("resourcekey");
    var key = rk ? "&resourcekey=" + encodeURIComponent(rk) : "";
    var g = u.pathname.match(/\/(document|spreadsheets|presentation)\/(?:u\/\d+\/)?d\/([\w-]{20,})/);
    // rtpof=true: tệp Office gốc đang mở bằng Google Docs, tải thẳng tệp gốc
    if (g && u.searchParams.get("rtpof") !== "true") {
      var base = "https://docs.google.com/" + g[1] + "/d/" + g[2];
      var out = {
        document: "/export?format=docx",
        spreadsheets: "/export?format=xlsx",
        presentation: "/export/pptx"
      }[g[1]];
      return { view: base + "/preview", download: base + out, folder: false };
    }
    var m = u.pathname.match(/\/d\/([\w-]{20,})/);
    var id = g ? g[2] : m ? m[1] : u.searchParams.get("id");
    if (!id || !/^[\w-]{20,}$/.test(id)) {
      // docs.google.com/.../d/e/...: bản đã công bố lên web, mở thẳng được
      return /\/d\/e\/[\w-]{20,}\//.test(u.pathname) ? plain : null;
    }
    return {
      view: "https://drive.google.com/file/d/" + id + "/view" + (key ? "?" + key.slice(1) : ""),
      download: "https://drive.google.com/uc?export=download&id=" + id + key,
      folder: false
    };
  }

  function isTrue(s) {
    return ["true", "1", "x", "yes", "co", "dung", "cong khai"].indexOf(fold(s)) !== -1;
  }

  function isHttp(s) { return /^https?:\/\/\S+$/i.test(String(s || "").trim()); }

  return {
    fold: fold, esc: esc, parseCSV: parseCSV, csvToObjects: csvToObjects,
    parseDate: parseDate, formatDate: formatDate, formatDateTime: formatDateTime,
    isRecent: isRecent, driveLinks: driveLinks, isTrue: isTrue, isHttp: isHttp
  };
})();
