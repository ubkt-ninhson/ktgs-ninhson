(function () {
  "use strict";
  var K = window.KTGS, C = window.APP_CONFIG || {}, esc = K.esc, fold = K.fold;
  var $ = function (id) { return document.getElementById(id); };
  var PAGE = C.SO_DONG_MOI_LAN || 20;
  var NEW_DAYS = C.SO_NGAY_MOI == null ? 14 : C.SO_NGAY_MOI;
  var FRESH_MS = 5 * 60 * 1000; // Google cập nhật bản CSV công bố khoảng 5 phút/lần

  // Cấu trúc cột của tab van_ban_bieu_mau
  var DOC_COLS = {
    id: "id", number: "doc_number", issued: "issued_date", title: "title", category: "category",
    status: "status", format: "file_type", size: "file_size", url: "drive_url",
    replacesRaw: "replaces_doc", updated: "updated_at", sysRaw: "he_thong", levelRaw: "cap_ban_hanh"
  };
  // Hai cột này không bắt buộc: để trống thì trang tự phân loại theo số ký hiệu
  var OPTIONAL_COLS = ["he_thong", "cap_ban_hanh"];
  // Cấu trúc cột của tab hoi_dap_faq
  var FAQ_COLS = {
    ticket: "ticket_code", created: "created_at", unit: "unit_name", category: "category",
    question: "question", status: "status", answer: "answer", pub: "is_public_faq"
  };
  // Tiêu đề tiếng Việt của cùng bảng (đã bỏ dấu); trang nhận cả hai cách ghi
  var FAQ_COLS_VI = {
    ticket: "ma_phieu", created: "ngay_gui", unit: "don_vi", category: "linh_vuc",
    question: "cau_hoi", status: "trang_thai", answer: "tra_loi", pub: "dang_cong_khai"
  };
  var CATS = { kiem_tra: "Kiểm tra", giam_sat: "Giám sát", ky_luat: "Kỷ luật", bieu_mau: "Biểu mẫu", huong_dan: "Hướng dẫn" };
  var SYS = { dang: "Văn bản Đảng", nha_nuoc: "Văn bản Nhà nước" };
  var LEVELS = { trung_uong: "Trung ương", tinh: "Tỉnh", xa: "Đảng ủy xã" };
  // status=new được tính là còn hiệu lực và gắn nhãn "Mới cập nhật"
  var STATUS = {
    active: ["Còn hiệu lực", "ok"], amended: ["Đã sửa đổi, bổ sung", "amend"],
    expired: ["Hết hiệu lực", "old"], unknown: ["Chưa xác định", "none"]
  };
  var FAQ_STATUS = { pending: ["Mới tiếp nhận", "none"], processing: ["Đang xử lý", "new"], answered: ["Đã giải đáp", "ok"] };
  var TABS = [["", "Tất cả"], ["dang", "Văn bản Đảng"], ["nha_nuoc", "Văn bản Nhà nước"], ["bieu_mau", "Biểu mẫu"]];
  var CHIPS = [["", "Mọi lĩnh vực"], ["kiem_tra", "Kiểm tra"], ["giam_sat", "Giám sát"], ["ky_luat", "Kỷ luật"], ["huong_dan", "Hướng dẫn"]];
  /* Nhóm nhiệm vụ khi đặt câu hỏi: [tên, gợi ý, biểu tượng, giá trị ô "Lĩnh vực" trong Google Form] */
  var ASK = [
    ["Kiểm tra", "Kế hoạch, quy trình, kiểm tra khi có dấu hiệu vi phạm", "check", "Kiểm tra"],
    ["Giám sát", "Giám sát thường xuyên, giám sát chuyên đề", "eye", "Giám sát"],
    ["Thi hành kỷ luật", "Thẩm quyền, trình tự, bỏ phiếu, thời hiệu", "scale", "Kỷ luật"],
    ["Quy trình tố cáo, khiếu nại", "Chỉ hỏi về quy trình, không gửi đơn thư", "mail", "Kiểm tra"],
    ["Tài chính đảng, đảng phí", "Thu, nộp, sử dụng và kiểm tra tài chính", "coin", "Kiểm tra"],
    ["Tài sản, thu nhập", "Kê khai, công khai, kiểm soát", "case", "Giám sát"],
    ["Biểu mẫu, hồ sơ", "Chọn mẫu, cách ghi, lập và nộp lưu", "form", "Biểu mẫu"],
    ["Nội dung khác", "Vướng mắc nghiệp vụ chưa có trong các nhóm", "help", "Hướng dẫn"]
  ];
  var VIEWS = ["trang-chu", "kho", "hoi-dap", "kien-nghi", "bao-cao", "huong-dan", "thong-bao"];
  /* Nhóm tài liệu: [mã, tên, biểu tượng, điều kiện]. Bốn nhóm cấp ban hành xét theo số ký hiệu, ba nhóm sau xét theo loại nên một văn bản có thể nằm ở hai nhóm. */
  function ofUbkt(d) { return /\/ubkt/.test(fold(d.number).replace(/\s+/g, "")); }
  var GROUPS = [
    ["tw", "Văn bản Trung ương", "star", function (d) { return d.level === "trung_uong" && !ofUbkt(d); }],
    ["ubkttw", "Văn bản UBKT Trung ương", "check", function (d) { return d.level === "trung_uong" && ofUbkt(d); }],
    ["tinh", "Văn bản Tỉnh ủy, UBKT Tỉnh ủy", "gov", function (d) { return d.level === "tinh"; }],
    ["dang_uy", "Văn bản Đảng ủy, BTV, Thường trực", "flag", function (d) { return d.level === "xa" && !ofUbkt(d); }],
    ["ubkt_xa", "Văn bản UBKT Đảng ủy xã", "scale", function (d) { return d.level === "xa" && ofUbkt(d); }],
    ["quy_trinh", "Quy trình nghiệp vụ", "steps", function (d) { return /quy trinh/.test(fold(d.title)); }],
    ["bieu_mau", "Biểu mẫu", "form", function (d) { return d.cat === "bieu_mau"; }],
    ["huong_dan", "Hướng dẫn, sổ tay, tài liệu tập huấn", "book", function (d) { return d.cat === "huong_dan"; }]
  ];
  function group(key) { return GROUPS.filter(function (g) { return g[0] === key; })[0]; }
  function inGroup(d) { return !st.group || group(st.group)[3](d); }
  var HOME_ROWS = 5; // số văn bản mới ở trang chủ

  var view = "trang-chu", extra = 0;
  var docs = [], faqs = [], lastLoad = 0, loading = false;
  var source = { docs: null, faq: null }; // { mode: live|cache|sample, error, at }
  var st = { q: "", group: "", sys: "", level: "", cat: "", status: "", year: "", faqCat: "", faqQ: "", faqStatus: "" };

  /* ---------- Chuẩn hóa dữ liệu ---------- */
  /** "Kiểm tra", "kiem-tra", "KIEM_TRA" đều về mã kiem_tra. */
  function slug(s) { return fold(s).replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, ""); }
  function catName(cat, raw) { return CATS[cat] || raw || cat; }
  /**
   * Phân loại theo số ký hiệu khi cột he_thong, cap_ban_hanh trống.
   * Văn bản Đảng: 225-QĐ/TW, 179-QĐ/TU, 09-QĐ/ĐU. Văn bản Nhà nước: 164/2026/NĐ-CP, 12/QĐ-UBND.
   * UBND, HĐND có ở cả tỉnh và xã nên không đoán cấp, phải ghi cột cap_ban_hanh.
   */
  function classify(d) {
    var no = fold(d.number).replace(/\s+/g, ""), sys = slug(d.sysRaw), level = slug(d.levelRaw), m;
    if (/^(dang|van_ban_dang)$/.test(sys)) sys = "dang";
    else if (/^(nha_nuoc|van_ban_nha_nuoc)$/.test(sys)) sys = "nha_nuoc";
    else sys = "";
    if (/^(tw|trung_uong|cap_trung_uong)$/.test(level)) level = "trung_uong";
    else if (/^(tinh|cap_tinh|tinh_uy)$/.test(level)) level = "tinh";
    else if (/^(xa|cap_xa|dang_uy_xa)$/.test(level)) level = "xa";
    else level = "";
    if ((m = no.match(/\d+[a-z]?-[a-z]+\/([a-z]+)$/))) {
      sys = sys || "dang";
      level = level || (/tw$/.test(m[1]) ? "trung_uong" : /tu$/.test(m[1]) ? "tinh" : /^(du|ubkt|ubktdu|bxddu|vpdu)$/.test(m[1]) ? "xa" : "");
    } else if ((m = no.match(/\d+\/(?:\d{4}\/)?(?:[a-z]+-([a-z]+)|(qh|ubtvqh)\d+)$/))) {
      sys = sys || "nha_nuoc";
      level = level || (m[2] || /^(cp|ttg|ttcp|ktnn|b[a-z]+)$/.test(m[1]) ? "trung_uong" : "");
    }
    d.sys = sys; d.level = level;
  }
  function splitList(s) {
    return s.split(/[;\n]/).map(function (x) { return x.trim(); }).filter(Boolean);
  }
  function toDocs(text) {
    var all = K.csvToObjects(text, DOC_COLS, ["title", "category"]);
    var list = all.filter(function (d) { return d.title; });
    list.forEach(function (d) {
      var s = slug(d.status);
      d.cat = slug(d.category);
      classify(d);
      d.state = s === "new" ? "active" : STATUS[s] ? s : "unknown";
      d.issuedAt = K.parseDate(d.issued);
      d.updatedAt = K.parseDate(d.updated);
      d.sortAt = d.updatedAt || d.issuedAt;
      d.isNew = s === "new" || K.isRecent(d.updatedAt, NEW_DAYS);
      d.links = K.driveLinks(d.url);
      d.hay = fold([d.id, d.number, d.title, catName(d.cat, d.category), d.replacesRaw, SYS[d.sys], LEVELS[d.level]].join(" "));
      d.replaces = []; d.amends = []; d.related = []; d.replacedBy = []; d.amendedBy = [];
    });
    linkDocs(list);
    list.sort(function (a, b) {
      return (b.sortAt || 0) - (a.sortAt || 0) || (b.issuedAt || 0) - (a.issuedAt || 0);
    });
    list.missing = all.missing.filter(function (c) { return OPTIONAL_COLS.indexOf(c) === -1; });
    return list;
  }
  /**
   * replaces_doc ghi số hiệu hoặc id, nhiều văn bản cách nhau bằng ";".
   * Văn bản cũ có status=amended thì hiểu là sửa đổi, bổ sung; còn lại là thay thế.
   * "liên quan: ..." chỉ là văn bản liên quan.
   */
  function linkDocs(list) {
    var byKey = {};
    list.forEach(function (d) { if (d.id) byKey[fold(d.id)] = d; });
    list.forEach(function (d) { if (d.number) byKey[fold(d.number)] = d; });
    list.forEach(function (d) {
      splitList(d.replacesRaw).forEach(function (item) {
        var m = item.match(/^\s*(?:liên quan|lien quan|lq)\s*:\s*(.+)$/i);
        var ref = m ? m[1].trim() : item, old = byKey[fold(ref)];
        var name = old ? old.number || old.title : ref;
        if (m) { d.related.push(name); return; }
        var amended = old && old.state === "amended";
        (amended ? d.amends : d.replaces).push(name);
        if (old && old !== d) (amended ? old.amendedBy : old.replacedBy).push(d.number || d.title);
      });
    });
  }
  function toFaqs(text) {
    var vi = fold(text.split("\n")[0]).indexOf("cau hoi") !== -1;
    var all = K.csvToObjects(text, vi ? FAQ_COLS_VI : FAQ_COLS, ["question", "pub"]);
    var list = all.filter(function (f) { return f.question && K.isTrue(f.pub); });
    list.forEach(function (f) {
      f.cat = slug(f.category);
      f.at = K.parseDate(f.created);
      f.hay = fold([f.ticket, f.unit, catName(f.cat, f.category), f.question, f.answer].join(" "));
    });
    list.sort(function (a, b) { return (b.at || 0) - (a.at || 0); });
    list.missing = all.missing;
    return list;
  }

  /* ---------- Tải dữ liệu: CSV trực tuyến → bản lưu trên máy → dữ liệu mẫu ---------- */
  function csvUrl(url) {
    // Dán nhầm link dạng trang web (pubhtml) thì tự chuyển sang CSV
    return url.trim().replace(/\/pubhtml(\?|$)/, "/pub$1").replace(/(\/pub)(\?(?!.*output=)|$)/, function (_, p, q) {
      return p + "?output=csv" + (q ? "&" : "");
    });
  }
  function fetchText(url) {
    if (/docs\.google\.com\/spreadsheets\/(?:u\/\d+\/)?d\/(?!e\/)[^?#]*\/(edit|view|copy)/.test(url)) {
      return Promise.reject(new Error("Link trong config.js là link chỉnh sửa Sheet, cần link CSV lấy ở Công bố lên web."));
    }
    var ctl = window.AbortController ? new AbortController() : null;
    var timer = setTimeout(function () { if (ctl) ctl.abort(); }, 20000);
    return fetch(csvUrl(url), { cache: "no-store", signal: ctl ? ctl.signal : undefined })
      .then(function (r) {
        if (!r.ok) throw new Error("Máy chủ trả về mã " + r.status + ".");
        return r.text();
      })
      .then(function (t) {
        clearTimeout(timer);
        if (/^\s*<(!doctype|html)/i.test(t)) throw new Error("Link không trả về CSV. Kiểm tra lại bước Công bố lên web.");
        return t;
      }, function (e) { clearTimeout(timer); throw e; });
  }
  function readCache(key, url) {
    try {
      var c = JSON.parse(localStorage.getItem("ktgs:" + key));
      return c && c.url === url ? c : null;
    } catch (e) { return null; }
  }
  function writeCache(key, url, text) {
    try { localStorage.setItem("ktgs:" + key, JSON.stringify({ url: url, text: text, at: Date.now() })); } catch (e) { /* hết chỗ hoặc bị chặn: bỏ qua */ }
  }
  function apply(key, text, info) {
    var list = key === "docs" ? toDocs(text) : toFaqs(text);
    if (key === "docs") docs = list; else faqs = list;
    info.missing = list.missing;
    source[key] = info;
    if (key === "docs") buildDocFilters(); else buildFaqFilter();
    render();
    renderNotice();
  }
  function fallback(key, url, error) {
    var c = readCache(key, url);
    if (c) {
      try { apply(key, c.text, { mode: "cache", at: c.at, error: error }); return; } catch (e) { /* bản lưu hỏng */ }
    }
    apply(key, window.MOCK[key], { mode: "sample", error: error });
  }
  /** Trình duyệt không phân biệt lỗi CORS với lỗi mạng (đều là TypeError), nên nêu cả hai khả năng. */
  function reason(e) {
    if (/^(Máy chủ|Link|Thiếu cột|Tệp CSV)/.test(e.message)) return e.message;
    if (navigator.onLine === false) return "Thiết bị đang mất kết nối mạng.";
    if (e.name === "AbortError") return "Google Sheet phản hồi quá chậm.";
    return "Không kết nối được tới Google Sheet: mạng bị chặn, hoặc Sheet chưa công bố / đã ngừng công bố.";
  }
  function loadOne(key, url) {
    if (!K.isHttp(url)) { apply(key, window.MOCK[key], { mode: "sample" }); return Promise.resolve(); }
    return fetchText(url).then(function (text) {
      apply(key, text, { mode: "live" }); // sai cột thì ném lỗi trước khi lưu
      writeCache(key, url, text);
    }).catch(function (e) {
      if (window.console) console.warn("Không tải được CSV " + key + ":", e);
      fallback(key, url, reason(e));
    });
  }
  function loadAll() {
    if (loading) return Promise.resolve();
    loading = true;
    $("reload").disabled = true;
    $("reload").lastElementChild.textContent = "Đang tải…";
    return Promise.all([loadOne("docs", C.CSV_VAN_BAN_URL), loadOne("faq", C.CSV_FAQ_URL)]).then(function () {
      loading = false;
      lastLoad = Date.now();
      $("reload").disabled = false;
      $("reload").lastElementChild.textContent = "Làm mới";
    });
  }

  /* ---------- Lọc ---------- */
  function inSys(d, sys) { return !sys || (sys === "bieu_mau" ? d.cat === sys : d.sys === sys); }
  function countDocs(sys, level) {
    return docs.filter(function (d) { return inGroup(d) && inSys(d, sys) && (!level || d.level === level); }).length;
  }
  function matchQ(hay, q) {
    return fold(q).split(" ").every(function (w) { return hay.indexOf(w) !== -1; });
  }
  function filterDocs() {
    return docs.filter(function (d) {
      return (view !== "thong-bao" || d.isNew) &&
        inGroup(d) && inSys(d, st.sys) && (!st.level || d.level === st.level) && (!st.cat || d.cat === st.cat) &&
        (!st.status || (st.status === "new" ? d.isNew : d.state === st.status)) &&
        (!st.year || (d.issuedAt && String(d.issuedAt.getFullYear()) === st.year)) &&
        matchQ(d.hay, st.q);
    });
  }
  function filterFaqs(q, cat) {
    return faqs.filter(function (f) { return (!cat || f.cat === cat) && matchQ(f.hay, q); });
  }
  function faqState(f) {
    var s = slug(f.status);
    return FAQ_STATUS[s] ? s : "pending";
  }
  function fillSelect(id, opts, value) {
    if (value && !opts.some(function (o) { return o[0] === value; })) opts = opts.concat([[value, value]]);
    $(id).innerHTML = '<option value="">Tất cả</option>' + opts.map(function (o) {
      return '<option value="' + esc(o[0]) + '">' + esc(o[1]) + "</option>";
    }).join("");
    $(id).value = value;
  }
  function buildDocFilters() {
    var states = Object.keys(STATUS).filter(function (s) { return docs.some(function (d) { return d.state === s; }); });
    fillSelect("f-status", [["new", "Mới cập nhật"]].concat(states.map(function (s) { return [s, STATUS[s][0]]; })), st.status);
    fillSelect("f-group", GROUPS.map(function (g) { return [g[0], g[1]]; }), st.group);
    var years = {};
    docs.forEach(function (d) { if (d.issuedAt) years[d.issuedAt.getFullYear()] = 1; });
    fillSelect("f-year", Object.keys(years).sort().reverse().map(function (y) { return [y, y]; }), st.year);
  }
  function buildFaqFilter() {
    var names = {};
    faqs.forEach(function (f) { if (f.cat) names[f.cat] = catName(f.cat, f.category); });
    fillSelect("faq-field", Object.keys(names).map(function (c) { return [c, names[c]]; }), st.faqCat);
  }

  /* ---------- Hiển thị ---------- */
  function icon(name) { return '<svg aria-hidden="true"><use href="#i-' + name + '"/></svg>'; }
  function rel(label, list, cls) {
    return list.length ? '<p class="rel ' + (cls || "") + '">' + label + " " + list.map(function (no) {
      return '<button type="button" data-doc="' + esc(no) + '">' + esc(no) + "</button>";
    }).join(", ") + "</p>" : "";
  }
  function fileCell(d) {
    if (!d.links) return d.url ? '<span class="tag old">Link tệp chưa đúng</span>' : '<span class="muted">Chưa có tệp</span>';
    var name = esc(d.number || d.title);
    var a = function (cls, href, label, html) {
      return '<a class="' + cls + '" target="_blank" rel="noopener" href="' + esc(href) + '" aria-label="' + esc(label) + " " + name + '">' + html + "</a>";
    };
    if (d.links.folder) return a("btn get", d.links.view, "Mở thư mục", icon("out") + "Mở thư mục");
    if (d.links.external) return a("btn get", d.links.view, "Mở liên kết ngoài " + d.links.external, icon("out") + "Mở liên kết ngoài");
    var text = "Tải file" + (d.format ? " ." + d.format.replace(/^\./, "").toUpperCase() : "") + (d.size ? " (" + d.size + ")" : "");
    return a("btn get", d.links.download, text, icon("down") + esc(text)) + a("view", d.links.view, "Xem", "Xem");
  }
  function docRow(d) {
    var s = STATUS[d.state];
    var label = d.state === "unknown" && d.status ? d.status : s[0];
    var later = d.updatedAt && (!d.issuedAt || K.formatDate(d.updatedAt) !== K.formatDate(d.issuedAt));
    return "<tr><td class=num>" + esc(d.number || "Không số") + "</td>" +
      "<td class=title>" + esc(d.title) +
      rel("Được thay thế bởi", d.replacedBy, "alert") + rel("Được sửa đổi, bổ sung bởi", d.amendedBy, "alert") +
      rel("Thay thế", d.replaces) + rel("Sửa đổi, bổ sung", d.amends) + rel("Liên quan", d.related) + "</td>" +
      "<td class=field>" + (d.cat ? '<span class="pill">' + esc(catName(d.cat, d.category)) + "</span>" : "") +
      (d.level ? "<small>" + esc(LEVELS[d.level]) + "</small>" : "") + "</td>" +
      "<td class=date>" + (d.issuedAt ? K.formatDate(d.issuedAt) : esc(d.issued)) +
      (later ? "<small>Cập nhật " + K.formatDate(d.updatedAt) + "</small>" : "") + "</td>" +
      "<td class=state>" + (d.isNew ? '<span class="tag new">Mới cập nhật</span> ' : "") +
      '<span class="tag ' + s[1] + '">' + esc(label) + "</span></td>" +
      "<td class=file>" + fileCell(d) + "</td></tr>";
  }
  /** Ba bước tiếp nhận, xử lý, giải đáp; bước hiện tại được tô đậm. */
  function steps(f) {
    var keys = Object.keys(FAQ_STATUS), now = keys.indexOf(faqState(f));
    return '<ol class="steps" aria-label="Tiến độ xử lý">' + keys.map(function (k, i) {
      return '<li class="' + (i <= now ? "done" : "") + '"' + (i === now ? ' aria-current="step"' : "") + ">" + FAQ_STATUS[k][0] + "</li>";
    }).join("") + "</ol>";
  }
  function faqItem(f, brief) {
    var s = FAQ_STATUS[faqState(f)];
    var about = [f.ticket, f.unit, f.cat && catName(f.cat, f.category), K.formatDate(f.at)].filter(Boolean).map(esc);
    return "<details><summary><b>" + esc(f.question) + '</b><span class="meta">' +
      '<span class="tag ' + s[1] + '">' + esc(s[0]) + "</span>" +
      (brief ? "" : about.map(function (x) { return "<span>" + x + "</span>"; }).join("")) +
      "</span></summary>" + (brief ? "" : steps(f)) +
      '<div class="answer">' + (f.answer ? esc(f.answer) : "UBKT đang xem xét, nội dung giải đáp sẽ được cập nhật tại đây.") +
      (brief ? '<p class="rel">' + about.join(", ") + "</p>" : "") + "</div></details>";
  }
  function renderNotice() {
    var a = source.docs, b = source.faq;
    if (!a || !b) return;
    var parts = [];
    [[a, "văn bản"], [b, "hỏi - đáp"]].forEach(function (x) {
      var s = x[0];
      if (s.mode === "cache" && s.error) parts.push("Chưa tải được dữ liệu " + x[1] + " mới, đang dùng bản lưu lúc " + K.formatDateTime(new Date(s.at)) + ". " + s.error);
      if (s.mode === "sample" && s.error) parts.push("Chưa tải được dữ liệu " + x[1] + ", đang hiển thị dữ liệu mẫu, không phải văn bản thật. " + s.error);
      if (s.mode === "sample" && !s.error) parts.push("Phần " + x[1] + " đang hiển thị dữ liệu mẫu vì chưa cấu hình link CSV trong config.js.");
      if (s.mode === "live" && s.missing.length) parts.push("Sheet " + x[1] + " thiếu cột: " + s.missing.join(", ") + ".");
    });
    if (a.mode === "sample" && b.mode === "sample" && !a.error && !b.error) parts = ["Trang đang hiển thị dữ liệu mẫu, không phải văn bản thật. Điền link CSV trong config.js để dùng dữ liệu của đơn vị."];
    $("notice").innerHTML = parts.length ? '<div class="notice"><p>' + parts.map(esc).join("<br>") + "</p>" +
      (a.error || b.error ? '<button class="btn line" type="button" id="retry">Thử lại</button>' : "") + "</div>" : "";
    $("fresh").textContent = a.mode === "live" ? "Dữ liệu lúc " + K.formatDateTime(new Date()) : a.mode === "cache" ? "Bản lưu " + K.formatDateTime(new Date(a.at)) : "Dữ liệu mẫu";
  }
  function render() {
    document.body.setAttribute("data-view", view);
    [].forEach.call(document.querySelectorAll("[data-on]"), function (el) {
      el.hidden = el.getAttribute("data-on").split(" ").indexOf(view) === -1;
    });
    [].forEach.call(document.querySelectorAll("nav a, .bell"), function (a) {
      if (a.getAttribute("href") === "#" + view) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current");
    });
    if (source.docs) { renderDocs(); renderHome(); }
    if (source.faq) renderFaqs();
    saveUrl();
  }
  function press(attr, items, on) {
    return items.map(function (t) {
      return '<button type="button" data-' + attr + '="' + t[0] + '" aria-pressed="' + (on === t[0]) + '">' + t[1] +
        (t[2] == null ? "" : " <span class=n>" + t[2] + "</span>") + "</button>";
    }).join("");
  }
  function renderHome() {
    var tile = function (attr, name, ic, n) { return "<a " + attr + ">" + icon(ic) + "<span>" + name + "</span><b>" + n + "</b></a>"; };
    $("groups").innerHTML = GROUPS.map(function (g) {
      return tile('href="#kho" data-group="' + g[0] + '"', g[1], g[2], docs.filter(g[3]).length);
    }).join("") + tile('href="#hoi-dap"', "Hỏi đáp thường gặp", "chat", faqs.filter(function (f) { return f.answer; }).length);
    $("quick-docs").textContent = docs.length + " văn bản Đảng, Nhà nước";
    $("home-docs").innerHTML = docs.slice(0, HOME_ROWS).map(function (d) {
      return '<li><div><p class="no">' + esc(d.number || "Không số") + (d.issuedAt ? "<span>" + K.formatDate(d.issuedAt) + "</span>" : "") +
        (d.isNew ? '<span class="tag new">Mới cập nhật</span>' : "") + (d.state === "active" ? "" : '<span class="tag ' + STATUS[d.state][1] + '">' + STATUS[d.state][0] + "</span>") +
        "</p><p>" + esc(d.title) + '</p></div><div class="file">' + fileCell(d) + "</div></li>";
    }).join("") || '<li class="empty">Kho chưa có văn bản.</li>';
  }
  function renderDocs() {
    var list = filterDocs(), max = PAGE + extra, fresh = docs.filter(function (d) { return d.isNew; }).length;
    var news = view === "thong-bao", filtered = st.q || st.group || st.level || st.cat || st.status || st.year;
    $("kho-h").textContent = news ? "Văn bản mới cập nhật trong " + NEW_DAYS + " ngày" : "Kho văn bản và biểu mẫu";
    $("kho-sub").textContent = news ? "Các văn bản UBKT vừa đăng hoặc sửa đổi." : "Tìm theo số ký hiệu, từ khóa hoặc chọn nhóm bên dưới.";
    $("kho-icon").setAttribute("href", news ? "#i-bell" : "#i-doc");
    var used = [st.group, st.level, st.cat, st.status, st.year].filter(Boolean).length;
    $("filter-count").hidden = !used;
    $("filter-count").textContent = used;
    var none = !docs.length ? "Kho chưa có văn bản."
      : news && !fresh ? "Chưa có văn bản nào được cập nhật trong " + NEW_DAYS + " ngày qua."
      : !countDocs(st.sys, st.level) ? "Kho chưa có văn bản thuộc nhóm này. UBKT sẽ bổ sung khi có văn bản được phép công khai."
      : "Không có văn bản khớp điều kiện tìm. Thử bớt từ khóa hoặc bỏ bộ lọc.";
    $("docs").innerHTML = list.length ? list.slice(0, max).map(docRow).join("") : '<tr><td colspan="6" class="empty">' + none + "</td></tr>";
    $("more").hidden = list.length <= max;
    $("more").textContent = "Xem thêm " + Math.min(PAGE, list.length - max) + " văn bản";

    var pills = [];
    if (st.q) pills.push(["q", "Từ khóa: " + st.q]);
    if (st.group) pills.push(["group", group(st.group)[1]]);
    if (st.status) pills.push(["status", st.status === "new" ? "Mới cập nhật" : STATUS[st.status][0]]);
    if (st.year) pills.push(["year", "Năm " + st.year]);
    var fq = st.q ? filterFaqs(st.q, "").length : 0;
    $("summary").innerHTML = "<span>" + list.length + " tài liệu, mới nhất xếp trước</span>" + pills.map(function (p) {
      return '<button type="button" data-clear="' + p[0] + '" aria-label="Bỏ lọc ' + esc(p[1]) + '">' + esc(p[1]) + " ×</button>";
    }).join("") + (filtered ? '<button type="button" class="clear" data-clear="all">Xóa bộ lọc</button>' : "") +
      (fq ? '<a href="#hoi-dap" data-faq="' + esc(st.q) + '">' + fq + " câu hỏi - đáp cũng khớp</a>" : "");

    $("tabs").innerHTML = press("sys", TABS.map(function (t) { return [t[0], t[1], countDocs(t[0], "")]; }), st.sys);
    $("level-tabs").innerHTML = press("level", [["", "Mọi cấp", countDocs(st.sys, "")]].concat(Object.keys(LEVELS).map(function (l) {
      return [l, LEVELS[l], countDocs(st.sys, l)];
    })), st.level);
    $("chips").innerHTML = press("cat", CHIPS, st.cat);
    $("chips").hidden = st.sys === "bieu_mau";
    $("guides").innerHTML = docs.filter(function (d) { return d.cat === "huong_dan" && d.state !== "expired"; })
      .slice(0, 6).map(function (d) {
        return '<li><button type="button" data-doc="' + esc(d.number || d.title) + '"><span>' + esc(d.title) + "</span><small>" +
          esc([d.number, K.formatDate(d.sortAt)].filter(Boolean).join(", ")) + "</small></button></li>";
      }).join("") || '<li class="muted">Chưa có hướng dẫn.</li>';
    [].forEach.call(document.querySelectorAll("[data-new]"), function (b) { b.hidden = !fresh; b.textContent = fresh; });
  }
  function renderFaqs() {
    var found = filterFaqs(st.faqQ, st.faqCat);
    var list = found.filter(function (f) { return !st.faqStatus || faqState(f) === st.faqStatus; });
    $("faq-tabs").innerHTML = press("fstatus", [["", "Tất cả", found.length]].concat(Object.keys(FAQ_STATUS).map(function (s) {
      return [s, FAQ_STATUS[s][0], found.filter(function (f) { return faqState(f) === s; }).length];
    })), st.faqStatus);
    $("faq").innerHTML = list.map(function (f) { return faqItem(f); }).join("") || '<p class="empty">' + (faqs.length ? "Không có câu hỏi khớp điều kiện tìm." : "Chưa có câu hỏi được đăng công khai. Chọn một nhóm nhiệm vụ ở trên để gửi câu hỏi đầu tiên.") + "</p>";
    // Trang chủ ưu tiên câu đã có giải đáp
    var top = faqs.filter(function (f) { return f.answer; }).concat(faqs.filter(function (f) { return !f.answer; })).slice(0, 4);
    $("faq-side").innerHTML = top.map(function (f) { return faqItem(f, true); }).join("") || '<p class="empty">Chưa có câu hỏi được đăng công khai.</p>';
  }

  /* ---------- Địa chỉ trang: #mục và bộ lọc, để gửi link đã lọc qua Zalo ---------- */
  var URL_KEYS = { q: "q", group: "nhom", sys: "he", level: "cap", cat: "loai", status: "trangthai", year: "nam" };
  function readUrl() {
    var p = new URLSearchParams(location.search);
    Object.keys(URL_KEYS).forEach(function (k) { st[k] = p.get(URL_KEYS[k]) || ""; });
    if (st.status !== "new" && !STATUS[st.status]) st.status = "";
    // Link cũ: ?loai=van_ban, ?loai=bieu_mau
    if (st.cat === "van_ban") { st.sys = "dang"; st.cat = ""; }
    if (st.cat === "bieu_mau") { st.sys = "bieu_mau"; st.cat = ""; }
    if (!CATS[st.cat]) st.cat = "";
    if (st.sys !== "bieu_mau" && !SYS[st.sys]) st.sys = "";
    if (!LEVELS[st.level]) st.level = "";
    if (!group(st.group)) st.group = "";
  }
  function saveUrl() {
    var p = new URLSearchParams();
    Object.keys(URL_KEYS).forEach(function (k) { if (st[k]) p.set(URL_KEYS[k], st[k]); });
    var s = p.toString();
    try { history.replaceState(null, "", location.pathname + (s ? "?" + s : "") + location.hash); } catch (e) { /* mở bằng file:// */ }
  }
  function viewFromHash() {
    var h = location.hash.slice(1);
    return VIEWS.indexOf(h) !== -1 ? h : "trang-chu";
  }

  /* ---------- Sự kiện ---------- */
  var CLEAR = { q: "", group: "", sys: "", level: "", cat: "", status: "", year: "" };
  function update(patch) {
    Object.keys(patch).forEach(function (k) { st[k] = patch[k]; });
    extra = 0;
    if (document.activeElement !== $("q")) $("q").value = st.q;
    $("f-group").value = st.group; $("f-status").value = st.status; $("f-year").value = st.year;
    render();
  }
  /** Mở một mục; không đổi mục thì chỉ cuộn lên đầu nội dung. */
  function go(name) {
    if (viewFromHash() !== name) location.hash = name; // hashchange sẽ vẽ lại
    else showTop();
  }
  function showTop() {
    // Trên điện thoại menu nằm ở cạnh dưới nên không che đầu nội dung
    var nav = document.querySelector("nav"), over = getComputedStyle(nav).position === "fixed" ? 0 : nav.offsetHeight;
    var y = view === "trang-chu" ? 0 : document.querySelector("main").getBoundingClientRect().top + window.pageYOffset - over;
    if (window.pageYOffset > y) window.scrollTo(0, y);
  }
  function openDoc(no) {
    if (!docs.some(function (d) { return [d.number, d.id, d.title].map(fold).indexOf(fold(no)) !== -1; })) {
      toast("Văn bản " + no + " chưa có trong kho.");
      return;
    }
    update(Object.assign({}, CLEAR, { q: no }));
    go("kho");
  }
  var toastTimer;
  function toast(msg) {
    $("toast").textContent = msg;
    $("toast").className = "on";
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { $("toast").className = ""; }, 4500);
  }
  function closeAsk() {
    if ($("ask-dialog").close) $("ask-dialog").close(); else $("ask-dialog").removeAttribute("open");
  }
  /** Mở lời nhắc trước khi gửi; đã chọn nhóm nhiệm vụ thì điền sẵn vào Google Form. */
  function openAsk(i) {
    var g = ASK[i], url = String(C.GOOGLE_FORM_URL || "").trim();
    $("ask-group").hidden = !g;
    $("ask-group").textContent = g ? "Nhóm nhiệm vụ: " + g[0] : "";
    if (K.isHttp(url)) {
      var link = new URL(url);
      if (g && C.FORM_O_LINH_VUC) link.searchParams.set(C.FORM_O_LINH_VUC, g[3]);
      if (g && C.FORM_O_NOI_DUNG) link.searchParams.set(C.FORM_O_NOI_DUNG, "[" + g[0] + "] ");
      $("ask-go").href = link.href;
    }
    if ($("ask-dialog").showModal) $("ask-dialog").showModal(); else $("ask-dialog").setAttribute("open", "");
  }
  /** Kiểm tra lại ngay trước khi mở: còn mạng, và hỏi lại nếu link không thuộc Google Drive. */
  function checkBeforeOpen(e, a) {
    if (navigator.onLine === false) {
      e.preventDefault();
      toast("Thiết bị đang mất kết nối mạng, chưa mở được tệp.");
      return;
    }
    var link = K.driveLinks(a.href);
    if (!link || (link.external && !window.confirm("Liên kết này dẫn tới " + link.external + ", không phải Google Drive của UBKT. Bạn có muốn mở không?"))) e.preventDefault();
  }
  function refocus(sel) { var el = document.querySelector(sel); if (el) el.focus(); }

  document.addEventListener("click", function (e) {
    var t = e.target.closest("button, a");
    if (!t) return;
    var ds = t.dataset;
    if (ds.scroll != null) { e.preventDefault(); document.querySelector(t.getAttribute("href")).scrollIntoView(); return; }
    if (t.id === "to-top") { window.scrollTo({ top: 0, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }); return; }
    if (t.id === "filter-toggle") { t.setAttribute("aria-expanded", $("filters").classList.toggle("open")); return; }
    if (t.closest("nav, .bell, .brand") && t.tagName === "A") {
      update(CLEAR);
      if (t.getAttribute("href") === "#" + view) { e.preventDefault(); showTop(); }
    }
    else if (ds.group != null || ds.sys != null || ds.level != null || ds.cat != null) {
      var box = t.closest("#tabs, #level-tabs, #chips"), patch = {};
      ["group", "sys", "level", "cat"].forEach(function (k) { if (ds[k] != null) patch[k] = ds[k]; });
      if (ds.sys === "bieu_mau") patch.cat = "";
      update(box ? patch : Object.assign({}, CLEAR, patch));
      if (box) refocus("#" + box.id + ' [aria-pressed="true"]');
    }
    else if (ds.fstatus != null) { st.faqStatus = ds.fstatus; renderFaqs(); refocus('#faq-tabs [aria-pressed="true"]'); }
    else if (ds.q) { update(Object.assign({}, CLEAR, { q: ds.q })); go("kho"); }
    else if (ds.faq) { st.faqQ = $("faq-q").value = ds.faq; st.faqCat = $("faq-field").value = st.faqStatus = ""; renderFaqs(); }
    else if (ds.doc) openDoc(ds.doc);
    else if (ds.clear === "all") update(CLEAR);
    else if (ds.clear) { var one = {}; one[ds.clear] = ""; update(one); }
    else if (t.id === "more") { extra += PAGE; renderDocs(); }
    else if (t.id === "reload" || t.id === "retry") loadAll().then(function () {
      var ok = source.docs.mode === "live" && source.faq.mode === "live";
      toast(ok ? "Đã tải dữ liệu mới nhất." : "Chưa có đủ dữ liệu trực tuyến, xem thông báo đầu trang.");
    });
    else if (ds.ask != null) openAsk(ds.ask);
    else if (t.id === "ask-close" || t.id === "ask-go") closeAsk();
    else if (t.closest(".file") && source.docs.mode === "sample") {
      e.preventDefault();
      toast("Đây là dữ liệu mẫu nên chưa có tệp thật để mở.");
    }
    else if (t.closest(".file")) checkBeforeOpen(e, t);
  });
  $("ask-dialog").addEventListener("click", function (e) { if (e.target === this) closeAsk(); });
  $("search").addEventListener("submit", function (e) {
    e.preventDefault();
    $("q").blur();
    update({ q: $("q").value.trim() });
    $("v-kho").scrollIntoView({ block: "nearest" });
  });
  $("home-search").addEventListener("submit", function (e) {
    e.preventDefault();
    update(Object.assign({}, CLEAR, { q: $("home-q").value.trim() }));
    $("home-q").value = "";
    go("kho");
  });
  var typing;
  $("q").addEventListener("input", function () {
    clearTimeout(typing);
    typing = setTimeout(function () { update({ q: $("q").value.trim() }); }, 180);
  });
  $("faq-q").addEventListener("input", function () { st.faqQ = this.value.trim(); renderFaqs(); });
  $("faq-field").addEventListener("change", function () { st.faqCat = this.value; renderFaqs(); });
  [["f-group", "group"], ["f-status", "status"], ["f-year", "year"]].forEach(function (x) {
    $(x[0]).addEventListener("change", function () { var p = {}; p[x[1]] = this.value; update(p); });
  });
  window.addEventListener("scroll", function () { $("to-top").hidden = window.pageYOffset < 900; }, { passive: true });
  window.addEventListener("hashchange", function () { view = viewFromHash(); extra = 0; render(); showTop(); });
  document.addEventListener("visibilitychange", function () {
    var configured = K.isHttp(C.CSV_VAN_BAN_URL) || K.isHttp(C.CSV_FAQ_URL);
    if (!document.hidden && configured && lastLoad && Date.now() - lastLoad > FRESH_MS) loadAll();
  });

  /* ---------- Khởi động ---------- */
  readUrl();
  view = viewFromHash();
  $("q").value = st.q;
  $("ask-groups").innerHTML = ASK.map(function (g, i) {
    return '<button type="button" data-ask="' + i + '">' + icon(g[2]) + "<span><b>" + g[0] + "</b><small>" + g[1] + "</small></span></button>";
  }).join("");
  if (!K.isHttp(C.GOOGLE_FORM_URL)) { $("ask-go").hidden = true; $("ask-missing").hidden = false; }
  // Có hệ thống đăng nhập thì thay biểu mẫu báo cáo cũ
  if (C.BAO_CAO_DANG_NHAP && K.isHttp(C.BAO_CAO_API_URL)) { $("bc-moi").hidden = false; $("bc-cu").hidden = true; }
  var lh = C.LIEN_HE || {};
  $("contact").textContent = [lh.dia_chi, lh.dien_thoai && "Điện thoại: " + lh.dien_thoai, lh.email && "Email: " + lh.email].filter(Boolean).join(" • ");
  // Có bản lưu thì hiện ngay trong lúc chờ mạng
  [["docs", C.CSV_VAN_BAN_URL], ["faq", C.CSV_FAQ_URL]].forEach(function (x) {
    var c = K.isHttp(x[1]) && readCache(x[0], x[1]);
    if (c) { try { apply(x[0], c.text, { mode: "cache", at: c.at }); } catch (e) { /* bỏ bản lưu hỏng */ } }
  });
  loadAll();
})();
