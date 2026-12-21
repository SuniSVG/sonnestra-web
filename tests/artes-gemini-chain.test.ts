import { check } from './assert.ts';
import {
  askGeminiChain, buildContents, DEFAULT_GEMINI_CHAT_CHAIN, geminiKeysFromEnv, isGemma, parseChain, type GeminiKey,
} from '../lib/artes-chat/gemini-chat.ts';

type Reply = { status: number; body?: unknown };
type Call = { model: string; key: string; body: any };

function fakeGemini(rule: (model: string, key: string) => Reply) {
  const calls: Call[] = [];
  const impl = (async (url: string, init: RequestInit) => {
    const model = decodeURIComponent(String(url).split('/models/')[1].split(':')[0]);
    const key = String((init.headers as Record<string, string>)['x-goog-api-key']);
    calls.push({ model, key, body: JSON.parse(String(init.body)) });
    const r = rule(model, key);
    const ok = r.status === 200;
    const payload = r.body ?? (ok
      ? { candidates: [{ content: { parts: [{ text: `trả lời từ ${model}` }] } }], modelVersion: model }
      : { error: { message: 'lỗi thử nghiệm' } });
    return new Response(JSON.stringify(payload), { status: r.status, headers: { 'content-type': 'application/json' } });
  }) as unknown as typeof fetch;
  return { impl, calls };
}

const KEYS: GeminiKey[] = [
  { label: 'k-A', apiKey: 'AIzaKEY_A_0000000000000000000000' },
  { label: 'k-B', apiKey: 'AIzaKEY_B_0000000000000000000000' },
];
function pool(keys: GeminiKey[] = KEYS) {
  const authed: string[] = [];
  return { authed, impl: { keys: async () => keys, authFailed: async (l: string) => { authed.push(l); } } };
}
const input = { message: 'xin chào', history: [{ user: 'hi', assistant: 'chào bạn' }], system: 'Bạn là Artes.' };
const base = { chain: ['m1', 'm2', 'm3'], timeoutMs: 10_000, retryDelaysMs: [0, 0] };

async function rejects(p: Promise<unknown>, code: string): Promise<boolean> {
  try { await p; return false; } catch (e: any) { return e?.code === code; }
}

export async function runArtesGeminiChainTests() {
  console.log('  • chuỗi model Gemini cho Artes');

  check(DEFAULT_GEMINI_CHAT_CHAIN[0] === 'gemini-4-heli' && DEFAULT_GEMINI_CHAT_CHAIN.at(-1) === 'gemma-3-27b-it', 'mặc định đúng thứ tự, Gemma ở cuối');
  check(parseChain('').length === DEFAULT_GEMINI_CHAT_CHAIN.length, 'chuỗi rỗng dùng mặc định');
  check(parseChain('a, b  a\nc').join('|') === 'a|b|c', 'tách, bỏ trùng');
  check(parseChain('ok-model, ../evil?x=1').join('|') === 'ok-model', 'loại ký tự nguy hiểm khỏi đường dẫn');

  {
    const g = fakeGemini(() => ({ status: 200 }));
    const out = await askGeminiChain(input, { ...base, pool: pool().impl, fetchImpl: g.impl });
    check(out.model === 'm1' && g.calls.length === 1, 'model đầu chạy được thì không gọi model sau');
  }
  {
    const g = fakeGemini((m) => (m === 'm1' ? { status: 404 } : { status: 200 }));
    const out = await askGeminiChain(input, { ...base, pool: pool().impl, fetchImpl: g.impl });
    check(out.model === 'm2', '404 thì chuyển sang model kế tiếp');
  }
  {
    const g = fakeGemini((_m, key) => (key.includes('KEY_A') ? { status: 429 } : { status: 200 }));
    const out = await askGeminiChain(input, { ...base, pool: pool().impl, fetchImpl: g.impl });
    check(out.model === 'm1' && out.keyLabel === 'k-B', '429 trên khóa A thì đổi khóa, giữ nguyên model');
  }
  {
    const g = fakeGemini((m) => (m === 'm1' ? { status: 429 } : { status: 200 }));
    const out = await askGeminiChain(input, { ...base, pool: pool().impl, fetchImpl: g.impl });
    check(out.model === 'm2', 'hết quota trên mọi khóa của model thì chuyển model');
  }
  {
    const g = fakeGemini((_m, key) => (key.includes('KEY_A') ? { status: 401 } : { status: 200 }));
    const p = pool();
    await askGeminiChain(input, { ...base, pool: p.impl, fetchImpl: g.impl });
    check(p.authed.join() === 'k-A' && g.calls.filter((c) => c.key.includes('KEY_A')).length === 1, 'khóa 401 được ghi nhận một lần và không dùng lại');
  }
  {
    const g = fakeGemini((m) => (m === 'm1' ? { status: 404 } : { status: 200 }));
    await askGeminiChain(input, { ...base, chain: ['m1', 'gemma-3-27b-it'], pool: pool().impl, fetchImpl: g.impl });
    const gemma = g.calls.find((c) => c.model === 'gemma-3-27b-it')!;
    check(gemma.body.systemInstruction === undefined && String(gemma.body.contents[0].parts[0].text).startsWith('Bạn là Artes.'), 'Gemma: system ghép vào tin nhắn đầu');
  }
  check(isGemma('gemma-3-27b-it') && !isGemma('gemini-3.5-flash-lite'), 'nhận diện Gemma');
  {
    const c = buildContents({ message: ' hỏi ', history: [{ user: 'a', assistant: 'b' }, { user: '', assistant: 'x' }] }, false);
    check(c.map((t) => t.role).join() === 'user,model,user' && c[2].parts[0].text === 'hỏi', 'bỏ cặp rỗng, đúng vai trò');
  }
  {
    const g = fakeGemini(() => ({ status: 503 }));
    check(await rejects(askGeminiChain(input, { ...base, pool: pool().impl, fetchImpl: g.impl }), 'upstream_unavailable'), 'mọi model lỗi thì upstream_unavailable');
    const g2 = fakeGemini(() => ({ status: 503 }));
    try { await askGeminiChain(input, { ...base, pool: pool().impl, fetchImpl: g2.impl }); } catch (e: any) {
      check(!String(e.message).includes('AIzaKEY'), 'thông báo lỗi không chứa khóa');
    }
  }
  {
    const g = fakeGemini(() => ({ status: 200 }));
    check(await rejects(askGeminiChain(input, { ...base, pool: pool([]).impl, fetchImpl: g.impl }), 'not_configured') && g.calls.length === 0, 'không có khóa thì not_configured, không gọi mạng');
  }
  {
    const keys = geminiKeysFromEnv('AIzaX1, AIzaX2\nAIzaX1\n\n');
    check(keys.map((k) => k.apiKey).join() === 'AIzaX1,AIzaX2' && keys[1].label === 'env-2', 'đọc khóa từ env, bỏ trùng');
  }
}
