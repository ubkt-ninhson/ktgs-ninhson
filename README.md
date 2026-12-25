# Nghiệp vụ KTGS - UBKT Đảng ủy xã Ninh Sơn

Cổng tra cứu văn bản, biểu mẫu, hướng dẫn nghiệp vụ kiểm tra, giám sát, kỷ luật đảng và hỏi - đáp. Trang tĩnh HTML/CSS/JavaScript, không cần cài đặt hay build. UBKT cập nhật Google Sheet và Google Drive, trang tự lấy dữ liệu mới.

## Chạy thử trên máy

Mở `index.html` bằng Chrome hoặc Edge. Khi chưa điền link, trang dùng dữ liệu mẫu và có dòng cảnh báo.

| Tệp | Công dụng |
|---|---|
| `config.js` | 3 link dữ liệu và biểu mẫu hỏi đáp, số ngày gắn nhãn mới, thông tin liên hệ |
| `HUONG_DAN_VAN_HANH.md` | Tài liệu bàn giao cho cán bộ UBKT |
| `mau-csv/` | 2 tệp CSV mẫu để nhập vào Google Sheet |
| `index.html`, `css/style.css` | Nội dung và giao diện. Link biểu mẫu Kiến nghị, phản ánh nằm trong `index.html` |
| `assets/logo.png` | Logo UBKT. Muốn đổi, thay bằng tệp PNG vuông khác cùng tên |
| `js/utils.js` | Đọc CSV, ngày tháng, chuẩn hóa link Drive |
| `js/app.js` | Tải dữ liệu, lọc, hiển thị |
| `bao-cao.html`, `js/bao-cao.js`, `css/bao-cao.css` | Trang báo cáo có đăng nhập. Phần máy chủ (Google Apps Script) và danh sách tài khoản do UBKT giữ, không đưa vào đây |
| `js/an-toan.js` | Mã hóa và mở tệp sao lưu của trang báo cáo, làm ngay trên máy người dùng |
| `js/ten-nguoi.js` | Nhận ra tên người trong báo cáo để cảnh báo, chặn gửi. Máy chủ có một bản giống hệt; sửa thì sửa cả hai nơi |
| `js/word.js`, `js/excel.js` | Dựng tệp Word, Excel của trang báo cáo. Không chứa câu chữ mẫu báo cáo |
| `js/mock-data.js` | Dữ liệu mẫu khi chưa cấu hình hoặc mất mạng |

## Triển khai trong 3 bước

1. **Xuất CSV** từ 2 tab `van_ban_bieu_mau` và `hoi_dap_faq` (Tệp > Chia sẻ > Công bố lên web > CSV).
2. **Nối Google Form** vào Sheet quản lý nội bộ của UBKT, có cột `Trả lời`, `Đăng công khai`; chỉ câu đã duyệt được chuyển sang Sheet công khai.
3. **Thay 3 link** trong `config.js` rồi đưa lên GitHub Pages hoặc Vercel, không cần build:

| Biến | Giá trị |
|---|---|
| `CSV_VAN_BAN_URL` | Link CSV của tab `van_ban_bieu_mau` |
| `CSV_FAQ_URL` | Link CSV của tab `hoi_dap_faq` |
| `GOOGLE_FORM_URL` | Link Google Form gửi câu hỏi |

Cách làm chi tiết từng bước, danh sách kiểm tra và xử lý sự cố: [HUONG_DAN_VAN_HANH.md](HUONG_DAN_VAN_HANH.md).

## Cấu trúc dữ liệu

- `van_ban_bieu_mau`: `id, doc_number, issued_date, title, category, status, file_type, file_size, drive_url, replaces_doc, updated_at`
  - `category`: `kiem_tra | giam_sat | ky_luat | bieu_mau | huong_dan`
  - `status`: `new | active | amended | expired`
- `hoi_dap_faq`: `Mã phiếu, Ngày gửi, Đơn vị, Lĩnh vực, Câu hỏi, Trạng thái, Trả lời, Đăng công khai` (trang vẫn nhận tên tiếng Anh cũ như trong tệp mẫu)
  - `Trạng thái`: `pending | processing | answered`
- Ngày: `YYYY-MM-DD`. Bắt buộc có cột `title`, `category`; `Câu hỏi`, `Đăng công khai`.

## Cách trang xử lý lỗi

- Tải CSV lỗi (mạng, CORS, link sai, thiếu cột bắt buộc): dùng bản dữ liệu thật lưu gần nhất trên máy người dùng; chưa có bản lưu thì dùng dữ liệu mẫu. Cả hai trường hợp đều ghi rõ lý do ở đầu trang và có nút **Thử lại**.
- Link tệp: chỉ nhận `http/https`; link Google Drive phải có mã tệp hợp lệ, sai thì hiện "Link tệp chưa đúng" thay cho nút tải; link ngoài Google Drive phải xác nhận mới mở. Trình duyệt không cho trang biết tệp Drive đã mở quyền xem hay chưa, nên người đăng phải tự mở thử.

## An toàn nội dung

Đây là kho tra cứu mở. Không đăng văn bản mật, tài liệu ghi "nghiêm cấm phát tán", hồ sơ vụ việc, đơn thư, dữ liệu cá nhân. Cột `Đăng công khai` chỉ điều khiển hiển thị, không bảo mật: dòng `FALSE` vẫn đọc được trong CSV, vì vậy không công bố Sheet quản lý nội bộ.
