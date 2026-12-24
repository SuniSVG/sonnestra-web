# v117: ghi âm giọng nói trong Artes (ghi âm -> Whisper tiny -> chữ trong ô nhập)

## Trải nghiệm
- Nút micro bên cạnh nút gửi. Bấm để ghi, bấm vuông để dừng (tự dừng sau 60 giây).
- Chữ nhận dạng được **nối vào ô nhập**, không tự gửi. Bạn đọc lại, sửa nếu cần, rồi gửi.
- Trạng thái: "Đang ghi · 12s / 60s", "Đang nhận dạng giọng nói…". Lỗi hiện ngay dưới ô nhập, bấm để tắt.
- Không hỗ trợ ghi âm (trình duyệt cũ, không có micro): nút ẩn đi.

## Luồng kỹ thuật
- Trình duyệt: `MediaRecorder` (webm/opus trên Chrome, mp4 trên Safari) -> `POST /api/artes-chat/transcribe?lang=vi|en`.
- Route web (`app/api/artes-chat/transcribe`): xác thực người dùng, giới hạn 10 lượt/phút, kiểm tra Content-Type và kích thước (4 MB), chuyển tiếp sang VPS kèm `x-artes-secret`, timeout 60 giây. Không lưu âm thanh.
- VPS (`/artes-worker/transcribe`): ffmpeg -> WAV mono 16 kHz, faster-whisper `tiny`, xóa file tạm.
- Ngôn ngữ: lấy từ `navigator.language` (en -> en, còn lại -> vi).

## Cấu hình mới (Netlify)
- `ARTES_TRANSCRIBE_URL=https://<media>/artes-worker/transcribe`. Để trống thì nút ghi âm báo chưa cấu hình.
- Cần `ARTES_WORKER_SECRET` (≥ 32 ký tự) giống với VPS.

## Mã mới
- `lib/artes-chat/voice.ts`: `parseAudioType`, `voiceLang`, `voiceLangFromLocale`.
- `components/artes-chat/chat/useVoiceInput.ts`: hook ghi âm, dừng micro khi rời trang.
- `ArtesErrorCode` thêm `voice_too_large` (413).
- `api.transcribe(blob, locale)` trong `lib/artes-chat/client.ts`.

## Kiểm chứng
- Test Artes pass, gồm test quy tắc giọng nói phía web.
- Typecheck sạch cho `Composer.tsx`, `useVoiceInput.ts`, `client.ts`, `voice.ts`, và phần lõi.
- Đã chạy thật phía VPS (xem changelog worker v0.12): ghi âm WebM -> WAV -> nhận dạng, và các trường hợp lỗi.

## Chưa kiểm chứng
- Route `app/api/artes-chat/transcribe/route.ts` chưa typecheck được (thiếu `next` trong môi trường build) và chưa chạy trên Netlify.
- Chưa mở trình duyệt để thử ghi âm: cần thử trên Chrome, Safari iOS và Android.
- Model faster-whisper tiny thật chưa được tải và chạy (không có Internet trong môi trường build).
- Netlify giới hạn body 6 MB, nên giới hạn 4 MB của Artes nằm trong giới hạn đó.

## Riêng tư
- Giọng nói được xử lý trên VPS của bạn, không gửi đến bên thứ ba. Âm thanh bị xóa ngay sau khi nhận dạng.
- Nên cập nhật mục ghi âm trong trang chính sách bảo mật nếu có thu thập giọng nói.
