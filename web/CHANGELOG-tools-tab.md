# Nhóm Công cụ, v0.3.0

- Thêm nhóm menu "Công cụ" (`nav.groupTools`) giữa "Thư viện" và "Khác", ở thanh bên và menu điện thoại.
- Đưa "Xóa logo Gemini" từ nhóm Assets Helper sang nhóm Công cụ.
- Thêm "Nén ảnh" (`/image-compressor`) vào nhóm Công cụ. Trang này là trang công khai, mở ngoài khung ứng dụng.
- Khóa i18n mới: `nav.groupTools`, `nav.imageCompressor` (vi, en, zh). Đã kiểm tra mọi khóa vi đều có bản en.
- Cấu trúc menu cũ không bị ảnh hưởng. Trạng thái mở/đóng nhóm lưu trong localStorage sẽ dùng mặc định cho nhóm mới (mở).
