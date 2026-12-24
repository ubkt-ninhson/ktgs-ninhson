/*
 * CẤU HÌNH CỔNG TRA CỨU – chỉ cần sửa file này.
 * Dán link vào giữa hai dấu ngoặc kép, giữ nguyên dấu phẩy cuối dòng.
 * Khi còn để nguyên [LINK_...], trang chạy bằng dữ liệu mẫu.
 *
 * Lưu ý: file này ai mở trang cũng đọc được. Không ghi mật khẩu, khóa API
 * hoặc link tới bảng tính nội bộ vào đây.
 */
window.APP_CONFIG = {
  // 1. CSV tab van_ban_bieu_mau (Google Sheet: Tệp > Chia sẻ > Công bố lên web > CSV)
  CSV_VAN_BAN_URL: "https://docs.google.com/spreadsheets/d/e/2PACX-1vSULl-yoymyGgkOCWxqGfKOkpNOqKLAcqeeVil6S_U6oWTp0E93opLADZEZdzO1WhRzRQpgRV_90Ual/pub?gid=0&single=true&output=csv",

  // 2. CSV tab hoi_dap_faq (lấy từ Sheet CÔNG KHAI, xem HUONG_DAN_VAN_HANH.md bước 2)
  CSV_FAQ_URL: "https://docs.google.com/spreadsheets/d/e/2PACX-1vSUezyVbsk9x2lf1dqEBxduAH6vpUVxIPH8WVlpi3rscm_vOnS_uVUGIDTSDWr3xCMmj5gIzU4_C8lz/pub?gid=0&single=true&output=csv",

  // 3. Google Form gửi câu hỏi / vướng mắc
  GOOGLE_FORM_URL: "https://docs.google.com/forms/d/e/1FAIpQLScFQYd8iJfGUnQW3nqbpKvvnXpIZVbpaJ8zlXAZSfiqoWyVyA/viewform",

  // Mã ô trong Form để điền sẵn khi người dùng chọn nhóm nhiệm vụ. Tạo Form mới thì lấy lại
  // ở menu ba chấm > "Nhận đường liên kết được điền sẵn". Để trống thì mở Form không điền sẵn.
  FORM_O_LINH_VUC: "entry.911494813",
  FORM_O_NOI_DUNG: "entry.1546778699",

  // 4. Hệ thống báo cáo có đăng nhập: dán link ứng dụng web Apps Script (kết thúc bằng /exec).
  // Link này không phải mật khẩu; người không có tài khoản không đọc được số liệu.
  BAO_CAO_API_URL: "https://script.google.com/macros/s/AKfycbz3pAfC7IAzXP1zVBPeClEDMJF8T8fw7kwTCYRJAroq-dQkga3dTGxAOySEEV3Z0FoX/exec",
  // false: mục Báo cáo vẫn hiện biểu mẫu Google cũ. Cấp xong tài khoản cho đơn vị thì đổi thành true.
  BAO_CAO_DANG_NHAP: false,

  // Số ngày gắn nhãn "Mới cập nhật" tính từ updated_at
  SO_NGAY_MOI: 14,

  // Số văn bản hiển thị mỗi lần (bấm "Xem thêm" để hiện tiếp)
  SO_DONG_MOI_LAN: 20,

  // Thông tin liên hệ ở chân trang. Để trống thì không hiển thị.
  LIEN_HE: {
    dia_chi: "",
    dien_thoai: "",
    email: ""
  }
};
