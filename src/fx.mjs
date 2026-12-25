// 환율: 유럽중앙은행 기준환율(매 영업일). 물가: 세계은행 구매력평가(PPP, 해마다).
export const ECB_URL = 'https://www.ecb.europa.eu/stats/eurofxref/eurofxref-hist.xml';
export const PPP_URL =
  'https://api.worldbank.org/v2/country/all/indicator/PA.NUS.PRVT.PP?format=json&per_page=4000&date=2014:2035';

/** ECB XML → Map(날짜 → { 통화: 1유로당 값 }) */
export function parseEcb(xml) {
  const days = new Map();
  let day = null;
  for (const m of xml.matchAll(/<Cube (?:time=["']([\d-]+)["']|currency=["']([A-Z]{3})["'] rate=["']([\d.]+)["'])/g)) {
    if (m[1]) days.set(m[1], (day = {}));
    else if (day) day[m[2]] = Number(m[3]);
  }
  return days;
}

/** 통화별 "외화 1단위에 원" 시계열 */
export function ecbSeries(days, currency) {
  const out = [];
  for (const [date, r] of days) {
    if (!r.KRW || (currency !== 'EUR' && !r[currency])) continue;
    out.push([date, r.KRW / (currency === 'EUR' ? 1 : r[currency])]);
  }
  return out.sort((a, b) => (a[0] < b[0] ? -1 : 1));
}

const yearsBefore = (iso, y) => `${Number(iso.slice(0, 4)) - y}${iso.slice(4)}`;
const sig = (n) => Number(n.toPrecision(7));

/** 최근 N년 평균, 오늘보다 유리했던 날 수, 1년 전 값, 주간 표본(차트), 달별 평균과 고시일 수(되감기, 연도별 표)를 만듭니다. */
export function summarize(series, years = 10) {
  if (series.length < 2) return null;
  const [asOf, now] = series.at(-1);
  const from = yearsBefore(asOf, years);
  const win = series.filter(([d]) => d > from);
  // 10년을 채우지 못한 통화는 '10년 평균'이라 부를 수 없으므로 쓰지 않습니다.
  if ((Date.parse(win[0][0]) - Date.parse(from)) / 864e5 > 45) return null;
  const avg = win.reduce((s, [, v]) => s + v, 0) / win.length;
  const better = win.filter(([, v]) => v < now).length;
  const past = series.filter(([d]) => d <= yearsBefore(asOf, 1)).at(-1);
  const weekly = [],
    byMonth = new Map();
  let last = null;
  for (const [d, v] of win) {
    const [sum, n] = byMonth.get(d.slice(0, 7)) || [0, 0];
    byMonth.set(d.slice(0, 7), [sum + v, n + 1]);
    const wk = Math.floor((Date.parse(d) / 864e5 + 3) / 7);
    if (wk === last) weekly[weekly.length - 1] = [d, sig(v)];
    else weekly.push([d, sig(v)]);
    last = wk;
  }
  return {
    asOf,
    from: win[0][0],
    now: sig(now),
    avg: sig(avg),
    better,
    days: win.length,
    yearAgo: past ? sig(past[1]) : null,
    weekly,
    months: [...byMonth].map(([m, [sum, n]]) => [m, sig(sum / n), n]),
  };
}

/** 잘못된 원본(시험용 값, 멈춘 파일)을 걸러냅니다. 실제로 ECB의 CSV판에서 이런 값을 봤습니다. */
export function checkEcb(days, today = new Date()) {
  const dates = [...days.keys()].sort();
  const problems = [];
  if (dates.length < 6000) problems.push(`날짜가 ${dates.length}개뿐입니다`);
  const age = (today - Date.parse(dates.at(-1))) / 864e5;
  if (!(age < 8)) problems.push(`마지막 날짜가 ${dates.at(-1)}입니다`);
  const krw = ecbSeries(days, 'EUR')
    .slice(-2600)
    .map(([, v]) => v);
  if (krw.some((v) => v < 900 || v > 2800)) problems.push('원화 값이 범위를 벗어났습니다');
  if (krw.some((v, i) => i && Math.abs(v / krw[i - 1] - 1) > 0.15))
    problems.push('하루 만에 15% 넘게 뛴 값이 있습니다');
  if (problems.length) throw new Error('ECB 자료 이상: ' + problems.join(', '));
}

/** 나라별 연도별 구매력평가. only에 있는 나라만 남깁니다. */
export function parsePpp(json, only) {
  const out = {};
  for (const r of json[1] || [])
    if (r.value && r.countryiso3code && (!only || only.has(r.countryiso3code)))
      (out[r.countryiso3code] ??= {})[r.date] = sig(r.value);
  return out;
}
/** 두 나라 모두 값이 있는 가장 최근 해 */
const lastYear = (a, b) =>
  Math.max(
    ...Object.keys(a || {})
      .filter((y) => b?.[y])
      .map(Number),
    0,
  );

/** 현지에서 쓰는 1원이 한국에서 쓰는 몇 원과 비슷한지. 1보다 크면 현지가 싼 편입니다. */
export function priceRatio(ppp, iso3, krwPerUnit, today = new Date()) {
  const year = lastYear(ppp[iso3], ppp.KOR);
  if (!year || today.getUTCFullYear() - year > 3) return null;
  return { ratio: sig(ppp.KOR[year] / (ppp[iso3][year] * krwPerUnit)), year };
}

/**
 * 물가 차이를 뺀 무게. 환율만 보면 물가가 폭등한 나라의 돈이 '싸졌다'고 나오므로,
 * 해마다 두 나라의 구매력평가로 환율을 고친 뒤 10년 평균과 지금을 견줍니다.
 */
export function realPower(ppp, iso3, f) {
  const p = ppp[iso3],
    k = ppp.KOR,
    last = lastYear(p, k);
  if (!last) return null;
  let sum = 0,
    days = 0;
  for (const [m, x, n] of f.months) {
    const y = Math.min(Number(m.slice(0, 4)), last);
    if (p[y] && k[y]) {
      sum += (n * x * p[y]) / k[y];
      days += n;
    }
  }
  const all = f.months.reduce((s, [, , n]) => s + n, 0);
  return days < all * 0.9 ? null : sig(sum / days / ((f.now * p[last]) / k[last]));
}
