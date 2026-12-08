# Sửa huy hiệu Chợ Dev bị đè (v68)

- Nguyên nhân: huy hiệu có chiều rộng cố định (~213px) và không co lại, nên khi thanh trên thiếu chỗ nó tràn sang menu và nút "Tạo video ngay".
- `components/ChodevBadge.tsx`: huy hiệu tự co theo chiều rộng khung chứa (theo ResizeObserver). Dưới mức 0.6 thì ẩn thay vì thu nhỏ thêm.
- Prop mới `fitToParent` (mặc định bật). Thanh bên của app (`AppShell`) tắt tính năng này vì khung ở đó tự co theo huy hiệu.
- `components/Navbar.tsx`: thêm `overflow-hidden` cho khung chứa huy hiệu.
