# Tối ưu thanh bên (v69)

- Trang chủ đứng riêng ở đầu menu, không còn nhóm "Studio" một mục.
- Các nhóm Tạo, Thư viện, Khác có thể thu gọn/mở rộng. Nhóm "Khác" mặc định đóng. Nhóm đang mở trang luôn được mở sẵn.
- Nút "Thu gọn" ở chân thanh bên: chế độ chỉ có icon, có tooltip, rộng 64px.
- Trạng thái thu gọn và nhóm đã đóng/mở được lưu trong trình duyệt (`localStorage`, khóa `sonnestra.nav.v1`).
- Mục đang chọn có thanh xanh bên trái. Mục gọn hơn (py-1.5, chữ 13px).
- Phần menu cuộn độc lập. Đầu thanh (logo) và chân (nút thu gọn) cố định, nên menu không bị đẩy xuống mép.
- Mục "Dịch video" có nhãn "Mới".
- Menu điện thoại dùng cùng component, không có nút thu gọn.
- Thêm khóa i18n: nav.new, nav.collapseSidebar, nav.expandSidebar.
