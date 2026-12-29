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
  /** Bảng số liệu trong văn bản. b: { rong, cot, dong: [{ d: đậm, o: [...] }] }; dòng tiêu đề lặp lại khi sang trang. */
  function bangSo(b) {
    var vien = ["top", "left", "bottom", "right", "insideH", "insideV"].map(function (c) { return "<w:" + c + ' w:val="single" w:sz="4" w:space="0" w:color="auto"/>'; }).join("");
    var hang = function (ds, dam, dau) { return "<w:tr><w:trPr><w:cantSplit/>" + (dau ? "<w:tblHeader/>" : "") + "</w:trPr>" + ds.map(function (c, i) { return o(b.rong[i], p(r(c, { d: dam }), dau || i !== 1 ? "center" : "left", '<w:spacing w:before="40" w:after="40"/>')); }).join("") + "</w:tr>"; };
    return '<w:p><w:pPr><w:keepNext/><w:spacing w:before="0" w:after="0" w:line="120" w:lineRule="exact"/></w:pPr></w:p><w:tbl><w:tblPr><w:tblW w:w="' + b.rong.reduce(function (s, n) { return s + n; }, 0) + '" w:type="dxa"/><w:tblBorders>' + vien + '</w:tblBorders><w:tblLayout w:type="fixed"/><w:tblCellMar><w:left w:w="50" w:type="dxa"/><w:right w:w="50" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid>' +
      b.rong.map(function (n) { return '<w:gridCol w:w="' + n + '"/>'; }).join("") + "</w:tblGrid>" + hang(b.cot, 1, true) + b.dong.map(function (d) { return hang(d.o, d.d); }).join("") + "</w:tbl>";
  }
  function than(o) {
    if (o[0] === "bang") return bangSo(o[1]);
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
  /** Phiếu giao tài khoản: mỗi nơi một trang. ds: [{ ma, ten, mk }] */
  function phieu(ds, url, ngay) {
    var cach = function (n) { return '<w:spacing w:before="' + n + '" w:after="0"/>'; }, vien = ["top", "left", "bottom", "right", "insideH", "insideV"].map(function (c) { return "<w:" + c + ' w:val="single" w:sz="4" w:space="0" w:color="auto"/>'; }).join("");
    return ds.map(function (t, i) {
      var g = function (chu, k, them) { return p(r(chu, k), "center", them); };
      var dong = [["Đơn vị, cá nhân", t.ten], ["Địa chỉ trang", url], ["Tên đăng nhập", t.ma, 16], ["Mật khẩu tạm", t.mk, 16], ["Ngày cấp", ngay]].map(function (x) {
        return "<w:tr><w:trPr><w:cantSplit/></w:trPr>" + o(2700, p(r(x[0]), "left")) + o(6655, p(r(x[1], x[2] ? { d: 1, co: x[2] } : {}), "left")) + "</w:tr>";
      }).join("");
      return g("ĐẢNG ỦY XÃ NINH SƠN", {}, i ? "<w:pageBreakBefore/>" : "") + g("ỦY BAN KIỂM TRA", { d: 1 }) + g("PHIẾU GIAO TÀI KHOẢN", { d: 1, co: 16 }, cach(360)) + g("Hệ thống báo cáo kiểm tra, giám sát, kỷ luật đảng", { d: 1 }) + p("", "left") +
        '<w:tbl><w:tblPr><w:tblW w:w="9355" w:type="dxa"/><w:tblBorders>' + vien + '</w:tblBorders><w:tblLayout w:type="fixed"/><w:tblCellMar><w:top w:w="100" w:type="dxa"/><w:left w:w="120" w:type="dxa"/><w:bottom w:w="100" w:type="dxa"/><w:right w:w="120" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid><w:gridCol w:w="2700"/><w:gridCol w:w="6655"/></w:tblGrid>' + dong + "</w:tbl>" +
        p(r("Cách dùng", { d: 1 }), "both", cach(240)) + [
          "1. Mở địa chỉ trang, nhập đúng tên đăng nhập và mật khẩu tạm, kể cả dấu gạch nối. Nhập sai 5 lần thì tài khoản tạm khóa 15 phút.",
          "2. Lần đăng nhập đầu, hệ thống yêu cầu đổi mật khẩu, rồi khai họ tên, chức vụ người sử dụng. Mật khẩu mới có ít nhất 8 ký tự, gồm cả chữ và số, không chứa tên đăng nhập.",
          "3. Phiếu này chỉ dành cho nơi có tên ở trên. Không chuyển tiếp, không gửi vào nhóm chung; đổi mật khẩu xong thì hủy phiếu.",
          "4. Quên mật khẩu hoặc đăng nhập không được thì liên hệ Ủy ban Kiểm tra Đảng ủy xã để được cấp lại."
        ].map(function (c) { return p(r(c), "both", CACH + LUI); }).join("");
    }).join("");
  }
  /** Tệp Word phiếu giao tài khoản, không đánh số trang. */
  function tepPhieu(ds, url, ngay) { chuThich = []; return dongTep(phieu(ds, url, ngay), true); }
  function tai(v) { chuThich = []; EXCEL.taiVe(dongTep(noiDung(v)), v.ten + ".docx"); }
  function dongTep(nd, khongSo) {
    var P = "http://schemas.openxmlformats.org/package/2006/", R = "http://schemas.openxmlformats.org/officeDocument/2006/relationships", M = "application/vnd.openxmlformats-officedocument.wordprocessingml.", F = '<w:rFonts w:ascii="Times New Roman" w:hAnsi="Times New Roman" w:eastAsia="Times New Roman" w:cs="Times New Roman"/>';
    var co = chuThich.length > 0;
    return EXCEL.nen([
      ["[Content_Types].xml", D + '<Types xmlns="' + P + 'content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="' + M + 'document.main+xml"/><Override PartName="/word/styles.xml" ContentType="' + M + 'styles+xml"/><Override PartName="/word/header1.xml" ContentType="' + M + 'header+xml"/>' + (co ? '<Override PartName="/word/footnotes.xml" ContentType="' + M + 'footnotes+xml"/><Override PartName="/word/settings.xml" ContentType="' + M + 'settings+xml"/>' : "") + '</Types>'],
      ["_rels/.rels", D + '<Relationships xmlns="' + P + 'relationships"><Relationship Id="rId1" Type="' + R + '/officeDocument" Target="word/document.xml"/></Relationships>'],
      ["word/_rels/document.xml.rels", D + '<Relationships xmlns="' + P + 'relationships"><Relationship Id="rId1" Type="' + R + '/styles" Target="styles.xml"/><Relationship Id="rId2" Type="' + R + '/header" Target="header1.xml"/>' + (co ? '<Relationship Id="rId3" Type="' + R + '/footnotes" Target="footnotes.xml"/><Relationship Id="rId4" Type="' + R + '/settings" Target="settings.xml"/>' : "") + '</Relationships>'],
      ["word/styles.xml", D + "<w:styles" + W + "><w:docDefaults><w:rPrDefault><w:rPr>" + F + '<w:sz w:val="28"/><w:szCs w:val="28"/><w:lang w:val="vi-VN"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:before="0" w:after="0" w:line="240" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults><w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:rPr>' + F + '<w:sz w:val="28"/></w:rPr></w:style></w:styles>'],
      ["word/header1.xml", D + "<w:hdr" + W + ">" + p('<w:r><w:fldChar w:fldCharType="begin"/></w:r><w:r><w:instrText xml:space="preserve"> PAGE </w:instrText></w:r><w:r><w:fldChar w:fldCharType="separate"/></w:r><w:r><w:t>2</w:t></w:r><w:r><w:fldChar w:fldCharType="end"/></w:r>', "center") + "</w:hdr>"],
      ["word/document.xml", D + "<w:document" + W + ' xmlns:r="' + R + '"><w:body>' + nd + '<w:sectPr>' + (khongSo ? "" : '<w:headerReference w:type="default" r:id="rId2"/>') + '<w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1134" w:right="850" w:bottom="1134" w:left="1701" w:header="567" w:footer="567" w:gutter="0"/><w:titlePg/></w:sectPr></w:body></w:document>']
    ].concat(co ? [["word/footnotes.xml", tepChuThich()], ["word/settings.xml", D + "<w:settings" + W + '><w:footnotePr><w:footnote w:id="-1"/><w:footnote w:id="0"/></w:footnotePr><w:compat><w:compatSetting w:name="compatibilityMode" w:uri="http://schemas.microsoft.com/office/word" w:val="15"/></w:compat></w:settings>']] : []), M + "document");
  }
  window.WORD = { tai: tai, tepPhieu: tepPhieu };
})();
