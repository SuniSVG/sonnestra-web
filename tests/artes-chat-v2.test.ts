import { check } from './assert.ts';
import { toSpeechText } from '../lib/artes-chat/speech-text.ts';
import { buildTranscript, transcriptFilename, transcriptMessages } from '../lib/artes-chat/transcript.ts';
import { chatBodySchema, feedbackBodySchema } from '../lib/artes-chat/validate.ts';
import { isRateable, isStoppable } from '../lib/artes-chat/status.ts';
import { signTrainBody, pushTrainEvents, trainEnabled } from '../lib/artes-chat/train-log.ts';
import { allowFeedback } from '../lib/artes-chat/rate-limit.ts';
import { ARTES_LIMITS } from '../lib/artes-chat/limits.ts';
import type { MessageDTO } from '../lib/artes-chat/types.ts';

const ID = '11111111-1111-4111-8111-111111111111';

function msg(over: Partial<MessageDTO>): MessageDTO {
  return {
    id: 'm', seq: 1, role: 'user', content: 'x', status: 'complete', errorCode: null, latencyMs: null,
    tokensInEst: 0, tokensOutEst: 0, replacesId: null, createdAt: '2026-12-19T00:00:00Z', ...over,
  };
}

function testSpeechText() {
  console.log('  • văn bản đọc VieNeu');
  const md = '## Tiêu đề\n\nĐây là **quan trọng** và `code` với [liên kết](https://a.b/c).\n\n- ý một\n- ý hai';
  const out = toSpeechText(md);
  check(!out.includes('*') && !out.includes('`') && !out.includes('#'), `bỏ ký hiệu markdown: ${out}`);
  check(out.includes('liên kết') && !out.includes('https'), 'link được thay bằng chữ, không đọc URL');
  check(out.includes('quan trọng'), 'giữ chữ trong đậm');

  const code = 'Xem đoạn sau:\n```python\nprint("x")\n```\nXong.';
  const c = toSpeechText(code);
  check(!c.includes('print') && c.includes('đoạn mã'), `khối code được thay: ${c}`);

  const table = '| a | b |\n|---|---|\n| 1 | 2 |\n\nKết luận.';
  const t = toSpeechText(table);
  check(t.includes('Có bảng dữ liệu') && t.includes('Kết luận'), `bảng được ghi chú: ${t}`);

  const long = 'Câu một. '.repeat(200);
  const cut = toSpeechText(long, 100);
  check(cut.length <= 100, 'không vượt giới hạn');
  check(toSpeechText('   ') === '', 'rỗng thì rỗng');
}

function testTranscript() {
  console.log('  • sao chép và xuất cuộc trò chuyện');
  const list: MessageDTO[] = [
    msg({ id: 'a', seq: 1, role: 'user', content: 'Hỏi gì đó' }),
    msg({ id: 'b', seq: 2, role: 'assistant', content: 'Bản cũ', status: 'superseded' }),
    msg({ id: 'c', seq: 3, role: 'assistant', content: 'Trả lời', status: 'complete' }),
    msg({ id: 'd', seq: 4, role: 'user', content: 'Lỗi', status: 'complete' }),
    msg({ id: 'e', seq: 5, role: 'assistant', content: '', status: 'error' }),
    msg({ id: 'f', seq: 6, role: 'assistant', content: 'Dở dang', status: 'stopped' }),
  ];
  const kept = transcriptMessages(list).map((m) => m.id).join(',');
  check(kept === 'a,c,d,f', `bỏ tin superseded, error: ${kept}`);

  const text = buildTranscript(list, { title: 'Thử', exportedAt: new Date('2026-12-19T10:00:00Z') });
  check(text.startsWith('Thử'), 'có tiêu đề');
  check(text.includes('Bạn:\nHỏi gì đó') && text.includes('Artes:\nTrả lời'), 'nhãn đúng');
  check(text.includes('Artes (đã dừng):'), 'đánh dấu tin đã dừng');
  check(!text.includes('Bản cũ'), 'không chép bản đã thay thế');

  const md = buildTranscript(list, { title: 'Thử', format: 'markdown' });
  check(md.startsWith('# Thử') && md.includes('## Bạn') && md.includes('## Artes'), 'định dạng markdown');

  check(transcriptFilename('Đề thi Toán: bài 1!') === 'De-thi-Toan-bai-1.md', `tên file: ${transcriptFilename('Đề thi Toán: bài 1!')}`);
  check(transcriptFilename('   ') === 'artes-chat.md', 'tên file rỗng có mặc định');
}

function testEditAndFeedbackSchemas() {
  console.log('  • schema sửa tin và phản hồi');
  check(chatBodySchema.safeParse({ conversationId: ID, editMessageId: ID, message: 'sửa' }).success, 'sửa tin hợp lệ');
  check(!chatBodySchema.safeParse({ conversationId: ID, editMessageId: 'abc', message: 'sửa' }).success, 'id sửa sai bị từ chối');
  check(!chatBodySchema.safeParse({ conversationId: ID, editMessageId: ID, message: 'sửa', extra: 1 }).success, 'trường lạ khi sửa bị từ chối');
  check(chatBodySchema.safeParse({ conversationId: ID, regenerate: true }).success, 'tạo lại vẫn hợp lệ');

  check(feedbackBodySchema.safeParse({ rating: 'like' }).success, 'thích không kèm gì');
  check(feedbackBodySchema.safeParse({ rating: 'dislike', reasons: ['inaccurate'], comment: 'sai', correctedText: 'đúng' }).success, 'không thích đầy đủ');
  check(!feedbackBodySchema.safeParse({ rating: 'love' }).success, 'đánh giá lạ bị từ chối');
  check(!feedbackBodySchema.safeParse({ rating: 'dislike', reasons: ['nope'] }).success, 'lý do lạ bị từ chối');
  check(!feedbackBodySchema.safeParse({ rating: 'dislike', comment: 'x'.repeat(1001) }).success, 'ghi chú quá dài bị từ chối');
  check(!feedbackBodySchema.safeParse({ rating: 'like', user_id: 'x' }).success, 'trường lạ bị từ chối');
}

function testStatusHelpers() {
  console.log('  • trạng thái có thể dừng và phản hồi');
  check(isStoppable('pending') && isStoppable('streaming') && !isStoppable('complete'), 'chỉ tin đang chờ mới dừng được');
  check(isRateable('complete') && isRateable('truncated') && !isRateable('error') && !isRateable('stopped'), 'chỉ tin hoàn chỉnh mới được đánh giá');
  check(ARTES_LIMITS.maxSpeechChars === 1000, 'giới hạn đọc khớp với engine VieNeu');
}

async function testTrainLog() {
  console.log('  • đồng bộ sang VPS huấn luyện');
  const raw = '{"a":1}';
  const sig = signTrainBody(raw, 1700000000, 'k'.repeat(32));
  check(sig === signTrainBody(raw, 1700000000, 'k'.repeat(32)), 'chữ ký xác định');
  check(sig !== signTrainBody(raw, 1700000001, 'k'.repeat(32)), 'đổi timestamp đổi chữ ký');
  check(/^[0-9a-f]{64}$/.test(sig), 'chữ ký là hex SHA-256');
  // Vector cố định, cùng giá trị với artes-log/tests/artes-log.test.ts: hai bên phải ký giống nhau.
  check(
    signTrainBody('{"a":1}', 1700000000, 'k'.repeat(32)) === '6935b796c0fec66e5dee52c86c7fd1218a424c32f1adb239ff2893c31e54f033',
    'vector chữ ký khớp với VPS',
  );
  // Không cấu hình ARTES_TRAIN_URL trong môi trường test: không gửi gì, không ném lỗi.
  check(trainEnabled() === false, 'mặc định tắt khi thiếu URL/khóa');
  const sent = await pushTrainEvents([]);
  check(sent === false, 'lô rỗng không gửi');
}

function testFeedbackRateLimit() {
  console.log('  • giới hạn phản hồi');
  const user = `fb-${Math.random()}`;
  const t = 5_000_000;
  let ok = 0;
  for (let i = 0; i < 70; i++) if (allowFeedback(user, t + i)) ok++;
  check(ok === ARTES_LIMITS.feedbackRateLimitPerMinute, `phản hồi tối đa ${ARTES_LIMITS.feedbackRateLimitPerMinute}/phút, thực tế ${ok}`);
}

export async function runArtesChatV2Tests() {
  console.log('▶ Artes chat v109');
  testSpeechText();
  testTranscript();
  testEditAndFeedbackSchemas();
  testStatusHelpers();
  await testTrainLog();
  testFeedbackRateLimit();
}
