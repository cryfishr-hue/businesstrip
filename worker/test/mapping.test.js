import { test } from 'node:test';
import assert from 'node:assert/strict';
import { F, I, V, buildForm, validatePayload } from '../src/mapping.js';

function formEntries(fd) {
  return [...fd.entries()].map(([k, v]) => [k, typeof v === 'string' ? v : v.name]);
}

test('rejects incomplete payload', () => {
  assert.equal(validatePayload({}), '資料不完整');
  assert.equal(validatePayload({
    type: 'domestic',
    common: { companyName: '測試', taxId: '123', filler: '王' },
    rows: [{}],
  }), '統一編號須為8碼數字');
});

test('maps domestic rows, segments, and pending status', () => {
  const fd = buildForm({
    type: 'domestic',
    common: {
      companyName: '【測試】Cloud Agent',
      taxId: '00000000',
      filler: '測試人員',
      title: '普通職員',
      visitTarget: '測試拜訪',
      dateStart: '2026-12-24',
      dateEnd: '2026-12-24',
      days: 1,
      total: 630,
    },
    rows: [{
      date: '2026-12-24',
      city: '台北',
      summary: '測試',
      transport: 30,
      lodging: 0,
      meals: 600,
      parking: 0,
      other: 0,
      subtotal: 630,
      segments: [{
        mode: '自己開車',
        from: 'A',
        to: 'B',
        method: '里程計算',
        km: 3.7,
        fuel: 0,
        etc: 0,
        fare: 0,
        amount: 29.6,
      }],
    }],
    stamps: {},
  });
  const entries = Object.fromEntries(formEntries(fd));
  assert.equal(entries[String(F.type)], '國內出差');
  assert.equal(entries[String(F.status)], '待處理');
  assert.equal(entries[String(F.taxId)], '00000000');
  assert.equal(entries['1006067_-1'], '2026/12/24');
  assert.equal(entries['1006078_-2'], '2026/12/24');
  assert.equal(entries['1006082_-2'], '3.7');
  assert.equal(entries[String(F.reportNo)], undefined);
});

test('maps international four currency pairs in form order', () => {
  const fd = buildForm({
    type: 'intl',
    common: {
      companyName: '【測試】Cloud Agent',
      taxId: '00000000',
      filler: '測試人員',
      title: '高級職員',
      dateStart: '2026-12-24',
      dateEnd: '2026-12-25',
      days: 2,
      exRate: '32.5',
      exCur: 'USD',
      planItem: '測試送出',
    },
    rows: [{
      date: '2026-12-24',
      from: '台灣',
      dest: '東京',
      transportCur: 'JPY',
      transportAmt: 3000,
      lodgingCur: 'JPY',
      lodgingAmt: 8000,
      mealsCur: 'JPY',
      mealsAmt: 2000,
      officeCur: 'TWD',
      officeAmt: 100,
    }],
    extra: {
      ntdTotal: 100,
      fxTotal: 13000,
      vouchers: [{
        serial: 'DEX-00001',
        kind: '機票',
        count: 1,
        note: '測試備註',
        ticketCur: 'TWD',
        ticketAmt: 29000,
        advanceCur: '',
        advanceAmt: 0,
        cardCur: '',
        cardAmt: 0,
      }],
    },
    stamps: {},
  });
  const entries = Object.fromEntries(formEntries(fd));
  assert.equal(entries[String(F.type)], '國外出差');
  assert.equal(entries[String(F.ntdTotal)], '100');
  assert.equal(entries[String(F.fxTotal)], '13000');
  assert.equal(entries[`${I.transportCur}_-1`], 'JPY');
  assert.equal(entries[`${I.transportAmt}_-1`], '3000');
  assert.equal(entries[`${I.lodgingCur}_-1`], 'JPY');
  assert.equal(entries[`${I.lodgingAmt}_-1`], '8000');
  assert.equal(entries[`${I.mealsCur}_-1`], 'JPY');
  assert.equal(entries[`${I.mealsAmt}_-1`], '2000');
  assert.equal(entries[`${I.officeCur}_-1`], 'TWD');
  assert.equal(entries[`${I.officeAmt}_-1`], '100');
  assert.equal(entries[`${V.note}_-2`], '測試備註');
  assert.equal(entries[`${V.serial}_-2`], undefined);
});
