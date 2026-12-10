# Tab Mô phỏng (v126)

## Điều hướng (v126)
- Menu có nhóm **Mô phỏng** riêng, mở sẵn, với 4 mục con: **Zalo**, **Messenger**, **Discord**, **Threads**. Mục này bỏ khỏi nhóm Tạo ở v125.
- Mỗi mục mở đúng chế độ qua URL: `/simulate/zalo`, `/simulate/messenger`, `/simulate/discord`, `/simulate/threads`. Đổi chế độ trong panel cũng cập nhật URL và mục đang chọn trong menu.
- `/simulate` chuyển về `/simulate/zalo`. Đường dẫn khác không hợp lệ trả 404.
- Chế độ trên URL được ưu tiên hơn chế độ đã lưu trong trình duyệt.
- Lý do nhóm mới không hiện ở v125: trạng thái thu gọn nhóm đã lưu trong trình duyệt ghi đè mặc định mở. Nhóm Mô phỏng là nhóm mới nên luôn mở sẵn. Các nhóm cũ giữ trạng thái đã lưu.

## Tính năng
- Tab là bản tích hợp của Zalo Web, gồm 4 chế độ nền tảng: **Zalo**, **Messenger**, **Discord**, **Threads**.
- Bảng điều khiển có 4 mục con: Tải tin, Nhóm, Phòng, Giọng (VieNeu). Xuất ghi âm WAV và xuất video đầy đủ giữ nguyên như bản gốc.
- Chạy hoàn toàn trên trình duyệt, không gọi API của Sonnestra và không trừ token. Không yêu cầu đăng nhập.
- Trạng thái làm việc lưu trong trình duyệt (localStorage, khóa `sonnestra_simulate_workspace_v1`), tách khỏi bản Zalo độc lập.
- Chế độ tối: `app/globals.css` thêm `@custom-variant dark` để `dark:` theo class `.dark` trên `<html>`, như bản Zalo gốc. Sonnestra hiện không dùng `dark:` nên không ảnh hưởng trang khác. Khi rời tab, class `dark` được gỡ bỏ.

## Tối ưu kích thước
- **Wasm ONNX runtime tải từ CDN** (jsDelivr, `onnxruntime-web@1.31.1`), không còn thư mục `public/ort/` (khoảng 43 MB). Dùng chung hằng số `ORT_WASM_BASE` với `lib/vieneu/`. Các file CDN khớp từng byte với gói npm 1.31.1.
- **Avatar nén**: 5 ảnh avatar từ 1024×1024 xuống 128×128 JPEG (chất lượng 85), tổng từ khoảng 3,4 MB xuống 27 KB. Giữ nguyên tên file. UI hiển thị avatar tối đa 40px nên không thấy khác biệt.
- Không đưa `tsconfig.tsbuildinfo` (file cache sinh ra khi typecheck) vào gói phát hành.

## Lưu ý
- Giao diện tab hiện chỉ có tiếng Việt. Chỉ tên mục menu có bản tiếng Anh.
- Tải wasm và model VieNeu cần truy cập `cdn.jsdelivr.net` và `huggingface.co`. Các domain này đã có trong CSP của Sonnestra.
