import { check } from './assert.ts';
import {
  DEFAULT_SUBTITLE_STYLE,
  REF_WIDTH,
  buildAssFile,
  estimateLineWidth,
  layoutCueLines,
  sanitizeSubtitleStyle,
  stretchCueTimings,
} from '../lib/localsub/subtitle-style.ts';
import { cueLineParts, exportToSRT } from '../lib/localsub/subtitle-format.ts';
import type { SubtitleCue } from '../lib/localsub/types.ts';

const cues: SubtitleCue[] = [
  { id: 'a', index: 0, start: 0, end: 0.5, text: 'Hello there my friend', translatedText: 'Xin chào bạn tôi' },
  { id: 'b', index: 1, start: 0.6, end: 3, text: 'Short', translatedText: 'Ngắn' },
];

export function runSubtitleStyleTests() {
  console.log('\n--- Testing phụ đề: chế độ, kiểu, co chữ, kéo dài thời gian ---');

  check(cueLineParts(cues[0], 'bilingual').join('|') === 'Xin chào bạn tôi|Hello there my friend', 'Song ngữ: bản dịch trên, bản gốc dưới');
  check(cueLineParts(cues[0], 'bilingual-reversed')[0] === 'Hello there my friend', 'Song ngữ đảo: bản gốc trên');
  check(cueLineParts(cues[0], 'translated').length === 1 && cueLineParts(cues[0], 'original')[0] === 'Hello there my friend', 'Chỉ một ngôn ngữ mỗi chế độ');
  check(exportToSRT(cues, 'bilingual').includes('Xin chào bạn tôi\nHello'), 'SRT xuất theo chế độ mới');

  const small = layoutCueLines(cueLineParts(cues[0], 'bilingual-small'), { ...DEFAULT_SUBTITLE_STYLE, mode: 'bilingual-small', autoFit: false });
  check(small[0].size === 36 && small[1].size === 25, 'Dòng gốc nhỏ theo tỉ lệ 70%');

  const short = layoutCueLines(['x'.repeat(40)], { ...DEFAULT_SUBTITLE_STYLE, autoFit: true, maxWidthPct: 90 });
  check(short[0].size === 36, 'Dòng ngắn giữ nguyên cỡ chữ');
  const medium = layoutCueLines(['x'.repeat(60)], { ...DEFAULT_SUBTITLE_STYLE, autoFit: true, maxWidthPct: 90 });
  check(medium[0].size === 34, 'Dòng hơi dài được co còn 34px');
  check(estimateLineWidth('x'.repeat(60), medium[0].size, false) <= REF_WIDTH * 0.9, 'Sau khi co, dòng vừa khung');
  const off = layoutCueLines(['x'.repeat(200)], { ...DEFAULT_SUBTITLE_STYLE, autoFit: false });
  check(off[0].size === 36, 'Tắt tự co thì không đổi cỡ');

  const single: SubtitleCue[] = [{ id: 'c', index: 0, start: 0, end: 0.2, text: 'Ngắn', translatedText: 'Ngắn' }];
  const stretched = stretchCueTimings(single, true);
  check(stretched[0].end === 1.2, 'Câu quá ngắn được kéo tới thời gian đọc tối thiểu');
  check(stretchCueTimings(cues, true)[0].end <= cues[1].start - 0.05 + 1e-9, 'Kéo dài không chồng lên câu kế tiếp');
  check(stretchCueTimings(single, false)[0].end === 0.2, 'Tắt kéo dài thì giữ nguyên thời gian');

  const ass = buildAssFile(cues, { ...DEFAULT_SUBTITLE_STYLE, mode: 'bilingual', textColor: '#FF0000' });
  check(ass.includes('PlayResX: 1280') && ass.includes('PlayResY: 720'), 'File ASS có khung tham chiếu 1280x720');
  check(ass.includes('&H000000FF'), 'Màu chữ đổi đúng sang định dạng ASS BGR');
  check(ass.includes('Dialogue: 0,0:00:00.00,0:00:00.55,Default'), 'Thời gian câu đầu được kéo nhưng không chạm câu sau');
  check(ass.includes('Xin chào bạn tôi\\N{\\fs'), 'Xuống dòng giữa hai dòng dùng \\N của ASS');

  const small2 = buildAssFile(cues, { ...DEFAULT_SUBTITLE_STYLE, mode: 'bilingual-small', autoFit: false });
  check(small2.includes('\\fs25}'), 'Chế độ song ngữ nhỏ có dòng phụ cỡ 25');

  const injected = buildAssFile(
    [{ id: 'x', index: 0, start: 0, end: 1, text: '{\\b1}evil}', translatedText: 'ok' }],
    { ...DEFAULT_SUBTITLE_STYLE, mode: 'translated' }
  );
  check(!injected.includes('{\\b1}') && !/Dialogue:.*\{[^\\]/.test(injected), 'Ký tự ASS trong nội dung bị vô hiệu hóa');

  const boxed = buildAssFile(cues, { ...DEFAULT_SUBTITLE_STYLE, boxEnabled: true, boxColor: '#000000', boxOpacity: 100 });
  check(boxed.includes(',3,') && boxed.includes('&H00000000,0'), 'Nền hộp: BorderStyle 3 với màu đục');

  const clean = sanitizeSubtitleStyle({ mode: 'xx', fontSize: 999, textColor: 'red', position: 'left', fadeMs: -5 });
  check(clean.mode === DEFAULT_SUBTITLE_STYLE.mode && clean.fontSize === 96, 'Giá trị sai bị kẹp hoặc thay bằng mặc định');
  check(clean.textColor === DEFAULT_SUBTITLE_STYLE.textColor && clean.position === 'bottom' && clean.fadeMs === 0, 'Màu sai, vị trí sai, độ mờ âm đều được sửa');
  check(sanitizeSubtitleStyle(null).mode === DEFAULT_SUBTITLE_STYLE.mode, 'Đầu vào rỗng trả về mặc định');

  console.log('✓ Phụ đề: chế độ, co chữ, kéo dài thời gian, file ASS và cài đặt đều đúng');
}
