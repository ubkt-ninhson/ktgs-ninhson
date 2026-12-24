/* Tạo tệp Word (.docx) đúng thể thức văn bản của Đảng ngay trên trình duyệt. Nội dung do máy chủ trả về; tệp này chỉ trình bày. */
(function () {
  "use strict";
  function x(s) { return String(s).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/g, "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); }
  var W = ' xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"', D = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
  /** Một đoạn chữ. k: d đậm, n nghiêng, g gạch chân, co cỡ chữ (điểm). */
  function r(chu, k) { k = k || {}; return "<w:r><w:rPr>" + (k.d ? "<w:b/>" : "") + (k.n ? "<w:i/>" : "") + (k.co ? '<w:sz w:val="' + k.co * 2 + '"/><w:szCs w:val="' + k.co * 2 + '"/>' : "") + (k.g ? '<w:u w:val="single"/>' : "") + '</w:rPr><w:t xml:space="preserve">' + x(chu) + "</w:t></w:r>"; }
  function p(trong, canh, them) { return "<w:p><w:pPr>" + (them || "") + '<w:jc w:val="' + canh + '"/></w:pPr>' + trong + "</w:p>"; }
  var CACH = '<w:spacing w:before="120" w:after="0" w:line="360" w:lineRule="exact"/>', LUI = '<w:ind w:firstLine="567"/>';
  // Cấp đề mục: đậm, nghiêng
  var CAP = { 1: { d: 1 }, 2: { d: 1 }, 3: { d: 1, n: 1 }, 4: { n: 1 }, 5: {} };
  // Chú thích cuối trang của văn bản đang tạo; số thứ tự bắt đầu từ 1
  var chuThich = [];
  var SO_TREN = '<w:vertAlign w:val="superscript"/>';
  /** Đoạn có chú thích: o[2] = { sau: vị trí chèn số, chu: lời chú thích }. */
  function coChuThich(o) { chuThich.push(o[2].chu); return r(o[1].slice(0, o[2].sau)) + "<w:r><w:rPr>" + SO_TREN + '</w:rPr><w:footnoteReference w:id="' + chuThich.length + '"/></w:r>' + r(o[1].slice(o[2].sau)); }
  function tepChuThich() {
    var ke = function (id, loai, the) { return '<w:footnote w:type="' + loai + '" w:id="' + id + '"><w:p><w:r><w:' + the + "/></w:r></w:p></w:footnote>"; };
    return D + "<w:footnotes" + W + ">" + ke(-1, "separator", "separator") + ke(0, "continuationSeparator", "continuationSeparator") +
      chuThich.map(function (c, i) { return '<w:footnote w:id="' + (i + 1) + '">' + p("<w:r><w:rPr>" + '<w:sz w:val="22"/>' + SO_TREN + "</w:rPr><w:footnoteRef/></w:r>" + r(" " + c, { co: 11 }), "both") + "</w:footnote>"; }).join("") + "</w:footnotes>";
  }
  function than(o) {
    if (o[0] === "cham") return p('<w:r><w:tab/></w:r>', "left", '<w:tabs><w:tab w:val="right" w:leader="dot" w:pos="9355"/></w:tabs>' + CACH + LUI);
    if (o[0] === "p") return p(o[2] ? coChuThich(o) : r(o[1]), "both", CACH + LUI);
    return p(r(o[1], CAP[o[0]]), "both", "<w:keepNext/>" + CACH + LUI + "");
  }
  function o(rong, trong) { return '<w:tc><w:tcPr><w:tcW w:w="' + rong + '" w:type="dxa"/></w:tcPr>' + trong + "</w:tc>"; }
  function bang(a, b, trai, phai) {
    return '<w:tbl><w:tblPr><w:tblW w:w="' + (a + b) + '" w:type="dxa"/><w:tblLayout w:type="fixed"/><w:tblCellMar><w:left w:w="0" w:type="dxa"/><w:right w:w="0" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid><w:gridCol w:w="' + a + '"/><w:gridCol w:w="' + b + '"/></w:tblGrid><w:tr><w:trPr><w:cantSplit/></w:trPr>' + o(a, trai) + o(b, phai) + "</w:tr></w:tbl>";
  }
  function noiDung(v) {
    var g = function (chu, k, them) { return p(r(chu, k), "center", them); }, truoc = function (n) { return '<w:spacing w:before="' + n + '" w:after="0"/>'; };
    var h = bang(4450, 4905, g(v.tren) + g(v.duoi, { d: 1 }) + g("*") + g(v.so), g("ĐẢNG CỘNG SẢN VIỆT NAM", { d: 1, co: 15, g: 1 }) + g(v.ngay, { n: 1 }, truoc(240)));
    h += g(v.loai, { d: 1, co: 16 }, truoc(360)) + v.trichYeu.map(function (t) { return g(t, { d: 1 }); }).join("") + g("-----");
    h += v.than.map(than).join("") + p("", "left");
    h += bang(4450, 4905, p(r("Nơi nhận:", { g: 1 }), "left") + v.noiNhan.map(function (t) { return p(r(t, { co: 12 }), "left"); }).join(""), g(v.ky[0], { d: 1 }) + g(v.ky[1]) + g("") + g("") + g("") + g(""));
    // Đoạn cuối bắt buộc sau bảng, thu nhỏ để không đẩy thêm trang
    return h + '<w:p><w:pPr><w:spacing w:before="0" w:after="0" w:line="20" w:lineRule="exact"/><w:rPr><w:sz w:val="2"/></w:rPr></w:pPr></w:p>';
  }
  function tai(v) {
    var P = "http://schemas.openxmlformats.org/package/2006/", R = "http://schemas.openxmlformats.org/officeDocument/2006/relationships", M = "application/vnd.openxmlformats-officedocument.wordprocessingml.", F = '<w:rFonts w:ascii="Times New Roman" w:hAnsi="Times New Roman" w:eastAsia="Times New Roman" w:cs="Times New Roman"/>';
    chuThich = []; var nd = noiDung(v), co = chuThich.length > 0;
    var b = EXCEL.nen([
      ["[Content_Types].xml", D + '<Types xmlns="' + P + 'content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="' + M + 'document.main+xml"/><Override PartName="/word/styles.xml" ContentType="' + M + 'styles+xml"/><Override PartName="/word/header1.xml" ContentType="' + M + 'header+xml"/>' + (co ? '<Override PartName="/word/footnotes.xml" ContentType="' + M + 'footnotes+xml"/><Override PartName="/word/settings.xml" ContentType="' + M + 'settings+xml"/>' : "") + '</Types>'],
      ["_rels/.rels", D + '<Relationships xmlns="' + P + 'relationships"><Relationship Id="rId1" Type="' + R + '/officeDocument" Target="word/document.xml"/></Relationships>'],
      ["word/_rels/document.xml.rels", D + '<Relationships xmlns="' + P + 'relationships"><Relationship Id="rId1" Type="' + R + '/styles" Target="styles.xml"/><Relationship Id="rId2" Type="' + R + '/header" Target="header1.xml"/>' + (co ? '<Relationship Id="rId3" Type="' + R + '/footnotes" Target="footnotes.xml"/><Relationship Id="rId4" Type="' + R + '/settings" Target="settings.xml"/>' : "") + '</Relationships>'],
      ["word/styles.xml", D + "<w:styles" + W + "><w:docDefaults><w:rPrDefault><w:rPr>" + F + '<w:sz w:val="28"/><w:szCs w:val="28"/><w:lang w:val="vi-VN"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:before="0" w:after="0" w:line="240" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults><w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:rPr>' + F + '<w:sz w:val="28"/></w:rPr></w:style></w:styles>'],
      ["word/header1.xml", D + "<w:hdr" + W + ">" + p('<w:r><w:fldChar w:fldCharType="begin"/></w:r><w:r><w:instrText xml:space="preserve"> PAGE </w:instrText></w:r><w:r><w:fldChar w:fldCharType="separate"/></w:r><w:r><w:t>2</w:t></w:r><w:r><w:fldChar w:fldCharType="end"/></w:r>', "center") + "</w:hdr>"],
      ["word/document.xml", D + "<w:document" + W + ' xmlns:r="' + R + '"><w:body>' + nd + '<w:sectPr><w:headerReference w:type="default" r:id="rId2"/><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1134" w:right="850" w:bottom="1134" w:left="1701" w:header="567" w:footer="567" w:gutter="0"/><w:titlePg/></w:sectPr></w:body></w:document>']
    ].concat(co ? [["word/footnotes.xml", tepChuThich()], ["word/settings.xml", D + "<w:settings" + W + '><w:footnotePr><w:footnote w:id="-1"/><w:footnote w:id="0"/></w:footnotePr><w:compat><w:compatSetting w:name="compatibilityMode" w:uri="http://schemas.microsoft.com/office/word" w:val="15"/></w:compat></w:settings>']] : []), M + "document");
    EXCEL.taiVe(b, v.ten + ".docx");
  }
  window.WORD = { tai: tai };
})();
