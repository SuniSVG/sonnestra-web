import { check } from './assert.ts';
import { formatWait, isSlowWait, SLOW_HINT_MS } from '../lib/artes-chat/status.ts';
import { buildPayload, extractReply } from '../lib/artes-chat/gradio.ts';
import { connectErrorCode } from '../lib/artes-chat/diagnose.ts';
import { parseAudioType, voiceLang, voiceLangFromLocale } from '../lib/artes-chat/voice.ts';
import { clearDraft, draftKey, loadDraft, MAX_DRAFT_CHARS, saveDraft, type DraftStorage } from '../lib/artes-chat/draft.ts';
import {
  classifyEnqueueStatus, configWarnings, errorCodeForEnqueue, otherHistoryFormat, shouldRetryOtherFormat,
} from '../lib/artes-chat/diagnose.ts';

const base = {
  gradioUrl: 'https://example.com',
  usingDefaultGradioUrl: false,
  workerUrlSet: true,
  workerSecretLength: 40,
  onNetlify: true,
};

function testConfigWarnings() {
  console.log('  • cảnh báo cấu hình');
  check(configWarnings(base).length === 0, 'cấu hình đầy đủ không có cảnh báo');
  const def = configWarnings({ ...base, usingDefaultGradioUrl: true });
  check(def.length === 0, 'Space HF mặc định không còn bị cảnh báo là link tạm');
  const hf = configWarnings({ ...base, gradioUrl: 'https://huggingface-projects-gemma-3-12b-it.hf.space' });
  check(hf.length === 0, 'Space hf.space không bị coi là link gradio.live tạm');
  const temp = configWarnings({ ...base, gradioUrl: 'https://abc.gradio.live' });
  check(temp.some((w) => w.includes('gradio.live')), 'cảnh báo link gradio.live tạm');
  const shortSecret = configWarnings({ ...base, workerSecretLength: 10 });
  check(shortSecret.some((w) => w.includes('ARTES_WORKER_SECRET')), 'cảnh báo khóa bí mật ngắn');
  const noWorker = configWarnings({ ...base, workerUrlSet: false });
  check(noWorker.some((w) => w.includes('ARTES_WORKER_URL')), 'cảnh báo Netlify thiếu worker');
  const notNetlify = configWarnings({ ...base, workerUrlSet: false, onNetlify: false });
  check(notNetlify.length === 0, 'chạy local không cảnh báo worker');
}

function testEnqueueClassification() {
  console.log('  • phân loại kết quả đưa vào hàng');
  check(classifyEnqueueStatus(202) === 'queued', '202 là đã đưa vào hàng');
  check(classifyEnqueueStatus(200) === 'queued', '200 là đã đưa vào hàng');
  check(classifyEnqueueStatus(401) === 'not_configured', '401 là sai khóa bí mật, không phải máy bận');
  check(classifyEnqueueStatus(500) === 'failed', '5xx là worker lỗi');
  check(errorCodeForEnqueue('not_configured') === 'not_configured', 'mã lỗi cấu hình đúng');
  check(errorCodeForEnqueue('failed') === 'upstream_unavailable', 'mã lỗi máy bận đúng');
}

function testHistoryFallback() {
  console.log('  • đổi định dạng lịch sử khi Gradio từ chối');
  check(shouldRetryOtherFormat('upstream_error', 'Data incompatible with messages format', 2), 'thử lại khi lỗi định dạng');
  check(!shouldRetryOtherFormat('upstream_error', 'Data incompatible with messages format', 0), 'không thử lại khi lượt đầu không có lịch sử');
  check(!shouldRetryOtherFormat('upstream_timeout', 'validation', 2), 'không thử lại khi hết giờ');
  check(!shouldRetryOtherFormat('upstream_error', 'connection reset', 2), 'không thử lại lỗi mạng như lỗi định dạng');
  check(otherHistoryFormat('pairs') === 'messages', 'pairs đổi sang messages');
  check(otherHistoryFormat('messages') === 'pairs', 'messages đổi sang pairs');
}

function testWaitFormat() {
  console.log('  • định dạng thời gian chờ');
  check(formatWait(0) === '0s', 'mới bắt đầu là 0s');
  check(formatWait(42_900) === '42s', 'làm tròn xuống theo giây');
  check(formatWait(65_000) === '1 phút 5s', 'trên 1 phút hiện phút và giây');
  check(!isSlowWait(SLOW_HINT_MS - 1), 'chưa tới ngưỡng thì không gợi ý');
  check(isSlowWait(SLOW_HINT_MS), 'đúng ngưỡng 60 giây thì gợi ý');
}

function testConnectErrorCode() {
  console.log('  • phân loại lỗi kết nối Gradio');
  check(connectErrorCode('Could not resolve app config. (received status 404 when fetching the app config)') === 'not_configured', '404 là lỗi cấu hình');
  check(connectErrorCode('Space "x/y" could not be accessed (received a 404 response from the Hugging Face API)') === 'not_configured', 'Space không truy cập được là lỗi cấu hình');
  check(connectErrorCode('Quá 60s ở bước kết nối') === 'upstream_unavailable', 'quá thời gian là máy bận, thử lại được');
}

function fakeStorage(): DraftStorage & { data: Map<string, string> } {
  const data = new Map<string, string>();
  return {
    data,
    getItem: (k) => data.get(k) ?? null,
    setItem: (k, v) => void data.set(k, v),
    removeItem: (k) => void data.delete(k),
  };
}

function testDrafts() {
  console.log('  • lưu nháp theo cuộc trò chuyện');
  const st = fakeStorage();
  check(draftKey(null) === 'artes:draft:new', 'chat mới dùng khóa new');
  check(draftKey('abc') !== draftKey('xyz'), 'mỗi cuộc trò chuyện có khóa riêng');
  saveDraft(st, draftKey('abc'), 'soạn email nghỉ phép');
  check(loadDraft(st, draftKey('abc')) === 'soạn email nghỉ phép', 'nháp được khôi phục');
  check(loadDraft(st, draftKey('xyz')) === '', 'nháp không lọt sang cuộc khác');
  saveDraft(st, draftKey('abc'), '   ');
  check(loadDraft(st, draftKey('abc')) === '', 'nháp toàn khoảng trắng bị xóa');
  saveDraft(st, draftKey('abc'), 'x');
  clearDraft(st, draftKey('abc'));
  check(loadDraft(st, draftKey('abc')) === '', 'clearDraft xóa nháp sau khi gửi');
  saveDraft(st, draftKey('big'), 'a'.repeat(MAX_DRAFT_CHARS + 50));
  check(loadDraft(st, draftKey('big')).length === MAX_DRAFT_CHARS, 'nháp bị giới hạn độ dài');
  check(loadDraft(null, draftKey('abc')) === '', 'không có storage (SSR, riêng tư) thì không lỗi');
  const broken: DraftStorage = { getItem: () => { throw new Error('denied'); }, setItem: () => { throw new Error('full'); }, removeItem: () => { throw new Error('x'); } };
  check(loadDraft(broken, 'k') === '' && (saveDraft(broken, 'k', 'a'), true), 'storage bị chặn không làm sập chat');
}

function testVoiceRules() {
  console.log('  • quy tắc giọng nói phía web');
  check(parseAudioType('audio/webm;codecs=opus') === 'audio/webm', 'bỏ codecs khi nhận Content-Type');
  check(parseAudioType('AUDIO/MP4') === 'audio/mp4', 'không phân biệt hoa thường');
  check(parseAudioType('application/json') === null, 'từ chối không phải âm thanh');
  check(parseAudioType(null) === null, 'thiếu Content-Type thì từ chối');
  check(voiceLang('vi') === 'vi' && voiceLang('en') === 'en', 'chỉ nhận vi hoặc en');
  check(voiceLang('fr') === '' && voiceLang(null) === '', 'ngôn ngữ lạ thì để Whisper tự nhận');
  check(voiceLangFromLocale('en-US') === 'en', 'locale en thì nhận dạng tiếng Anh');
  check(voiceLangFromLocale('vi-VN') === 'vi' && voiceLangFromLocale(undefined) === 'vi', 'mặc định là tiếng Việt');
}

function testSpaceAndPayloadShape() {
  console.log('  • Space ID và dạng payload đa phương tiện');
  const multimodal = { parameter_name: 'message', label: 'Message', python_type: { type: 'dict(text: str, files: list[filepath])' }, component: 'Multimodal Textbox' };
  const sys = { parameter_name: 'system_prompt', label: 'System Prompt', parameter_has_default: true, parameter_default: 'You are a helpful assistant.' };
  const tokens = { parameter_name: 'max_new_tokens', label: 'Max New Tokens', parameter_has_default: true, parameter_default: 700 };
  const d = buildPayload([multimodal, sys, tokens], { message: 'xin chào', history: [], system: 'Bạn là Artes 1.0' }, 'pairs');
  check(JSON.stringify(d[0]) === JSON.stringify({ text: 'xin chào', files: [] }), 'ô đa phương tiện nhận {text, files}');
  check(d[1] === 'Bạn là Artes 1.0', 'system_prompt nhận persona, không bị lẫn với tin nhắn');
  check(d[2] === 700, 'max_new_tokens giữ mặc định của Space');
  check(extractReply([{ text: 'Chào bạn' }]) === 'Chào bạn', 'đọc câu trả lời dạng {text}');
  check(extractReply([{ response: 'Đã xong' }]) === 'Đã xong', 'đọc câu trả lời dạng {response}');
  const legacy = buildPayload([{ parameter_name: 'message', label: 'Message' }], { message: 'hi', history: [] }, 'pairs');
  check(legacy[0] === 'hi', 'ô văn bản thường vẫn nhận chuỗi');
}

export function runArtesChatV3Tests() {
  testWaitFormat();
  testConfigWarnings();
  testEnqueueClassification();
  testHistoryFallback();
  testSpaceAndPayloadShape();
  testConnectErrorCode();
  testDrafts();
  testVoiceRules();
}
