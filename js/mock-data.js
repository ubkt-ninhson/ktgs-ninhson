/*
 * DỮ LIỆU MẪU – dùng khi chưa cấu hình link CSV hoặc khi mất mạng mà máy chưa
 * có bản lưu. Số hiệu, văn bản đều là giả định, không phải văn bản thật.
 * Viết ở dạng CSV, đúng cột của 2 tab van_ban_bieu_mau và hoi_dap_faq.
 */
window.MOCK = (function () {
  "use strict";
  function two(n) { return (n < 10 ? "0" : "") + n; }
  // Ngày cách hôm nay n ngày, dạng YYYY-MM-DD
  function ago(n) {
    var d = new Date();
    d.setDate(d.getDate() - n);
    return d.getFullYear() + "-" + two(d.getMonth() + 1) + "-" + two(d.getDate());
  }
  function csv(rows) {
    return rows.map(function (r) {
      return r.map(function (v) { return '"' + String(v).replace(/"/g, '""') + '"'; }).join(",");
    }).join("\r\n");
  }
  function file(n) { return "https://drive.google.com/file/d/MauTepKhongCoThat_00000000" + n + "/view?usp=sharing"; }

  var docs = csv([
    ["id", "doc_number", "issued_date", "title", "category", "status", "file_type", "file_size", "drive_url", "replaces_doc", "updated_at"],
    ["VB001", "Mẫu 05-HD/UBKT", ago(6), "Hướng dẫn chi bộ xây dựng kế hoạch kiểm tra, giám sát năm, kèm biểu theo dõi tiến độ", "huong_dan", "new", "DOCX", "86 KB", file(1), "Mẫu 02-HD/UBKT", ago(2)],
    ["VB002", "Mẫu 12-CV/UBKT", ago(9), "Công văn đôn đốc báo cáo kết quả thực hiện nhiệm vụ kiểm tra, giám sát, kỷ luật đảng quý IV", "kiem_tra", "active", "PDF", "412 KB", "https://drive.google.com/open?id=MauTepKhongCoThat_000000002", "", ago(9)],
    ["VB003", "Mẫu 08-KH/UBKT", ago(48), "Kế hoạch giám sát chuyên đề đối với chi ủy, chi bộ trực thuộc", "giam_sat", "active", "PDF", "655 KB", file(3), "", ago(40)],
    ["VB004", "Mẫu BM-KT-01", ago(75), "Đề cương gợi ý báo cáo tự kiểm tra của chi bộ", "bieu_mau", "active", "DOCX", "54 KB", file(4), "", ago(12)],
    ["VB005", "Mẫu BM-GS-02", ago(90), "Sổ theo dõi giám sát thường xuyên của cấp ủy viên", "bieu_mau", "active", "XLSX", "38 KB", "https://docs.google.com/spreadsheets/d/MauTepKhongCoThat_000000005/edit#gid=0", "", ago(90)],
    ["VB006", "Mẫu BM-KL-01", ago(120), "Biên bản hội nghị chi bộ xem xét, thi hành kỷ luật đảng viên", "bieu_mau", "active", "DOCX", "47 KB", file(6), "", ago(60)],
    ["VB007", "Mẫu 07-CV/UBKT", ago(100), "Công văn sửa đổi, bổ sung thời hạn nộp lưu hồ sơ kỷ luật", "ky_luat", "active", "PDF", "210 KB", file(7), "Mẫu 04-CV/UBKT", ""],
    ["VB008", "Mẫu 04-CV/UBKT", ago(200), "Công văn về lập, sắp xếp và nộp lưu hồ sơ thi hành kỷ luật", "ky_luat", "amended", "PDF", "1.2 MB", file(8), "", ago(200)],
    ["VB009", "Mẫu 02-HD/UBKT", ago(400), "Hướng dẫn chi bộ xây dựng kế hoạch kiểm tra, giám sát năm (bản cũ)", "huong_dan", "expired", "PDF", "390 KB", file(9), "", ago(400)],
    ["VB010", "Mẫu 01-TB/UBKT", ago(430), "Thông báo lịch kiểm tra công tác thu, nộp đảng phí", "kiem_tra", "expired", "", "", "", "", ago(430)],
    ["VB011", "Mẫu 03-HD/UBKTTU", ago(30), "Hướng dẫn nghiệp vụ giám sát chuyên đề của cấp tỉnh", "giam_sat", "active", "PDF", "300 KB", file(11), "", ago(30)],
    ["VB012", "Mẫu 01/2026/NĐ-CP", ago(60), "Nghị định về kê khai tài sản, thu nhập", "giam_sat", "active", "PDF", "900 KB", file(12), "", ago(60)]
  ]);

  var faq = csv([
    ["ticket_code", "created_at", "unit_name", "category", "question", "status", "answer", "is_public_faq"],
    ["MAU-001", ago(20), "Chi bộ thôn (mẫu)", "ky_luat", "Chi bộ biểu quyết cảnh cáo đảng viên xong thì trong bao lâu phải ban hành quyết định?", "answered", "Trong vòng 10 ngày, chi bộ ban hành quyết định kỷ luật giao cho đảng viên bị kỷ luật, báo cáo cấp trên và lưu hồ sơ.\nQuyết định khiển trách, cảnh cáo của chi bộ có hiệu lực ngay sau khi công bố kết quả biểu quyết.\nCăn cứ: Điều 15 khoản 2 Quy định số 225-QĐ/TW ngày 14/10/2026.", "TRUE"],
    ["MAU-002", ago(16), "Chi bộ trường học (mẫu)", "ky_luat", "Tỷ lệ phiếu kỷ luật tính trên số đảng viên có mặt hay trên tổng số?", "answered", "Tính trên tổng số đảng viên có quyền biểu quyết, không tính trên số có mặt. Khiển trách, cảnh cáo cần trên một nửa.\nMột số trường hợp được trừ khỏi tổng số, ví dụ đảng viên đang bị đình chỉ sinh hoạt đảng.\nCăn cứ: Điều 14 Quy định số 225-QĐ/TW.", "TRUE"],
    ["MAU-003", ago(10), "Đảng ủy trực thuộc (mẫu)", "ky_luat", "Đảng viên có bao nhiêu ngày để khiếu nại quyết định kỷ luật?", "answered", "Trong 30 ngày kể từ ngày nhận quyết định kỷ luật. Trong khi chờ giải quyết, đảng viên vẫn phải chấp hành quyết định.\nCăn cứ: Điều 25 Quy định số 225-QĐ/TW.", "TRUE"],
    ["MAU-004", ago(5), "Chi bộ cơ quan (mẫu)", "huong_dan", "Bấm \"Tải file\" nhưng Google Drive báo không có quyền truy cập thì làm thế nào?", "answered", "Tệp chưa được mở quyền xem. Đơn vị báo UBKT kèm số hiệu văn bản để mở quyền \"Bất kỳ ai có đường liên kết\".", "TRUE"],
    ["MAU-005", ago(2), "Chi bộ thôn (mẫu)", "giam_sat", "Cấp ủy viên được phân công giám sát thường xuyên cần ghi sổ theo mẫu nào?", "processing", "", "TRUE"],
    ["MAU-006", ago(1), "Chi bộ thôn (mẫu)", "bieu_mau", "Có mẫu kế hoạch kiểm tra riêng cho chi bộ ít đảng viên không?", "pending", "", "TRUE"],
    ["MAU-007", ago(1), "Đơn vị mẫu", "kiem_tra", "Dòng thử bộ lọc: phiếu này không được hiển thị", "pending", "", "FALSE"]
  ]);

  return { docs: docs, faq: faq };
})();