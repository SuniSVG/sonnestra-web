# SESSION_CHECKPOINT · Sonnestra Artes (2026-12-20, cập nhật lần cuối)

## 1. Goal
Artes 1.0 chạy trên Gemma 3 12B qua Gradio (tạm thời). Đang làm: nhập liệu tiếng Việt bằng giọng nói (ghi âm -> Whisper tiny -> chữ trong ô nhập).

## 2. State
- DONE: Artes trả lời (đã xác nhận bằng ảnh chat). Lỗi 404 do ARTES_GRADIO_URL cũ trên VPS.
- DONE: web v117 (nút micro, route transcribe, hook ghi âm), VPS v0.12.0 (POST /transcribe, nginx, changelog).
- DONE: chạy thật worker VPS: WebM -> WAV mono 16 kHz -> nhận dạng (worker Whisper giả), các lỗi 401/400/422/413.
- NOT VERIFIED: model faster-whisper tiny thật; route Next trên Netlify; ghi âm trên trình duyệt thật.

## 3. Decisions
- D-008: tái dùng worker faster-whisper có sẵn, model tiny chỉ cho Artes (extraEnv).
- Chữ nhận dạng vào ô nhập, không tự gửi.
- Âm thanh xóa ngay sau nhận dạng, không lưu.
- D-006: token HF dùng kho provider_keys chung. D-007: lỗi 404 là lỗi cấu hình.

## 4. Files
- VPS: src/artes-worker/main.ts (route /transcribe), src/lib/artes-chat/voice.ts, src/engine/whisper.ts (extraEnv), src/tests/artes-voice.test.ts, src/deploy/nginx/sonnestra-artesworker.conf.
- Web: app/api/artes-chat/transcribe/route.ts, components/artes-chat/chat/useVoiceInput.ts, Composer.tsx (nút mic), lib/artes-chat/voice.ts, client.ts (transcribe), config/artes-chat.ts (transcribeUrl).

## 5. Verify
- cd verify2 && npx tsc -p tsconfig.ui.json && npx tsc -p tsconfig.check.json && npx tsx run-artes.ts  (ALL ARTES TESTS PASSED)
- VPS: node --import tsx --test src/tests/artes-voice.test.ts (3 pass)
- VPS worker end-to-end: xem CHANGELOG-artes-worker-v0_12.md.

## 6. Next
1. Deploy web v117: đặt ARTES_TRANSCRIBE_URL trên Netlify.
2. VPS: làm theo mục "Triển khai trên VPS" trong CHANGELOG-artes-worker-v0_12.md (venv, tải model tiny, env, nginx reload, restart).
3. Thử ghi âm trên Chrome và Safari iOS. Ghi lại kết quả vào changelog.
4. Thêm mục ghi âm vào trang chính sách bảo mật.

## 7. Open questions
- Model tiny có đủ chính xác cho tiếng Việt không? Nếu không, thử base (ARTES_WHISPER_MODEL=base, chậm hơn).
- Có cần giới hạn ghi âm theo ngày, ngoài giới hạn 10 lượt/phút?

## Constraints
- Không lưu secret trong file này. Nếu cần kiểm tra cấu hình, xem /api/artes-chat/health (admin).
