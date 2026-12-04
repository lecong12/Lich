# Hướng Dẫn Tự Tạo Lịch Vạn Niên & Sổ Ngày Giỗ Gia Tiên (Đẩy Lên Vercel Miễn Phí + Thêm Cửa Sổ Đăng Nhập)

Bộ mã nguồn (`san-pham/lich-gia-tien/`) gồm các file tĩnh gọn nhẹ: `index.html`, `style.css`, `app.js` và thư mục `data/lich.js` (đã dựng sẵn dữ liệu lịch 2024 - 2035). Không cần thuê máy chủ, không quảng cáo, chạy mượt trên cả máy tính lẫn điện thoại.

---

## Phần 1: Dùng ngay trên máy tính (30 giây)

1. Giải nén thư mục mã nguồn vừa tải về.
2. Nhấp đúp vào file `index.html` -> mở bằng Chrome, Edge hoặc Safari là xem được ngay.
3. Vào mục **Sổ gia tiên** để thêm ngày giỗ (theo Âm lịch). Lịch sẽ tự đổi sang Dương lịch hằng năm, tự đếm ngược, tính Giỗ đầu / Giỗ hết, nhắc lễ Tiên thường và cho phép **xuất file `.ics`** để thêm vào Lịch điện thoại tự đổ chuông nhắc.
4. Nhập xong danh sách cả nhà thì bấm **Sao lưu sổ** gửi vào nhóm Zalo gia đình; ai mở lên chỉ cần bấm **Nạp bản sao lưu** là có đủ.

---

## Phần 2: Đẩy lên Vercel miễn phí & ghim ra màn hình chính điện thoại

Để bố mẹ và anh em mở trực tiếp trên điện thoại như một ứng dụng thật:

1. Đăng ký tài khoản miễn phí tại **vercel.com** (đăng nhập nhanh bằng Google hoặc GitHub).
2. Tải thư mục mã nguồn lên một kho **GitHub** (hoặc cài Vercel CLI chạy 1 lệnh `vercel --prod` ngay trong thư mục mã nguồn).
3. Trên Vercel, chọn **Add New Project** -> chọn kho vừa tải lên -> bấm **Deploy**. Chờ 20 giây sẽ nhận được đường link dạng `https://lich-nha-minh.vercel.app`.
4. Mở đường link đó trên điện thoại:
   - **iPhone (Safari):** bấm nút Chia sẻ (ô vuông có mũi tên lên) -> chọn **Thêm vào Màn hình chính**.
   - **Android (Chrome):** bấm dấu 3 chấm góc trên -> chọn **Thêm vào màn hình chính**.

---

## Phần 3: Cách dùng AI gắn thêm cửa sổ đăng nhập (bảo vệ riêng cho gia đình)

Nếu anh chị muốn nhập sẵn danh sách ngày giỗ của dòng họ vào web và **chỉ người trong nhà có tài khoản/mật khẩu mới mở xem được**, chỉ cần tải 3 file `index.html`, `style.css`, `app.js` lên ChatGPT, Claude hoặc Gemini rồi dán nguyên văn câu lệnh dưới đây:

```text
Đây là bộ mã nguồn web tĩnh Lịch Vạn Niên và Sổ Ngày Giỗ Gia Tiên (gồm index.html, style.css, app.js). Hãy giữ nguyên toàn bộ giao diện, dữ liệu lịch và chức năng cũ, chỉ bổ sung thêm một màn hình đăng nhập (cửa sổ khoá) trước khi vào xem lịch:

1. Yêu cầu nhập Tài khoản (hoặc Mã gia đình) và Mật khẩu đúng mới mở khoá nội dung bên trong; nhập sai hiện thông báo tiếng Việt thân thiện.
2. Cho phép tôi tự chỉnh Tài khoản và Mật khẩu cố định ngay đầu file app.js (dùng mã hoá SHA-256 bằng Web Crypto API để không lộ mật khẩu thô trong mã nguồn).
3. Có ô tick "Ghi nhớ đăng nhập" (lưu vào localStorage) để bố mẹ chỉ cần nhập 1 lần trên điện thoại là các lần sau mở lên xem thẳng, không phải gõ lại.
4. Thêm nút "Đăng xuất" gọn gàng ở góc trên cùng.
5. Giao diện cửa sổ đăng nhập cùng tông màu ấm áp, chữ to rõ dễ đọc như trang lịch hiện tại, hiển thị đẹp trên điện thoại.

Trả về cho tôi trọn bộ các file đã cập nhật (index.html, style.css, app.js) để tôi chép đè và đẩy thẳng lên Vercel.
```

### Mở rộng thêm (nếu muốn đổi tên dòng họ & nhập sẵn danh sách ngày giỗ)

Nếu muốn AI làm luôn trong cùng 1 lần, anh chị thêm 2 dòng này vào cuối câu lệnh trên:

```text
6. Đổi tiêu đề trang thành: "Lịch Gia Đình Họ [Tên họ nhà bạn]".
7. Nạp sẵn danh sách ngày giỗ mặc định sau (để ai đăng nhập lần đầu cũng thấy ngay):
   - Giỗ Ông Nội: ngày ... tháng ... Âm lịch (ghi chú: ...)
   - Giỗ Bà Nội: ngày ... tháng ... Âm lịch (ghi chú: ...)
```

> Lưu ý bảo mật nhỏ: Cách mã hoá SHA-256 trên web tĩnh đủ gọn và an toàn để chặn người lạ tò mò khi đẩy lên Vercel miễn phí. Nếu sau này muốn phân quyền nhiều thành viên hoặc đồng bộ dữ liệu sửa chung theo thời gian thực trên nhiều máy, anh chị có thể nhờ AI nối thêm **Supabase Auth** miễn phí.
