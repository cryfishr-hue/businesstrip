import { buildForm, ragicCreateUrl, validatePayload } from './mapping.js';

const DEFAULT_ORIGINS = [
  'https://businesstrip.vercel.app',
  'http://localhost:3000',
  'http://127.0.0.1:3000',
];

function allowedOrigins(env) {
  const extra = String(env.ALLOWED_ORIGINS || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  return new Set([...DEFAULT_ORIGINS, ...extra]);
}

function corsHeaders(request, env) {
  const origin = request.headers.get('Origin') || '';
  const headers = {
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Max-Age': '86400',
    Vary: 'Origin',
  };
  if (allowedOrigins(env).has(origin)) headers['Access-Control-Allow-Origin'] = origin;
  return headers;
}

function json(request, env, status, body) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', ...corsHeaders(request, env) },
  });
}

export default {
  async fetch(request, env) {
    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: corsHeaders(request, env) });
    }
    if (request.method === 'GET') {
      return json(request, env, 200, { ok: true, service: 'businesstrip-submit' });
    }
    if (request.method !== 'POST') {
      return json(request, env, 405, { ok: false, error: '只接受 POST' });
    }

    const origin = request.headers.get('Origin') || '';
    if (origin && !allowedOrigins(env).has(origin)) {
      return json(request, env, 403, { ok: false, error: '來源不被允許' });
    }

    if (!env.RAGIC_API_KEY) {
      return json(request, env, 500, { ok: false, error: '伺服器尚未設定 Ragic 金鑰' });
    }

    let payload;
    try {
      payload = await request.json();
    } catch {
      return json(request, env, 400, { ok: false, error: '資料格式錯誤' });
    }

    const invalid = validatePayload(payload);
    if (invalid) return json(request, env, 400, { ok: false, error: invalid });

    try {
      const ragicRes = await fetch(ragicCreateUrl(), {
        method: 'POST',
        headers: { Authorization: `Basic ${env.RAGIC_API_KEY}` },
        body: buildForm(payload),
      });
      const data = await ragicRes.json().catch(() => ({}));
      if (!ragicRes.ok || data.status !== 'SUCCESS') {
        console.error(JSON.stringify({
          message: 'ragic write failed',
          status: data.status || ragicRes.status,
          detail: data.msg || '',
        }));
        return json(request, env, 502, {
          ok: false,
          error: 'Ragic 沒有收下資料',
          detail: data.msg || data.status || ragicRes.status,
        });
      }
      const id = data.ragicId || data.rv;
      console.log(JSON.stringify({ message: 'ragic write ok', id }));
      return json(request, env, 200, {
        ok: true,
        id,
        url: id != null ? `https://ap12.ragic.com/kumimi/travel-expense-system2/2/${id}` : '',
      });
    } catch (err) {
      console.error(JSON.stringify({
        message: 'ragic unreachable',
        error: err instanceof Error ? err.message : String(err),
      }));
      return json(request, env, 502, { ok: false, error: '連不上 Ragic' });
    }
  },
};
