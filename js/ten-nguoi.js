/**
 * Tìm tên người trong một đoạn chữ, trả về các tên tìm thấy. Dùng chung nguyên văn cho trang web (js/ten-nguoi.js) và máy chủ (Ma.gs): sửa một nơi thì chép sang nơi kia.
 * Nhận ra: họ kèm tên (Nguyễn Văn An, NGUYỄN VĂN AN, nguyễn văn an, Nguyen Van An); cách xưng hô kèm tên (ông An, đ/c Bình); tên theo sau "đảng viên", "người tố cáo", "người phản ánh"...
 */
var TEN_NGUOI = (function () {
  var tap = function (s) { var o = {}; s.split(" ").forEach(function (x) { o[x] = 1; }); return o; };
  var HO = tap("nguyễn trần lê phạm huỳnh hoàng phan vũ võ đặng bùi đỗ ngô dương đinh trịnh trương katơr kator chamaléa chamalé pinăng pupui tain taing kadá");
  // Họ trùng chữ thường gặp: phải có đủ ba chữ viết hoa, có chữ đệm quen dùng hoặc có cách xưng hô đứng trước
  var HO_YEU = tap("hồ lý cao mai hà lâm lương đoàn thái triệu thạch tăng tạ tống từ tô lưu châu chu kiều quách đào đàm tôn la lục mạc nghiêm phùng tiêu vương đàng trượng hán giang âu bạch cù diệp doãn hứa khúc lại lò lường mã nông phí ung ninh");
  var HO_KHONG_DAU = tap("nguyen tran le pham huynh hoang phan vu vo dang bui do ho ngo duong ly dinh trinh truong");
  var DEM = tap("văn thị ngọc minh đức quốc hữu xuân công đình thanh hồng kim thành thế duy trọng tấn mạnh như thu thúy thùy bích mỹ gia bảo nhật chí tuấn anh hoài phương quang viết bá khắc tiến trung ánh diễm tuyết hải");
  var XUNG = tap("ông bà anh chị cô chú cụ em cháu thầy bác đ/c đc");
  // Chữ mở đầu chức danh, cơ quan: đứng sau cách xưng hô thì không phải tên
  var CHUC = tap("bí phó chủ trưởng ủy uỷ đảng thường ban tổ chi hiệu giám chánh cấp cán kế quân đội thư thủ phụ phòng tham hội hạt thôn xã phường tỉnh huyện trường trạm cơ mặt nhân dân tổng bộ cựu hưu nữ người viên kiểm đại lãnh trực quản giáo dự đoàn khối các là tại trong thuộc cục sở");
  var CAP = tap("thanh_tra thanh_niên công_an công_chức công_đoàn công_ty công_tác văn_phòng văn_thư văn_hóa văn_hoá thành_viên thành_ủy trung_tâm trung_ương trung_đội tuyên_giáo tuyên_truyền bảo_vệ bảo_hiểm hòa_giải y_tế y_sĩ xuân_này");
  // Địa danh, tên tổ chức, danh nhân và cụm từ thường gặp dễ nhầm với họ tên
  var BO_QUA = ("ninh sơn|an sơn|tân sơn|lâm sơn|lương sơn|mỹ sơn|hòa sơn|quảng sơn|nhơn sơn|ma nới|lương giang|triệu phong|thạch hà|la vang|hạnh trí|song mỹ|ninh bình|ninh thuận|ninh hải|ninh phước|bắc sông ông|sông ông|bác ái|khánh hòa|khánh hoà|" +
    "hà nội|hà giang|hà tĩnh|hà nam|thái nguyên|thái bình|thái lan|cao bằng|lâm đồng|lạng sơn|lai châu|lý sơn|bà rịa|bà nà|tây ninh|châu âu|châu á|" +
    "hồ chí minh|bác hồ|nguyễn du|tôn đức thắng|võ nguyên giáp|trần quốc toản|lê hồng phong|tô lâm|nguyễn phú trọng|phạm minh chính|" +
    "phạm vi|phạm luật|phạm tội|phạm pháp|vi phạm|xâm phạm|quy phạm|sư phạm|chủ trương|khẩn trương|trương trình|biểu dương|dương lịch|bình dương|hải dương|vũ trang|vũ khí|hoàng hôn|" +
    "đoàn thanh niên|đoàn thể|đoàn kết|đoàn viên|đoàn kiểm tra|đoàn giám sát|đoàn công tác|đoàn xã|đoàn tncs|công đoàn|hồ sơ|hồ sông|hồ chứa|hồ thủy lợi|hồ cho mo|lý luận|lý lịch|lý do|quản lý|xử lý|" +
    "đề cao|nâng cao|cao tuổi|cao đẳng|cao nhất|lâm nghiệp|lâm sản|kiểm lâm|đào tạo|lưu trữ|lưu ý|tăng cường|từ ngày|từ tháng|từ quý|từ năm|từ đầu|từ thứ|thái độ|tôn giáo|tôn trọng|mai táng|chu kỳ|chu trình|tiền lương|chất lượng|châu thành|" +
    "bà mẹ việt nam|anh hùng lao động|anh hùng lực lượng|bà con|anh em|chị em|cô giáo|thầy giáo").split("|").map(function (x) { return x.split(" "); });
  var TRUONG = tap("tiểu học th thcs thpt mầm non mẫu giáo ptdtnt ptdtbt trung cơ sở phổ thông cấp chính trị nội trú dân tộc và -");
  var VAN_KHONG = tap("phòng hóa hoá bản nghệ kiện thư trường xã trấn minh");
  var DAU_CAU = /^[.!?;\n]$/;

  function chu(t) { return /^[\p{L}]/u.test(t); }
  function hoa(t) { return /^\p{Lu}/u.test(t); }
  function inHoa(t) { return t.length > 1 && t === t.toUpperCase() && t !== t.toLowerCase(); }
  function vietHoa(t) { return hoa(t) && !inHoa(t); }

  function tim(s) {
    var w = String(s || "").normalize("NFC").replace(/[\u200b-\u200d\ufeff\u00ad]/g, "").match(/đ\/c|[\p{L}\p{M}]+(?:['’][\p{L}\p{M}]+)*|\d+|\n|[^\s]/giu) || [], n = w.length;
    var t = w.map(function (x) { return x.toLowerCase(); }), bo = [], ra = [], i, j;
    // Đánh dấu chữ mở đầu nằm trong cụm bỏ qua
    for (i = 0; i < n; i++) BO_QUA.forEach(function (c) { if (c[0] === t[i] && c.every(function (x, k) { return t[i + k] === x; })) c.forEach(function (x, k) { if (hoa(w[i + k]) || k) bo[i + k] = Math.max(bo[i + k] || 0, i + c.length); }); });
    // Câu gõ hoa gần hết các chữ thì chỉ bắt khi có chữ đệm hoặc cách xưng hô
    var cau = [], dau = 0;
    for (i = 0; i <= n; i++) if (i === n || DAU_CAU.test(w[i])) {
      var ds = w.slice(dau, i).filter(chu), nhieu = ds.length > 7 && ds.filter(hoa).length > ds.length * 0.7;
      for (j = dau; j < i; j++) cau[j] = nhieu; dau = i + 1;
    }
    var chay = function (k) { var e = k, caps = inHoa(w[k]); while (e < n && e - k < 5 && chu(w[e]) && (caps ? inHoa(w[e]) || (e > k && w[e].length === 1 && hoa(w[e])) : vietHoa(w[e]))) e++; return e; };
    var truong = function (k) { if (k && /^(đường|phố)$/.test(t[k - 1])) return true; for (var a = k - 1; a >= 0 && k - a < 7; a--) { if (t[a] === "trường") return true; if (!TRUONG[t[a]]) return false; } return false; };
    var chuc = function (k) { return !!CHUC[t[k]] || !!CAP[t[k] + "_" + t[k + 1]]; };
    var them = function (a, b) { var x = w.slice(a, b).join(" "); if (ra.indexOf(x) === -1) ra.push(x); return b; };
    for (i = 0; i < n; i++) {
      var e, m = t[i];
      if (!chu(w[i])) continue;
      // Họ hai chữ của đồng bào Raglai
      if (m === "pi" && (t[i + 1] === "năng" || t[i + 1] === "nang") && hoa(w[i]) && i + 2 < n && chu(w[i + 2]) && hoa(w[i + 2])) { i = them(i, chay(i)) - 1; continue; }
      // Tên dân tộc K'Ho: K'Brôi
      if (/^k['’]\p{L}/iu.test(w[i]) && hoa(w[i])) { i = them(i, i + 1) - 1; continue; }
      // Cách xưng hô kèm tên
      var x = XUNG[m] ? i + 1 : m === "đồng" && t[i + 1] === "chí" ? i + 2 : 0;
      if (x && bo[i] > i + 1 && m !== "đồng") x = 0;
      if (x && x < n && chu(w[x]) && hoa(w[x]) && !bo[x] && !chuc(x) && !(inHoa(w[x]) && /^[A-Z]+$/.test(w[x])) && !(XUNG[t[x]] || t[x] === "đồng")) { e = Math.max(chay(x), x + 1); i = them(i, e) - 1; continue; }
      // "đảng viên", "người tố cáo"... kèm từ hai chữ viết hoa
      var g = m === "đảng" && t[i + 1] === "viên" ? i + 2 : m === "người" && /^(tố cáo|phản ánh|khiếu nại|kiến nghị|tố giác|gửi đơn|đứng đơn|làm đơn)$/.test(t[i + 1] + " " + t[i + 2]) ? i + 3 : m === "người" && t[i + 1] === "bị" ? i + 4 : m === "tên" ? i + 1 : 0;
      // Viết tắt N.V.A sau các từ chỉ người
      var v = g || x || (/^(tên|của)$/.test(m) ? i + 1 : 0); while (v && /^(:|-|là|\()$/.test(t[v] || "")) v++;
      if (v && v + 2 < n && /^\p{Lu}$/u.test(w[v]) && w[v + 1] === "." && /^\p{Lu}$/u.test(w[v + 2])) { for (e = v + 3; w[e] === "." && /^\p{Lu}$/u.test(w[e + 1] || ""); e += 2); ra.push(w.slice(v, e).join("")); i = e - 1; continue; }
      if (g) { while (g < n && /^(:|-|là|\()$/.test(t[g])) g++; if (g < n && chu(w[g]) && vietHoa(w[g]) && !bo[g] && !chuc(g) && !cau[g]) { e = chay(g); if (e - g > 1) { i = them(g, e) - 1; continue; } } }
      if (bo[i] || truong(i)) continue;
      // Địa danh: thôn Thạch Triệu Phong, xã Lâm Hà
      if (i && /^(thôn|xã|phường|tỉnh|huyện|bản|buôn)$/.test(t[i - 1]) && hoa(w[i]) && t[i + 1] !== "văn" && t[i + 1] !== "thị") { i = chay(i) - 1; continue; }
      var manh = !!HO[m], yeu = !!HO_YEU[m];
      if ((manh || yeu) && hoa(w[i])) {
        e = chay(i); var dai = e - i;
        if (dai > 1 && !bo[i + 1] || dai > 2) {
          var dem = !!DEM[t[i + 1]] && dai > 2;
          if (dem || (!inHoa(w[i]) && !cau[i] && (manh || dai > 2) && !(dai === 2 && CAP[t[i + 1] + "_" + t[i + 2]]))) { i = them(i, e) - 1; continue; }
        }
      }
      // Gõ thường, hoặc viết hoa lẫn lộn: họ + văn/thị + tên
      if ((manh || (yeu && hoa(w[i]))) && (t[i + 1] === "văn" || t[i + 1] === "thị") && i + 2 < n && chu(w[i + 2]) && !VAN_KHONG[t[i + 2]]) { i = them(i, Math.max(i + 3, hoa(w[i + 2]) ? chay(i + 2) : 0)) - 1; continue; }
      // Gõ không dấu
      if (HO_KHONG_DAU[m] && hoa(w[i]) && /^(van|thi)$/.test(t[i + 1]) && hoa(w[i + 1]) && i + 2 < n && chu(w[i + 2]) && hoa(w[i + 2])) { i = them(i, chay(i)) - 1; }
    }
    return ra;
  }
  /** o: [[tên ô, nội dung]]. Trả về mỗi ô có tên người một câu báo lỗi. */
  function loi(o) { return o.map(function (x) { var r = tim(x[1]); return r.length ? "Ô “" + x[0] + "” có tên người: " + r.join(", ") + "." : ""; }).filter(String); }
  return { tim: tim, loi: loi, nhac: "Báo cáo có tên người nên chưa gửi, chưa lưu được. Thay tên bằng cách ghi chung, ví dụ: “01 đảng viên”, “01 người phản ánh”." };
})();
