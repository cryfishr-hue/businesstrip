import { test } from 'node:test';
import assert from 'node:assert/strict';
import worker from '../src/index.js';

const env = { RAGIC_API_KEY: '', ALLOWED_ORIGINS: 'https://businesstrip.vercel.app' };

test('health check does not need the Ragic key', async () => {
  const res = await worker.fetch(new Request('https://example.workers.dev/'), env);
  assert.equal(res.status, 200);
  const body = await res.json();
  assert.equal(body.ok, true);
});

test('rejects browser posts from unknown origins', async () => {
  const res = await worker.fetch(new Request('https://example.workers.dev/', {
    method: 'POST',
    headers: { Origin: 'https://evil.example', 'Content-Type': 'application/json' },
    body: JSON.stringify({ type: 'domestic' }),
  }), env);
  assert.equal(res.status, 403);
});

test('does not write when the Ragic key is missing', async () => {
  const res = await worker.fetch(new Request('https://example.workers.dev/', {
    method: 'POST',
    headers: { Origin: 'https://businesstrip.vercel.app', 'Content-Type': 'application/json' },
    body: JSON.stringify({
      type: 'domestic',
      common: { companyName: '【測試】', taxId: '00000000', filler: '測試' },
      rows: [{ date: '2026-12-24' }],
    }),
  }), env);
  assert.equal(res.status, 500);
  const body = await res.json();
  assert.equal(body.error, '伺服器尚未設定 Ragic 金鑰');
});
