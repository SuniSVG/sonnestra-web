# Pixel Forge (tab /pixel)

## Tổng quan
Xưởng vẽ pixel art theo khung và lớp, chạy hoàn toàn trên trình duyệt. Không cần đăng nhập, không trừ token, không gọi API Sonnestra. Mục menu nằm trong nhóm "Tạo".

## Tính năng
- Kích thước tự chọn 4 đến 256 px. Đổi kích thước giữ tâm hoặc giữ góc trên trái.
- Công cụ: bút chì (B), tẩy (E), tô loang (G), kẻ thẳng (L), chữ nhật viền (R), lấy màu (I).
- Bảng màu 16 màu khởi đầu, lưu trong dự án, thêm và bớt được.
- Lớp: tối đa 12, có ẩn/hiện, khóa, độ mờ, đổi thứ tự, xóa. Lớp ẩn hoặc khóa không cho vẽ.
- Khung: tối đa 64, có thêm, nhân bản, xóa, đổi thứ tự, thời lượng 20 đến 5000 ms, phát thử (Space), khung trước mờ để căn chuyển động.
- Undo/redo (Ctrl+Z, Ctrl+Shift+Z), tối đa 60 bước. Mỗi nét vẽ là một bước.
- Xuất PNG khung hiện tại, sprite sheet ngang, lưu và mở file `.pixel.json`.

## Cấu trúc
- `lib/pixel/types.ts`: kiểu dữ liệu và giới hạn.
- `lib/pixel/raster.ts`: các phép vẽ và ghép lớp trên buffer RGBA, hàm thuần.
- `lib/pixel/document.ts`: thao tác tài liệu theo kiểu bất biến. Buffer dùng chung giữa các phiên bản, ghi phải sao chép trước.
- `lib/pixel/history.ts`: lịch sử undo/redo dạng ảnh chụp.
- `lib/pixel/project.ts`: lưu và mở JSON, có kiểm tra đầu vào bằng zod.
- `lib/pixel/export.ts`: PNG và sprite sheet.
- `components/pixel/`: PixelStudio, PixelCanvas, ToolPanel, LayerPanel, FrameTimeline.
- `tests/pixel.test.ts`: test logic, chạy trong `scripts/run-tests.ts`.

## Xuất GIF động (lib/pixel/gif.ts)
- Bộ mã hóa GIF89a viết bằng TypeScript thuần, không phụ thuộc thư viện ngoài.
- Lặp vô hạn, mỗi khung có thời lượng riêng (làm tròn theo đơn vị 10 ms của GIF), phóng to 1 đến 16 lần nearest-neighbor.
- Ảnh ≤255 màu được giữ nguyên màu. Ảnh nhiều màu hơn dùng lưới 6×6×6 nên màu có thể lệch.
- Pixel alpha < 128 là trong suốt.

## Tự lưu bản nháp (lib/pixel/autosave.ts)
- Sau mỗi thay đổi khoảng 0,6 giây, dự án được lưu vào localStorage khóa `sonnestra_pixel_draft_v1`.
- Tải lại trang sẽ khôi phục bản nháp. Chỉ có tác dụng trên cùng trình duyệt và máy.
- Dự án vượt 4 triệu ký tự thì không lưu, và footer báo rõ. Trình duyệt chặn lưu trữ cũng được báo.

## Chưa có
- Tích hợp AI. Nút "Tạo bằng AI" đang khóa, là điểm gắn cho bước sau.
- Xuất MP4.
- Lưu dự án lên Supabase, đồng bộ giữa các thiết bị.
- Gộp các thay đổi liên tiếp của thanh trượt độ mờ và ô thời lượng thành một bước undo.
- Asset nhập từ PNG không được lưu vào bản nháp hay file .json.

## Kiểm chứng GIF
- Bộ giải mã LZW độc lập trong tests/pixel-gif.test.ts giải lại mọi độ dài từ 1 đến 700 pixel.
- Pillow (bộ giải mã độc lập) đọc đúng số khung, thời lượng, vòng lặp, vị trí chuyển động và trong suốt.
- Trình duyệt thật: file tải về đúng chữ ký, đúng kích thước, đúng số khung; tải lại trang khôi phục đúng bản nháp.

## Lỗi đã sửa trong lượt này
- Bộ mã hóa LZW ghi EOI sai kích thước mã ở một số độ dài ảnh, làm GIF không đọc được. Đã sửa và có test quét mọi độ dài.

## Ghi chú kỹ thuật
- Canvas có kích thước đúng bằng số pixel, phóng to bằng CSS `image-rendering: pixelated`, nên không mờ khi zoom.
- Mỗi nét vẽ làm việc trên bản sao tạm và chỉ ghi vào tài liệu khi thả chuột.

## Chuyển động (lib/pixel/motion.ts)
- 8 preset: Nhún nhẹ, Nhảy, Co giãn, Rung, Phồng, Nháy trắng, Trượt vào, Quay mặt.
- Mỗi preset là danh sách bước (dịch, co giãn nearest-neighbor, nháy trắng), mỗi bước thành một khung có thời lượng riêng.
- "Tạo N khung sau khung này" áp cho mọi lớp, giữ nguyên khung nguồn, là một bước undo. Chạm giới hạn 64 khung thì bỏ bớt và báo.

## Thư viện asset (lib/pixel/assets.ts)
- 12 asset có sẵn do Sonnestra tự vẽ, giấy phép CC0-1.0: trái tim, đồng xu, ngôi sao, viên ngọc, bình thuốc, kiếm, bom, rương, cây thông, nấm, slime, ô cỏ.
- Dán vào lớp đang chọn (căn giữa khung, pixel trong suốt không ghi đè) hoặc tạo lớp mới chứa asset.
- Nhập PNG/GIF/WebP làm asset (tối đa 128×128 px). Asset nhập chỉ có trong phiên, không lưu vào file .pixel.json, và người dùng tự chịu trách nhiệm giấy phép.
- Chưa tích hợp gói CC0 bên ngoài: cần tải file về rồi nhập từng ảnh, hoặc bổ sung bằng một bước xử lý riêng.

## Kiểm thử
- tests/pixel-motion.test.ts: preset, phép biến đổi, khung nguồn không đổi, giới hạn khung, dán asset, asset nhập.
- Trình duyệt thật: luồng chuyển động (chấm đỏ đi lên đúng từng bước), dán asset, khóa lớp, nhập PNG, file không phải ảnh.
