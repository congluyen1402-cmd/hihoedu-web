# Catalog công khai & bảo mật link khóa học

## Kiến trúc sau bản sửa 12/12/2026
- Website tĩnh (GitHub Pages) đọc `data/courses.json` — catalog allowlist chỉ gồm
  trường hiển thị công khai (id, uid, tên, giá, ảnh, giảng viên, mô tả...).
  File này **không** chứa link Drive/thư mục khóa học.
- Link khóa học chỉ giao sau thanh toán: trang hoàn tất hỏi Apps Script
  (`check_status`) và hiển thị link khi đơn đã Paid, hoặc gửi thủ công qua Zalo.
- Trang chi tiết không còn nút gắn thẳng link Drive; nút đổi thành
  "ĐÃ MUA? NHẬN LINK QUA ZALO".
- Giỏ hàng chỉ lưu trường công khai; giỏ cũ chứa trường thừa sẽ bị lọc khi đọc lại.
- Đơn hàng gửi kèm `courseIds` (duy nhất), `courseUids`, `courseNames` để backend
  đối chiếu đúng khóa.

## Cập nhật catalog khi sửa Google Sheet
```bash
SHEETDB_API_URL=<endpoint> SHEETDB_TOKEN=<bearer-token> python3 tools/sync_catalog.py
python3 tools/build_sitemap.py   # cập nhật URL khóa học trong sitemap.xml
```
Script tự loại trường nhạy cảm, kiểm tra trùng id và chặn link Drive lọt vào
trường công khai. Sau đó commit `data/courses.json` (tăng query `?v=` trong
js/main.js, chi-tiet.html, admin/admin.js nếu muốn bỏ cache ngay).

## Id duy nhất cho khóa từng trùng id
Giữ id gốc cho khóa xuất hiện đầu tiên (không gãy link cũ), khóa trùng còn lại
được gán id mới trong catalog tĩnh và trong `tools/sync_catalog.py`:

| Khóa | id cũ | id mới |
|---|---|---|
| Quảng Cáo Facebook Master Thực Chiến 2026 | 5 | 184 |
| Bootcamp Xây Dựng AI Agent Với Claude | 4 | 185 |
| Vibe Coding AI – Xây App, Website & Landing Page | 5 | 186 |
| AI Google Marketing Thực Chiến | 6 | 187 |

**Cần sửa trong Google Sheet**: đổi cột `id` của 4 khóa trên thành 184–187 để
backend Apps Script (tra cứu theo `courseIds` khi giao link sau thanh toán)
khớp với website. Trước khi sửa sheet, 4 khóa này thanh toán đúng tên/giá trên
web nhưng giao link tự động có thể không khớp — kiểm tra đơn thủ công qua Zalo.

## Việc bắt buộc trong SheetDB (chủ tài khoản làm 1 lần)
Endpoint SheetDB cũ vẫn tồn tại và ai biết URL vẫn gọi được, kể cả khi website
không còn dùng nữa. Để đóng hẳn:
1. Đăng nhập SheetDB bằng tài khoản sở hữu API → mở API của catalog → **Settings**.
2. Bật **Bearer token** (hoặc HTTP Basic Auth) cho API. Không đưa token vào
   code website/repo; chỉ dùng khi chạy `tools/sync_catalog.py`.
3. Trong **Permissions**, tắt các quyền ghi (Create/Update/Delete) nếu không dùng.
4. Kiểm tra: mở endpoint cũ ở cửa sổ ẩn danh phải nhận 401, không còn JSON khóa học.

Lưu ý: chuyển cột link Drive sang tab khác trong cùng spreadsheet **không** đủ,
vì SheetDB đọc được mọi tab qua tham số `sheet`. Muốn tách hẳn, để link giao
khóa ở spreadsheet riêng chỉ Apps Script truy cập.

## Rủi ro còn lại
Link Drive từng nằm trong API công khai nên có thể đã bị sao chép. Bật auth chỉ
chặn truy cập từ nay. Muốn thu hồi hẳn, cần đổi quyền chia sẻ thư mục Drive
(không còn "ai có link cũng xem") hoặc chuyển khóa sang thư mục/link mới rồi
cập nhật phía giao khóa (Apps Script/sheet riêng).
