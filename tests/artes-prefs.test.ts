import { check } from './assert.ts';
import { parseArtesPref, serializeArtesPref, ARTES_DEFAULT_ENABLED } from '../lib/artes/prefs.ts';

export async function runArtesPrefsTests() {
  console.log('  • artes prefs: mặc định tắt, lưu và đọc đúng');
  check(ARTES_DEFAULT_ENABLED === false, 'mặc định là tắt');
  check(parseArtesPref(null) === false, 'chưa lưu gì thì tắt');
  check(parseArtesPref(undefined) === false, 'undefined thì tắt');
  check(parseArtesPref('') === false, 'chuỗi rỗng thì tắt');
  check(parseArtesPref('0') === false, '"0" là tắt');
  check(parseArtesPref('true') === false, 'giá trị lạ không được bật');
  check(parseArtesPref('1') === true, '"1" là bật');
  check(serializeArtesPref(true) === '1' && serializeArtesPref(false) === '0', 'ghi đúng 1/0');
  check(parseArtesPref(serializeArtesPref(true)) === true, 'vòng lưu-đọc giữ nguyên trạng thái bật');
}
