// 국제결제은행(BIS) 환율: 유럽중앙은행이 고시하지 않는 통화를 채웁니다. 공식 일괄 배포 파일을 일주일에 한 번만 받습니다.
import { inflateRawSync } from 'node:zlib';
export const BIS_URL = 'https://data.bis.org/static/bulk/WS_XRU_csv_col.zip';

/** 파일 하나짜리 ZIP에서 내용을 꺼냅니다. */
export function unzipFirst(buf) {
  let e = buf.length - 22;
  while (e >= 0 && buf.readUInt32LE(e) !== 0x06054b50) e--;
  if (e < 0) throw new Error('ZIP 파일이 아닙니다');
  const c = buf.readUInt32LE(e + 16);
  const method = buf.readUInt16LE(c + 10),
    size = buf.readUInt32LE(c + 20),
    at = buf.readUInt32LE(c + 42);
  const start = at + 30 + buf.readUInt16LE(at + 26) + buf.readUInt16LE(at + 28);
  const raw = buf.subarray(start, start + size);
  return (method === 8 ? inflateRawSync(raw) : raw).toString('utf8').replace(/^\ufeff/, '');
}
const cells = (line) => {
  const out = [];
  for (const m of line.matchAll(/(?:^|,)(?:"((?:[^"]|"")*)"|([^,]*))/g))
    out.push(m[1] !== undefined ? m[1].replace(/""/g, '"') : m[2]);
  return out;
};

/** 필요한 통화의 "1달러에 외화" 일별·월별 값만 골라냅니다. */
export function parseBis(csv, currencies, since = '2016-01-01') {
  const want = new Set(currencies);
  let from = 0,
    head = null,
    col = {};
  const daily = {},
    monthly = {};
  while (from < csv.length) {
    let to = csv.indexOf('\n', from);
    if (to < 0) to = csv.length;
    const start = csv.slice(from, Math.min(to, from + 400)),
      line = () => cells(csv.slice(from, to).replace(/\r$/, ''));
    if (!head) {
      head = line();
      col = Object.fromEntries(['FREQ', 'CURRENCY', 'COLLECTION'].map((k) => [k, head.indexOf(k)]));
      if (Object.values(col).includes(-1)) throw new Error('BIS 파일의 열 이름이 바뀌었습니다');
    } else if (/^"?[DM]"?,/.test(start)) {
      const s = cells(start),
        cur = s[col.CURRENCY];
      if (want.has(cur) && s[col.COLLECTION] === 'A') {
        const f = s[col.FREQ],
          pat = f === 'D' ? /^\d{4}-\d\d-\d\d$/ : /^\d{4}-\d\d$/;
        const v = line()
          .map((x, i) => [head[i], Number(x), x])
          .filter(
            ([k, n, x]) => pat.test(k) && k >= since.slice(0, k.length) && x !== '' && Number.isFinite(n) && n > 0,
          )
          .map(([k, n]) => [k, n]);
        const into = f === 'D' ? daily : monthly;
        if (v.length > (into[cur]?.length || 0)) into[cur] = v;
      }
    }
    from = to + 1;
  }
  return { daily, monthly };
}

/** 일별 값이 있는 통화: 같은 날의 원화 값과 짝지어 "외화 1단위에 원"으로 */
export function bisDailySeries(bis, currency) {
  const krw = new Map(bis.daily.KRW || []);
  return (bis.daily[currency] || []).filter(([d]) => krw.has(d)).map(([d, v]) => [d, krw.get(d) / v]);
}

const monthIndex = (ym) => Number(ym.slice(0, 4)) * 12 + Number(ym.slice(5, 7));
/**
 * 월별 값만 있는 통화: 오늘의 원/달러 × 마지막으로 공개된 달러 환율로 어림합니다.
 * 지난 10년 동안 같은 길이의 기간에 limit보다 크게 움직인 적이 있으면 어림하지 않습니다.
 */
export function estimateSeries(bis, currency, krwPerUsd, limit = 0.04) {
  const m = bis.monthly[currency];
  if (!m || !krwPerUsd.length) return null;
  const last = m.at(-1),
    lag = monthIndex(krwPerUsd.at(-1)[0]) - monthIndex(last[0]);
  if (lag > 6) return null;
  const at = new Map(m.map(([k, v]) => [monthIndex(k), v]));
  let max = 0;
  for (const [i, v] of at)
    for (let k = 1; k <= Math.max(1, lag); k++) {
      const n = at.get(i + k);
      if (n) max = Math.max(max, Math.abs(n / v - 1));
    }
  if (max > limit) return null;
  let i = 0;
  const out = [];
  for (const [d, k] of krwPerUsd) {
    while (i + 1 < m.length && m[i + 1][0] <= d.slice(0, 7)) i++;
    if (m[i][0] <= d.slice(0, 7)) out.push([d, k / m[i][1]]);
  }
  return { series: out, est: { month: last[0], max: Math.max(0.1, Math.ceil(Number((max * 1000).toFixed(6))) / 10) } };
}
