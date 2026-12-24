# Hướng dẫn vận hành cổng Nghiệp vụ KTGS - UBKT Đảng ủy xã Ninh Sơn

Dành cho cán bộ UBKT phụ trách cổng, không cần biết lập trình. Làm lần lượt 3 bước, một lần duy nhất. Sau đó chỉ cập nhật Google Sheet và Google Drive (xem phần Vận hành hằng ngày).

| Bước | Việc làm | Kết quả |
|---|---|---|
| 1 | Tạo 2 tab `van_ban_bieu_mau`, `hoi_dap_faq`, công bố CSV | 2 link CSV |
| 2 | Tạo Google Form, nối vào Sheet quản lý nội bộ của UBKT | 1 link Form; câu đã duyệt tự sang `hoi_dap_faq` |
| 3 | Dán 3 link vào `config.js`, đưa lên GitHub Pages hoặc Vercel | Địa chỉ trang để gửi các đơn vị |

## Quy tắc an toàn nội dung: đọc trước khi làm

- Trang, bản CSV công bố và tệp Drive chia sẻ bằng link đều **mở cho bất kỳ ai có link**. Không đưa lên văn bản có dấu mật, tài liệu ghi "nghiêm cấm phát tán", hồ sơ vụ việc, đơn thư, thông tin người tố cáo, dữ liệu cá nhân.
- Cột `Đăng công khai` chỉ quyết định **trang có hiển thị hay không**. Dòng ghi `FALSE` vẫn nằm trong tệp CSV và ai có link CSV đều đọc được. Vì vậy phải tách Sheet nội bộ và Sheet công khai như bước 2.
- Muốn gỡ một văn bản: xóa dòng trong Sheet **và** tắt chia sẻ tệp trên Drive. Chỉ xóa dòng thì người có link cũ vẫn mở được tệp.
- Bật xác minh 2 bước cho tài khoản Google, GitHub quản lý cổng; chỉ cấp quyền sửa cho người được phân công.
- Trước khi dán một link Drive vào Sheet, mở thử link đó trong **cửa sổ ẩn danh**. Mở và tải được thì mới đăng. Trang chỉ kiểm tra được link đúng dạng hay không, không biết tệp đã mở quyền xem hay nội dung có được phép đăng hay không.

## Bước 1. Tạo 2 tab dữ liệu và xuất CSV

Dùng **2 bảng tính riêng**. Không cần chia sẻ 2 bảng này bằng link và không đặt chúng trong thư mục Drive công khai; trang chỉ đọc bản CSV đã công bố.

### 1.1. Tab `van_ban_bieu_mau`

1. Tạo bảng tính mới, đặt tên "KTGS - Văn bản và biểu mẫu (CÔNG KHAI)", đổi tên tab thành `van_ban_bieu_mau`.
2. Chọn **Tệp > Nhập > Tải lên**, chọn `mau-csv/van_ban_bieu_mau.csv`, chọn thay thế trang tính hiện tại. Xóa các dòng ví dụ, giữ nguyên dòng tiêu đề.
3. Chọn 2 cột `issued_date`, `updated_at`, vào **Định dạng > Số > Định dạng ngày và giờ tùy chỉnh**, đặt `yyyy-mm-dd`. CSV xuất ra đúng như ô đang hiển thị nên bước này quyết định định dạng ngày.
4. Chọn cột `category`, `status`, vào **Dữ liệu > Xác thực dữ liệu**, tạo danh sách chọn theo bảng dưới để tránh gõ sai mã.

| Cột | Cách ghi |
|---|---|
| `id` | Mã riêng, không trùng, ví dụ `VB001` |
| `doc_number` | Số hiệu, ví dụ `05-HD/UBKT` |
| `issued_date` | Ngày ban hành, `YYYY-MM-DD` |
| `title` | Trích yếu. **Bắt buộc** |
| `category` | **Bắt buộc**, chọn một: `kiem_tra`, `giam_sat`, `ky_luat`, `bieu_mau`, `huong_dan` |
| `status` | `new` (mới), `active` (còn hiệu lực), `amended` (đã sửa đổi, bổ sung), `expired` (hết hiệu lực) |
| `file_type`, `file_size` | Ví dụ `DOCX`, `86 KB`. Nhập tay vì Drive không tự cung cấp |
| `drive_url` | Link chia sẻ của tệp trên Drive |
| `replaces_doc` | Ghi ở văn bản **mới**: số hiệu hoặc `id` của văn bản cũ, nhiều văn bản cách nhau bằng `;`. Chỉ liên quan thì ghi `liên quan: 05-HD/UBKT` |
| `he_thong` | Không bắt buộc. `dang` hoặc `nha_nuoc`. Trống thì trang tự nhận theo số ký hiệu |
| `cap_ban_hanh` | Không bắt buộc. `trung_uong`, `tinh` hoặc `xa`. Trống thì trang tự nhận theo số ký hiệu |
| `updated_at` | Ngày đăng hoặc sửa, `YYYY-MM-DD`. Bấm `Ctrl + ;` để điền hôm nay. Trống thì sắp xếp theo `issued_date` |

Lưu ý:

- Mỗi văn bản chỉ có một `category`. Biểu mẫu kiểm tra ghi `bieu_mau` thì nằm ở nhóm Biểu mẫu, không hiện khi lọc "Kiểm tra". Nên có chữ "kiểm tra", "giám sát" trong trích yếu để tìm ra bằng từ khóa.
- Trang tự phân loại theo số ký hiệu: `/TW`, `/TU`, `/ĐU` hoặc `/UBKT` là văn bản Đảng cấp Trung ương, tỉnh, xã; `NĐ-CP`, `QĐ-TTg`, `TT-B...`, `QH15` là văn bản Nhà nước cấp Trung ương.
- Văn bản của UBND, HĐND (ví dụ `12/QĐ-UBND`) và biểu mẫu không có số ký hiệu: trang không đoán được cấp, cần thêm cột `cap_ban_hanh` (và `he_thong` với biểu mẫu) rồi ghi vào. Chưa ghi thì văn bản vẫn hiện ở mục "Mọi cấp".
- `new` luôn gắn nhãn "Mới cập nhật" cho đến khi đổi. Nên ghi `active` và điền `updated_at`, nhãn sẽ tự hết sau 14 ngày.
- Khi đăng văn bản mới có `replaces_doc`, nhớ đổi `status` của văn bản cũ: `expired` nếu bị thay thế, `amended` nếu chỉ sửa đổi, bổ sung. Trang dựa vào đó để ghi "Được thay thế bởi" hoặc "Được sửa đổi, bổ sung bởi", không tự đổi trạng thái.
- Thứ tự cột tùy ý, cột thừa được bỏ qua (nhưng vẫn lộ trong CSV). Không đổi tên cột.

**Tệp trên Drive:** tạo một thư mục riêng cho tài liệu công khai, đặt quyền **Bất kỳ ai có đường liên kết > Người xem**. Tải tệp vào đó, bấm chuột phải **Chia sẻ > Sao chép đường liên kết**, dán vào `drive_url`. Các dạng `/view`, `/open?id=`, Google Docs, Sheets, Slides đều được đổi thành link tải.

### 1.2. Tab `hoi_dap_faq`

Tạo bảng tính thứ hai, đặt tên "KTGS - FAQ (CÔNG KHAI)", đổi tên tab thành `hoi_dap_faq`, nhập `mau-csv/hoi_dap_faq.csv` như trên. Ở bước 2, nội dung tab này sẽ được thay bằng công thức tự lấy câu đã duyệt.

| Cột | Cách ghi |
|---|---|
| `Mã phiếu` | Mã phiếu, ví dụ `HD-001` |
| `Ngày gửi` | Ngày gửi, `YYYY-MM-DD` |
| `Đơn vị` | Đơn vị hỏi |
| `Lĩnh vực` | Dùng cùng 5 mã ở mục 1.1 |
| `Câu hỏi` | Câu hỏi đã biên tập. **Bắt buộc** |
| `Trạng thái` | `pending` (mới tiếp nhận), `processing` (đang xử lý), `answered` (đã giải đáp) |
| `Trả lời` | Nội dung giải đáp |
| `Đăng công khai` | `TRUE` thì hiển thị, `FALSE` hoặc trống thì không. **Bắt buộc có cột này** |

Trang nhận cả tên cột tiếng Việt ở trên và tên tiếng Anh cũ như trong tệp mẫu. Không trộn hai cách trong một bảng.

### 1.3. Lấy link CSV, làm với từng bảng tính

1. Chọn **Tệp > Chia sẻ > Công bố lên web**.
2. Ô thứ nhất chọn đúng tab (`van_ban_bieu_mau` hoặc `hoi_dap_faq`), không chọn "Toàn bộ tài liệu".
3. Ô thứ hai chọn **Giá trị được phân tách bằng dấu phẩy (.csv)**.
4. Giữ bật "Tự động công bố lại khi có thay đổi", bấm **Công bố**, sao chép link có đuôi `output=csv`.

Link đúng có dạng `https://docs.google.com/spreadsheets/d/e/.../pub?gid=...&single=true&output=csv`. Link có chữ `/edit` là link chỉnh sửa, không dùng được.

## Bước 2. Nối Google Form vào Sheet quản lý của UBKT

### 2.1. Tạo Form

Tạo Google Form theo đúng thứ tự câu hỏi: **Đơn vị**, **Lĩnh vực** (danh sách chọn), **Nội dung câu hỏi**, **Người liên hệ**. Ghi ở phần mô tả: "Không gửi nội dung mật, đơn thư, hồ sơ vụ việc". Không thêm câu hỏi tải tệp lên. Bấm **Gửi**, lấy link để dán vào `GOOGLE_FORM_URL`.

### 2.2. Sheet quản lý nội bộ (không công bố, không chia sẻ bằng link)

Trong Form, mở **Câu trả lời > Liên kết với Trang tính**, đặt tên "KTGS - Phiếu hỏi (NỘI BỘ)", đổi tên tab thành `PhieuHoi`. Cột A đến E do Form ghi; UBKT thêm và điền các cột F đến K:

| Cột | Nội dung |
|---|---|
| A - E | Dấu thời gian, Đơn vị, Lĩnh vực, Nội dung câu hỏi, Người liên hệ |
| F | `Mã phiếu` |
| G | `Phân loại`, một trong 5 mã |
| H | `Câu hỏi đăng công khai`: câu hỏi đăng công khai, đã bỏ chi tiết nhận diện |
| I | `Trạng thái` |
| J | `Trả lời` |
| K | `Đăng công khai`: **Chèn > Hộp kiểm** |

Xử lý một phiếu: ghi mã phiếu, chọn `Phân loại`, biên tập `Câu hỏi đăng công khai`, chuyển `Trạng thái` sang `processing`. Khi có giải đáp đã được duyệt thì điền `Trả lời`, chuyển `Trạng thái` sang `answered`, rồi mới tích `Đăng công khai`.

### 2.3. Đưa câu đã duyệt sang tab `hoi_dap_faq`

Mở bảng "KTGS - FAQ (CÔNG KHAI)", vào **Tệp > Cài đặt**, chọn khu vực **Việt Nam** (công thức dưới dùng dấu `;`). Xóa toàn bộ nội dung tab `hoi_dap_faq`, dán vào ô A1, thay `LINK_SHEET_NOI_BO` bằng địa chỉ Sheet quản lý:

```
=QUERY(IMPORTRANGE("LINK_SHEET_NOI_BO"; "PhieuHoi!A:K"); "select Col6, Col1, Col2, Col7, Col8, Col9, Col10, Col11 where Col11 = TRUE label Col6 'Mã phiếu', Col1 'Ngày gửi', Col2 'Đơn vị', Col7 'Lĩnh vực', Col8 'Câu hỏi', Col9 'Trạng thái', Col10 'Trả lời', Col11 'Đăng công khai' format Col1 'yyyy-mm-dd'"; 1)
```

Bấm **Cho phép truy cập** khi được hỏi. Từ đây chỉ phiếu đã tích cột K mới sang bảng công khai; câu hỏi gốc và người liên hệ không sang theo. Kiểm tra bảng có đúng 8 cột và không có dữ liệu thừa. Link CSV đã lấy ở bước 1 giữ nguyên.

Nếu không muốn dùng công thức: giữ tab nhập từ tệp mẫu và chép tay từng câu đã duyệt.

Gửi thử một phiếu qua Form, tích công khai, kiểm tra phiếu hiện trên trang, rồi xóa phiếu thử.

## Bước 3. Thay 3 link và đưa trang lên mạng

### 3.1. Điền link

Mở `config.js` bằng Notepad, thay 3 giá trị, giữ nguyên dấu ngoặc kép và dấu phẩy:

```js
CSV_VAN_BAN_URL: "https://docs.google.com/spreadsheets/d/e/.../pub?gid=0&single=true&output=csv",
CSV_FAQ_URL: "https://docs.google.com/spreadsheets/d/e/.../pub?gid=0&single=true&output=csv",
GOOGLE_FORM_URL: "https://forms.gle/...",
```

Lưu lại, mở `index.html`. Dòng cảnh báo dữ liệu mẫu biến mất là đã kết nối.

### 3.2. Cách 1: GitHub Pages

1. Đăng nhập [github.com](https://github.com), bấm **New repository**, đặt tên ví dụ `ktgs-ninhson`, chọn **Public** (bản miễn phí yêu cầu công khai).
2. Bấm **uploading an existing file**, kéo toàn bộ tệp và thư mục của dự án vào. `index.html` phải nằm ở thư mục ngoài cùng. Bấm **Commit changes**.
3. Vào **Settings > Pages**, mục Source chọn **Deploy from a branch**, Branch chọn `main`, thư mục `/ (root)`, bấm **Save**.
4. Chờ vài phút, trang có địa chỉ `https://<tài-khoản>.github.io/ktgs-ninhson/`.

### 3.3. Cách 2: Vercel

1. Làm bước 1, 2 ở trên (repository để Private cũng được).
2. Đăng nhập [vercel.com](https://vercel.com) bằng GitHub, chọn **Add New > Project**, bấm **Import** repository.
3. Framework Preset chọn **Other**, để trống Build Command và Output Directory, bấm **Deploy**.

Gói miễn phí của Vercel dành cho mục đích cá nhân, phi thương mại; kiểm tra điều khoản nếu dùng chính thức cho cơ quan. Sau này cần đổi link, sửa `config.js` ngay trên GitHub, cả hai nơi tự triển khai lại.

### 3.4. Kiểm tra trước khi gửi địa chỉ cho các đơn vị

- [ ] Không còn dòng cảnh báo dữ liệu mẫu, không còn văn bản có chữ "Mẫu"
- [ ] Mở bằng điện thoại từ Zalo: tìm được, bấm **Tải file** và **Xem** được
- [ ] Mở thử tệp trong cửa sổ ẩn danh, không bị đòi đăng nhập
- [ ] Ở mục **Hỏi đáp**, bấm một nhóm nhiệm vụ thì mở đúng Form, ô Lĩnh vực đã chọn sẵn
- [ ] Mở link `CSV_FAQ_URL` trong cửa sổ ẩn danh: không có câu chưa duyệt, tên hoặc số điện thoại người hỏi
- [ ] Người có thẩm quyền đã đồng ý danh mục văn bản đăng công khai

## Mục Kiến nghị, phản ánh

Mục này mở một Google Form riêng, không cần đăng nhập, không có ô tải tệp. Phiếu ghi vào một Sheet nội bộ riêng: không chia sẻ bằng link, không công bố lên web, không nối với `hoi_dap_faq`. Muốn đổi Form, sửa địa chỉ ở nút `Mở biểu mẫu` trong phần `v-pa` của `index.html` (link này không nằm trong `config.js`).

## Mục Báo cáo nhanh hằng tháng

Mục này mở một Google Form riêng cho 07 đảng ủy và 25 chi bộ trực thuộc. Chọn đảng ủy thì Form mở thêm trang nhập kết quả của UBKT đảng ủy. Báo cáo ghi vào một Sheet nội bộ riêng: không chia sẻ bằng link, không công bố lên web. Muốn đổi Form, sửa địa chỉ ở nút `Mở biểu mẫu báo cáo` trong phần `v-bc` của `index.html`.

### Báo cáo có đăng nhập

Trang `bao-cao.html` dùng khi dòng `BAO_CAO_API_URL` trong `config.js` đã có link ứng dụng web Apps Script (kết thúc bằng `/exec`). `BAO_CAO_DANG_NHAP: true` là đơn vị báo cáo bằng tài khoản đăng nhập. Hệ thống gặp sự cố kéo dài thì đổi thành `false` để tạm dùng lại biểu mẫu Google. Không đưa mã máy chủ, danh sách tài khoản, mã khôi phục hoặc mật khẩu lên GitHub. Cách cài đặt, cấp tài khoản và chuyển người quản trị nằm trong tài liệu nội bộ của UBKT.

## Vận hành hằng ngày

Đăng văn bản mới: tải tệp lên thư mục Drive công khai, thêm một dòng vào tab `van_ban_bieu_mau`. Google cập nhật bản CSV công bố sau khoảng 5 phút, đôi khi lâu hơn; người dùng tải lại trang hoặc bấm **Làm mới**.

Gửi link đã lọc sẵn qua Zalo: chọn bộ lọc trên trang rồi sao chép địa chỉ, ví dụ `.../?loai=bieu_mau#kho` hoặc `.../?he=dang&cap=tinh#kho`. Các mục mở thẳng được bằng `#kho`, `#hoi-dap`, `#kien-nghi`, `#bao-cao`, `#huong-dan`, `#thong-bao`.

Thứ tự nguồn dữ liệu khi có sự cố: CSV trực tuyến, rồi bản lưu gần nhất trên máy người dùng (ghi rõ giờ lưu), cuối cùng mới đến dữ liệu mẫu (ghi rõ không phải văn bản thật).

| Thông báo hoặc hiện tượng | Cách xử lý |
|---|---|
| "Không kết nối được tới Google Sheet" | Mở link CSV trong cửa sổ ẩn danh. Không mở được: công bố lại tab. Mở được: do mạng của máy đang chặn Google |
| "Link trong config.js là link chỉnh sửa Sheet" hoặc "Link không trả về CSV" | Lấy lại link ở mục 1.3 |
| "Thiếu cột ..." | Dòng đầu của Sheet bị sửa tên cột. Đối chiếu bảng ở mục 1.1, 1.2 |
| "Link tệp chưa đúng" ở cột Tải về | `drive_url` bị thiếu hoặc sai mã tệp. Sao chép lại link chia sẻ |
| Trang hỏi lại "không phải Google Drive của UBKT" | `drive_url` trỏ tới trang khác. Nên đưa tệp về Drive của UBKT |
| Bấm Tải file bị đòi quyền truy cập | Tệp Drive chưa mở "Bất kỳ ai có đường liên kết" |
| Trong Zalo bấm Tải file không phản hồi | Bấm **Xem**, hoặc mở trang bằng trình duyệt từ menu của Zalo |
| Ngày hiện sai hoặc không có nhãn mới | Đặt định dạng ô ngày là `yyyy-mm-dd` (mục 1.1, bước 3) |
| Trạng thái hiện "Chưa xác định" hoặc hiện nguyên mã lạ | Giá trị `status`, `category` không đúng mã quy định |
| Không thấy mục Công bố lên web | Tài khoản cơ quan bị quản trị viên chặn; đề nghị mở hoặc dùng tài khoản khác được phép |

Trang đã đặt `noindex` để hạn chế xuất hiện trên công cụ tìm kiếm. Đây không phải biện pháp bảo mật. Muốn cho tìm thấy trên Google, xóa dòng `<meta name="robots" content="noindex">` trong `index.html`.
