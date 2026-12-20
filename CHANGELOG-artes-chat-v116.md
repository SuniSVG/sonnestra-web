# v116: lưu nháp tin nhắn, gửi không bị lặp, ô nhập rõ trạng thái

## Vấn đề đã thấy
- Sau khi gửi, nội dung vẫn còn trong ô nhập cho đến khi server trả lời. Người dùng dễ tưởng chưa gửi và gửi lại.
- Nội dung đang soạn bị mất khi chuyển cuộc trò chuyện hoặc tải lại trang.

## Thay đổi
- **Xóa ô nhập ngay khi gửi.** Nếu gửi lỗi, nội dung được trả lại vào ô nhập và lưu thành nháp. Nếu người dùng đã gõ tiếp, nội dung cũ không ghi đè.
- **Nháp theo từng cuộc trò chuyện.** Lưu trên trình duyệt (localStorage), khôi phục khi quay lại cuộc đó hoặc tải lại trang. Chat mới có nháp riêng. Không gửi nháp lên server.
- **Nháp tự xóa khi gửi thành công** và không bị lộ sang cuộc khác.
- Ô nhập hiện "Nháp được lưu trên trình duyệt" khi có nội dung, để người dùng biết nội dung không mất.
- Nháp tối đa 8000 ký tự. Trình duyệt chặn bộ nhớ (chế độ riêng tư) thì chat vẫn hoạt động, chỉ không lưu nháp.

## Mã mới
- `lib/artes-chat/draft.ts`: hàm thuần (`draftKey`, `loadDraft`, `saveDraft`, `clearDraft`), nhận storage làm tham số để test.
- `Composer` nhận prop `conversationId`. `ArtesChatApp` truyền `activeId` vào.

## Kiểm chứng
- Test Artes pass, gồm test nháp: khóa theo cuộc trò chuyện, không lọt sang cuộc khác, xóa khoảng trắng, giới hạn độ dài, storage bị chặn không làm sập chat.
- Typecheck sạch cho `Composer.tsx` (React 18.3.1, lucide-react 0.383.0), `draft.ts`, và phần lõi Artes.

## Chưa kiểm chứng
- Chưa mở trình duyệt. Luồng gửi, khôi phục nháp và giao diện chưa được kiểm thử thủ công. Cần thử: gõ dở, chuyển cuộc, tải lại trang; gửi rồi kiểm tra ô nhập trống; tắt mạng rồi gửi để kiểm tra nội dung được trả lại.
- Chưa chạy `next build`.

## Không thay đổi
- Luồng server, VPS worker, phần Artes trả lời và phần huấn luyện.
