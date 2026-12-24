/* Tạo tệp Excel (.xlsx) đã định dạng sẵn ngay trên trình duyệt, không cần thư viện ngoài và không gửi số liệu đi đâu. */
(function () {
  "use strict";
  // Thứ tự kiểu ô khớp với cellXfs trong tệp kiểu bên dưới
  var K = { thuong: 0, coQuan: 1, tieuDe: 2, phu: 3, dau: 4, chu: 5, giua: 6, so: 7, tongChu: 8, tongSo: 9, nhom: 10, do_: 11, xanh: 12, muc: 13 };
  function x(s) { return String(s).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/g, "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); }
  function cot(n) { var s = ""; for (n++; n; n = Math.floor((n - 1) / 26)) s = String.fromCharCode(65 + (n - 1) % 26) + s; return s; }

  function kieu() {
    var font = function (co, mau, dam, nghieng) { return "<font>" + (dam ? "<b/>" : "") + (nghieng ? "<i/>" : "") + '<sz val="' + co + '"/><color rgb="FF' + mau + '"/><name val="Times New Roman"/><family val="1"/></font>'; };
    var nen = function (m) { return '<fill><patternFill patternType="solid"><fgColor rgb="FF' + m + '"/><bgColor indexed="64"/></patternFill></fill>'; };
    var canh = function (c) { return "<" + c + ' style="thin"><color rgb="FF9AA7B8"/></' + c + ">"; };
    var o = function (f, n, v, ngang, dang) { return '<xf numFmtId="' + (dang || 0) + '" fontId="' + f + '" fillId="' + n + '" borderId="' + v + '" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="' + ngang + '" vertical="center"' + (v ? ' wrapText="1"' + (ngang === "left" ? ' indent="1"' : "") : "") + "/></xf>"; };
    return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' +
      '<fonts count="8">' + font(12, "17243A") + font(12, "17243A", 1) + font(16, "B01218", 1) + font(12, "56637A", 0, 1) + font(12, "B01218", 1) + font(12, "A01717") + font(12, "1B6B3A") + font(13, "17243A", 1) + "</fonts>" +
      '<fills count="5"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill>' + nen("DCE6F2") + nen("FFF4D6") + nen("F6F8FB") + "</fills>" +
      '<borders count="2"><border><left/><right/><top/><bottom/><diagonal/></border><border>' + ["left", "right", "top", "bottom"].map(canh).join("") + "<diagonal/></border></borders>" +
      '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="14">' +
      o(0, 0, 0, "general") + o(1, 0, 0, "left") + o(2, 0, 0, "left") + o(3, 0, 0, "left") + o(1, 2, 1, "center") + o(0, 0, 1, "left") + o(0, 0, 1, "center") + o(0, 0, 1, "center", 3) +
      o(1, 3, 1, "left") + o(1, 3, 1, "center", 3) + o(4, 4, 1, "left") + o(5, 0, 1, "left") + o(6, 0, 1, "left") + o(7, 0, 0, "left") +
      '</cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>';
  }

  /** Một trang tính. rong: độ rộng từng cột, tính theo số ký tự. */
  function Trang(ten, rong) { this.ten = ten; this.rong = rong; this.dong = []; this.gop = []; this.loc = ""; this.giu = 0; this.lap = null; }
  Trang.prototype = {
    /** o: mảng [giá trị, kiểu, công thức] theo từng cột; null là ô trống. Trả về số thứ tự dòng, tính từ 1. */
    them: function (o, cao) { this.dong.push({ o: o, cao: cao }); return this.dong.length; },
    dauTrang: function (tieuDe, phu) {
      this.them([["ĐẢNG ỦY XÃ NINH SƠN - ỦY BAN KIỂM TRA", K.coQuan]], 20); this.them([[tieuDe, K.tieuDe]], 28); this.them([[phu, K.phu]], 20); this.them([], 8);
    },
    cao: function (d) { // số dòng chữ ước tính trong ô, để chữ dài không bị che
      var r = this.rong, n = 1;
      d.o.forEach(function (c, i) {
        if (!c || typeof c[0] !== "string" || c[3]) return;
        var w = Math.max(4, r[i] - (c[1] === K.dau || c[1] === K.giua ? 1.5 : 2.5)) / (c[1] === K.dau || c[1] === K.tongChu ? 1.1 : 0.92), dem = 0;
        c[0].split("\n").forEach(function (doan) { var dai = 0; dem++; doan.split(" ").forEach(function (tu) { if (dai && dai + 1 + tu.length > w) { dem++; dai = 0; } dai += (dai ? 1 : 0) + tu.length; while (dai > w) { dem++; dai -= w; } }); });
        n = Math.max(n, dem);
      });
      return Math.min(409, n * 16.5 + 6);
    },
    xml: function (dau) {
      var t = this, nhieu = t.rong.length;
      return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetPr><pageSetUpPr fitToPage="1"/></sheetPr><dimension ref="A1:' + cot(nhieu - 1) + Math.max(1, t.dong.length) + '"/>' +
        '<sheetViews><sheetView showGridLines="0"' + (dau ? ' tabSelected="1"' : "") + ' workbookViewId="0">' + (t.giu ? '<pane ySplit="' + t.giu + '" topLeftCell="A' + (t.giu + 1) + '" activePane="bottomLeft" state="frozen"/><selection pane="bottomLeft" activeCell="A' + (t.giu + 1) + '" sqref="A' + (t.giu + 1) + '"/>' : "") + "</sheetView></sheetViews>" +
        '<sheetFormatPr defaultRowHeight="18"/><cols>' + t.rong.map(function (w, i) { return '<col min="' + (i + 1) + '" max="' + (i + 1) + '" width="' + w + '" customWidth="1"/>'; }).join("") + "</cols><sheetData>" +
        t.dong.map(function (d, i) {
          return '<row r="' + (i + 1) + '" ht="' + (d.cao || t.cao(d)) + '" customHeight="1">' + d.o.map(function (c, j) {
            if (!c) return "";
            var r = '<c r="' + cot(j) + (i + 1) + '" s="' + (c[1] || 0) + '"';
            if (c[2]) return r + "><f>" + x(c[2]) + "</f><v>" + c[0] + "</v></c>";
            if (typeof c[0] === "number") return r + "><v>" + c[0] + "</v></c>";
            return c[0] === "" || c[0] == null ? r + "/>" : r + ' t="inlineStr"><is><t xml:space="preserve">' + x(c[0]) + "</t></is></c>";
          }).join("") + "</row>";
        }).join("") + "</sheetData>" + (t.loc ? '<autoFilter ref="' + t.loc + '"/>' : "") +
        (t.gop.length ? '<mergeCells count="' + t.gop.length + '">' + t.gop.map(function (g) { return '<mergeCell ref="' + g + '"/>'; }).join("") + "</mergeCells>" : "") +
        '<pageMargins left="0.4" right="0.4" top="0.5" bottom="0.6" header="0.3" footer="0.3"/><pageSetup paperSize="9" orientation="landscape" fitToWidth="1" fitToHeight="0"/><headerFooter><oddFooter>&amp;C&amp;"Times New Roman,Regular"Trang &amp;P/&amp;N</oddFooter></headerFooter></worksheet>';
    }
  };

  /** Bảng danh sách. cot: [tên cột, độ rộng, kiểu ("chu", "giua", "so"), có cộng tổng không]. Tự thêm cột TT, lọc, dòng tổng. */
  function danhSach(ten, tieuDe, phu, cots, ds) {
    cots = [["TT", 6, "giua"]].concat(cots);
    var t = new Trang(ten, cots.map(function (c) { return c[1]; })), cuoi = cot(cots.length - 1);
    t.dauTrang(tieuDe, phu);
    var h = t.them(cots.map(function (c) { return [c[0], K.dau]; }));
    ds.forEach(function (r, i) { t.them([i + 1].concat(r).map(function (v, j) { return [v, K[cots[j][2]]]; })); });
    t.giu = h; t.lap = [h, h]; t.loc = "A" + h + ":" + cuoi + (h + ds.length);
    if (cots.some(function (c) { return c[3]; })) {
      var dau = 0; while (!cots[dau][3]) dau++;
      var n = t.them(cots.map(function (c, j) {
        if (!c[3]) return [j ? "" : "Tổng cộng", K.tongChu, "", true];
        return [ds.reduce(function (s, r) { return s + (Number(r[j - 1]) || 0); }, 0), K.tongSo, "SUBTOTAL(109," + cot(j) + (h + 1) + ":" + cot(j) + (h + ds.length) + ")"];
      }), 24);
      if (dau > 1) t.gop.push("A" + n + ":" + cot(dau - 1) + n);
    }
    return t;
  }

  /** Chép một bảng đang hiện trên trang web vào trang tính, giữ ô gộp; bỏ các ô không in. */
  function chepBang(t, bang) {
    var dau = t.dong.length, luoi = [], soCot = 0, hetDau = 0;
    [].forEach.call(bang.rows, function (tr, i) {
      luoi[i] = luoi[i] || []; var c = 0, phan = tr.parentNode.nodeName;
      if (phan === "THEAD") hetDau = i + 1;
      [].forEach.call(tr.cells, function (td) {
        if (td.classList.contains("khong-in")) return;
        while (luoi[i][c]) c++;
        var b = td.cloneNode(true); [].forEach.call(b.querySelectorAll("small"), function (s) { s.textContent = "\n" + s.textContent; });
        var chu = b.textContent.trim(), so = td.nodeName === "TD" && /^\d+$/.test(chu), nhom = tr.classList.contains("nhom") || td.colSpan > 3 && phan === "TBODY";
        var k = phan === "THEAD" ? K.dau : phan === "TFOOT" ? (so ? K.tongSo : K.tongChu) : nhom ? K.nhom : so ? (td.classList.contains("cong") ? K.tongSo : K.so) : /^(Chưa gửi|Trả lại)/.test(chu) ? K.do_ : /^Đã tiếp nhận/.test(chu) ? K.xanh : K.chu;
        var rong = phan === "THEAD" ? td.colSpan : Math.min(td.colSpan, soCot - c), cao = td.rowSpan; // dòng nhóm trên web gộp cả cột không in
        for (var a = 0; a < cao; a++) { luoi[i + a] = luoi[i + a] || []; for (var e = 0; e < rong; e++) luoi[i + a][c + e] = [a || e ? "" : so ? Number(chu) : chu, k, "", rong > 1]; }
        if (rong > 1 || cao > 1) t.gop.push(cot(c) + (dau + i + 1) + ":" + cot(c + rong - 1) + (dau + i + cao));
        c += rong; soCot = Math.max(soCot, c);
      });
    });
    luoi.forEach(function (r, i) { t.them(r, i < hetDau && hetDau > 1 ? (i ? 40 : 24) : 0); });
    return { dau: dau + 1, hetDau: dau + hetDau, soCot: soCot };
  }

  /* ---------- Gói tệp ---------- */
  var BANG_CRC = []; for (var i = 0; i < 256; i++) { var c = i; for (var j = 0; j < 8; j++) c = c & 1 ? (c >>> 1) ^ 0xEDB88320 : c >>> 1; BANG_CRC[i] = c >>> 0; }
  function crc(b) { var r = 0xFFFFFFFF; for (var n = 0; n < b.length; n++) r = BANG_CRC[(r ^ b[n]) & 255] ^ (r >>> 8); return (r ^ 0xFFFFFFFF) >>> 0; }
  function so(ds) { var b = []; ds.forEach(function (d) { for (var n = 0; n < d[1]; n++) b.push((d[0] >>> (8 * n)) & 255); }); return new Uint8Array(b); }
  function nen(tep, loai) {
    var ra = [], muc = [], vt = 0, d = new Date(), ngay = ((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate(), gio = (d.getHours() << 11) | (d.getMinutes() << 5);
    tep.forEach(function (f) {
      var ten = new TextEncoder().encode(f[0]), b = f[1] instanceof Uint8Array ? f[1] : new TextEncoder().encode(f[1]), chung = [[20, 2], [0x800, 2], [0, 2], [gio, 2], [ngay, 2], [crc(b), 4], [b.length, 4], [b.length, 4], [ten.length, 2], [0, 2]];
      var h = so([[0x04034b50, 4]].concat(chung)); ra.push(h, ten, b);
      muc.push(so([[0x02014b50, 4], [20, 2]].concat(chung, [[0, 2], [0, 2], [0, 2], [0, 4], [vt, 4]])), ten); vt += h.length + ten.length + b.length;
    });
    var dai = muc.reduce(function (s, b) { return s + b.length; }, 0);
    return new Blob(ra.concat(muc, [so([[0x06054b50, 4], [0, 2], [0, 2], [tep.length, 2], [tep.length, 2], [dai, 4], [vt, 4], [0, 2]])]), { type: loai || "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
  }
  function taiVe(b, ten) { var a = document.createElement("a"); a.href = URL.createObjectURL(b); a.download = ten; a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 5000); }
  function tai(trang, ten) {
    var P = "http://schemas.openxmlformats.org/package/2006/", R = "http://schemas.openxmlformats.org/officeDocument/2006/relationships", D = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>', M = "application/vnd.openxmlformats-officedocument.spreadsheetml.";
    var lap = trang.map(function (t, i) { return (t.loc ? '<definedName name="_xlnm._FilterDatabase" localSheetId="' + i + '" hidden="1">\'' + x(t.ten) + "'!" + t.loc.replace(/([A-Z]+)(\d+)/g, "$$$1$$$2") + "</definedName>" : "") + (t.lap ? '<definedName name="_xlnm.Print_Titles" localSheetId="' + i + '">\'' + x(t.ten) + "'!$" + t.lap[0] + ":$" + t.lap[1] + "</definedName>" : ""); }).join("");
    var b = nen([
      ["[Content_Types].xml", D + '<Types xmlns="' + P + 'content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="' + M + 'sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="' + M + 'styles+xml"/>' + trang.map(function (t, i) { return '<Override PartName="/xl/worksheets/sheet' + (i + 1) + '.xml" ContentType="' + M + 'worksheet+xml"/>'; }).join("") + "</Types>"],
      ["_rels/.rels", D + '<Relationships xmlns="' + P + 'relationships"><Relationship Id="rId1" Type="' + R + '/officeDocument" Target="xl/workbook.xml"/></Relationships>'],
      ["xl/workbook.xml", D + '<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="' + R + '"><sheets>' + trang.map(function (t, i) { return '<sheet name="' + x(t.ten) + '" sheetId="' + (i + 1) + '" r:id="rId' + (i + 1) + '"/>'; }).join("") + "</sheets>" + (lap ? "<definedNames>" + lap + "</definedNames>" : "") + "</workbook>"],
      ["xl/_rels/workbook.xml.rels", D + '<Relationships xmlns="' + P + 'relationships">' + trang.map(function (t, i) { return '<Relationship Id="rId' + (i + 1) + '" Type="' + R + '/worksheet" Target="worksheets/sheet' + (i + 1) + '.xml"/>'; }).join("") + '<Relationship Id="rId' + (trang.length + 1) + '" Type="' + R + '/styles" Target="styles.xml"/></Relationships>'],
      ["xl/styles.xml", kieu()]
    ].concat(trang.map(function (t, i) { return ["xl/worksheets/sheet" + (i + 1) + ".xml", t.xml(!i)]; })));
    taiVe(b, ten + ".xlsx");
  }
  window.EXCEL = { K: K, Trang: Trang, danhSach: danhSach, chepBang: chepBang, tai: tai, nen: nen, taiVe: taiVe };
})();
