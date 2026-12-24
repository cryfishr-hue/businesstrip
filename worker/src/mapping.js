// 表單 collect() → Ragic 欄位。欄位編號以 kumimi「作業用｜出差旅費報告」實際資料核對。
export const RAGIC_SHEET_URL = 'https://ap12.ragic.com/kumimi/travel-expense-system2/2';

export const F = {
  reportNo: 1006046,
  type: 1006047,
  company: 1006048,
  taxId: 1006049,
  stampTraveler: 1006050,
  dateStart: 1006052,
  dateEnd: 1006053,
  days: 1006054,
  title: 1006055,
  visitTarget: 1006056,
  status: 1006057,
  planItem: 1006058,
  exRate: 1006059,
  exCur: 1006060,
  stampManager: 1006061,
  fxTotal: 1006062,
  ntdTotal: 1006063,
  traveler: 1006064,
};

export const D = {
  summary: 1006066,
  date: 1006067,
  city: 1006068,
  transport: 1006069,
  lodging: 1006070,
  meals: 1006071,
  parking: 1006072,
  other: 1006073,
  subtotal: 1006074,
};

export const S = {
  mode: 1006077,
  date: 1006078,
  from: 1006079,
  to: 1006080,
  method: 1006081,
  km: 1006082,
  fuel: 1006083,
  etc: 1006084,
  fare: 1006085,
  amount: 1006086,
};

// 國外明細四組幣別／金額：以既有列的第 1～4 組金額對上表單由左至右的交通、住宿、膳什、辦公。
export const I = {
  from: 1006088,
  date: 1006089,
  dest: 1006090,
  transportCur: 1006091,
  transportAmt: 1006092,
  lodgingCur: 1006093,
  lodgingAmt: 1006094,
  mealsCur: 1006095,
  mealsAmt: 1006096,
  officeCur: 1006097,
  officeAmt: 1006098,
};

export const V = {
  serial: 1006101,
  kind: 1006102,
  count: 1006103,
  ticketCur: 1006104,
  ticketAmt: 1006105,
  advanceCur: 1006106,
  advanceAmt: 1006107,
  cardCur: 1006108,
  cardAmt: 1006109,
  note: 1006111,
};

export const TYPE_NAME = { domestic: '國內出差', intl: '國外出差' };
const STAMP_FIELD = {
  manager: F.stampManager,
  applicant: F.stampTraveler,
  traveler: F.stampTraveler,
};

const ymd = (s) => (s ? String(s).replace(/-/g, '/') : '');

function decodeBase64(b64) {
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i += 1) bytes[i] = bin.charCodeAt(i);
  return bytes;
}

export function validatePayload(p) {
  if (!p || !TYPE_NAME[p.type] || !p.common) return '資料不完整';
  const c = p.common;
  if (!String(c.companyName || '').trim()) return '請填寫公司名稱';
  if (!/^\d{8}$/.test(String(c.taxId || '').trim())) return '統一編號須為8碼數字';
  if (!String(c.filler || '').trim()) return '請填寫出差人';
  if (!Array.isArray(p.rows) || p.rows.length === 0) return '請至少新增一筆明細';
  return '';
}

export function buildForm(p) {
  const fd = new FormData();
  const put = (id, val) => {
    if (id == null || val === '' || val == null) return;
    fd.append(String(id), String(val));
  };
  let rowId = 0;
  const row = (map, obj) => {
    rowId -= 1;
    for (const [k, id] of Object.entries(map)) {
      if (id == null || obj[k] === '' || obj[k] == null) continue;
      fd.append(`${id}_${rowId}`, String(k === 'date' ? ymd(obj[k]) : obj[k]));
    }
  };

  const c = p.common || {};
  put(F.type, TYPE_NAME[p.type]);
  put(F.company, c.companyName);
  put(F.taxId, c.taxId);
  put(F.traveler, c.filler);
  put(F.title, c.title);
  put(F.dateStart, ymd(c.dateStart));
  put(F.dateEnd, ymd(c.dateEnd));
  put(F.days, c.days);
  put(F.status, '待處理');

  if (p.type === 'domestic') {
    put(F.visitTarget, c.visitTarget);
    put(F.ntdTotal, c.total);
    for (const r of p.rows || []) {
      row(D, r);
      for (const s of r.segments || []) row(S, { ...s, date: r.date });
    }
  } else {
    const x = p.extra || {};
    put(F.exRate, c.exRate);
    put(F.exCur, c.exCur);
    put(F.planItem, c.planItem);
    put(F.ntdTotal, x.ntdTotal);
    put(F.fxTotal, x.fxTotal);
    for (const r of p.rows || []) row(I, r);
    for (const v of x.vouchers || []) {
      if (!(v.kind || v.count || v.note || v.ticketAmt || v.advanceAmt || v.cardAmt)) continue;
      // 報帳憑證序號由 Ragic 自動編號（既有資料為 DEX-00001 起的全域流水），不送表單上的暫編。
      row(V, { ...v, serial: '' });
    }
  }

  for (const [key, st] of Object.entries(p.stamps || {})) {
    const id = STAMP_FIELD[key];
    if (!id || !st || !st.base64) continue;
    const mime = st.mimeType === 'image/png' ? 'image/png' : 'image/jpeg';
    const ext = mime === 'image/png' ? 'png' : 'jpg';
    fd.append(String(id), new Blob([decodeBase64(st.base64)], { type: mime }), `stamp_${key}.${ext}`);
  }
  return fd;
}

export function ragicCreateUrl() {
  return `${RAGIC_SHEET_URL}?api&v=3&doFormula=true&doDefaultValue=true`;
}
