import { NextRequest, NextResponse } from 'next/server';
import { requireServerUser, getSupabaseAdmin } from '@/lib/supabase/server';

const KEY = 'lookbook-canvas';
const MAX_NODES = 200;
const MAX_BYTES = 256 * 1024;
const KINDS = new Set(['generator', 'faces', 'char', 'face', 'outfit', 'settings', 'scene', 'video', 'sheet', 'frame', 'voice', 'prompt']);
const ALLOWED = ['id', 'kind', 'x', 'y', 'outfit', 'scene', 'aspect', 'views', 'grid', 'duration', 'resolution', 'motion', 'cols', 'width', 'labels', 'title', 'tint', 'w', 'h', 'text', 'voiceId', 'promptText', 'promptMode', 'jobId'] as const;

/** Chỉ giữ các trường hợp lệ của bố cục; bỏ mọi thứ khác (kể cả dữ liệu ảnh). */
function sanitize(raw: unknown) {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  const nodes = (Array.isArray(r.nodes) ? r.nodes : [])
    .filter((n): n is Record<string, unknown> => !!n && typeof n === 'object')
    .filter((n) => typeof n.id === 'string' && n.id.length <= 64 && typeof n.kind === 'string' && KINDS.has(n.kind))
    .slice(0, MAX_NODES)
    .map((n) => {
      const o: Record<string, unknown> = {};
      for (const k of ALLOWED) if (n[k] !== undefined) o[k] = n[k];
      if (typeof o.text === 'string') o.text = o.text.slice(0, 300);
      if (typeof o.voiceId === 'string') o.voiceId = o.voiceId.slice(0, 60);
      if (typeof o.promptText === 'string') o.promptText = o.promptText.slice(0, 1000);
      if (typeof o.jobId !== 'string' || o.jobId.length > 80) o.jobId = null;
      if (o.promptMode !== 'image' && o.promptMode !== 'video') delete o.promptMode;
      o.x = Number(n.x) || 0;
      o.y = Number(n.y) || 0;
      return o;
    });
  const links = (Array.isArray(r.links) ? r.links : []).filter((l): l is string => typeof l === 'string').slice(0, MAX_NODES);
  const v = r.view as { x?: number; y?: number; z?: number } | undefined;
  const view = v && typeof v.x === 'number' && typeof v.y === 'number' && typeof v.z === 'number' ? { x: v.x, y: v.y, z: v.z } : undefined;
  const jobId = typeof r.jobId === 'string' && r.jobId.length <= 80 ? r.jobId : null;
  const multiAngle = r.multiAngle === true;
  return { nodes, links, view, jobId, multiAngle };
}

export async function GET(req: NextRequest) {
  const auth = await requireServerUser(req);
  if ('response' in auth) return auth.response;
  const { data, error } = await getSupabaseAdmin()
    .from('user_layouts')
    .select('layout')
    .eq('user_id', auth.user.id)
    .eq('layout_key', KEY)
    .maybeSingle();
  if (error) return NextResponse.json({ error: { code: 'DB', message: 'Không tải được bố cục' } }, { status: 500 });
  return NextResponse.json({ layout: data?.layout ?? null });
}

export async function PUT(req: NextRequest) {
  const auth = await requireServerUser(req);
  if ('response' in auth) return auth.response;
  const text = await req.text();
  if (text.length > MAX_BYTES) return NextResponse.json({ error: { code: 'TOO_LARGE', message: 'Bố cục quá lớn' } }, { status: 413 });
  let body: { layout?: unknown };
  try { body = JSON.parse(text); } catch { return NextResponse.json({ error: { code: 'BAD_JSON', message: 'Dữ liệu không hợp lệ' } }, { status: 400 }); }
  const layout = sanitize(body.layout);
  if (!layout) return NextResponse.json({ error: { code: 'BAD_LAYOUT', message: 'Bố cục không hợp lệ' } }, { status: 400 });
  const { error } = await getSupabaseAdmin()
    .from('user_layouts')
    .upsert({ user_id: auth.user.id, layout_key: KEY, layout, updated_at: new Date().toISOString() }, { onConflict: 'user_id,layout_key' });
  if (error) return NextResponse.json({ error: { code: 'DB', message: 'Không lưu được bố cục' } }, { status: 500 });
  return NextResponse.json({ ok: true });
}
