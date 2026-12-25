// 오늘의 가방 맞히기. AI가 한 답에 나란히 추천한 두 나라 중 내 돈이 더 무거운 쪽을 고르는 문제를 날마다 다섯 개 뽑습니다.
// 날짜와 짝 이름만으로 순서를 정하므로, 서버 없이도 같은 날에는 모두 같은 문제를 받습니다.
import { weigh, gain, priceGap, josa, esc } from './shared.mjs';

export const PER_DAY = 5,
  MIN_GAP = 3; // 100만 원에 3만 원어치가 안 되는 차이는 문제로 내지 않습니다.
export const kst = (ms) => new Date(ms + 9 * 36e5).toISOString().slice(0, 10);
/** 글자를 고르게 흩어진 숫자로 바꿉니다. */
export function mix(s) {
  let h = 2166136261;
  for (const ch of s) h = Math.imul(h ^ ch.codePointAt(0), 16777619);
  h = Math.imul(h ^ (h >>> 15), 2246822507);
  h = Math.imul(h ^ (h >>> 13), 3266489909);
  return (h ^ (h >>> 16)) >>> 0;
}

/** AI 답 하나에 함께 적힌 두 나라를 모두 모읍니다. seen은 그 짝이 나온 [질문 주소, AI 번호]들입니다. */
export function answerPairs(questions, get, distortion) {
  const all = new Map(),
    power = new Map();
  const p = (path) => {
    if (!power.has(path)) {
      const c = get(path),
        r = c && weigh(c, 1, distortion);
      power.set(path, r?.status === 'ok' ? r.power : null);
    }
    return power.get(path);
  };
  for (const q of questions)
    for (let ai = 0; ai < 20; ai++) {
      const cs = Object.keys(q.by)
        .filter((x) => q.by[x].includes(ai) && p(x))
        .sort();
      cs.forEach((a, i) =>
        cs.slice(i + 1).forEach((b) => {
          const k = `${a}|${b}`,
            o = all.get(k) || { k, a, b, gap: Math.abs(p(a) - p(b)) * 100, seen: [] };
          o.seen.push([q.slug, ai]);
          all.set(k, o);
        }),
      );
    }
  return [...all.values()];
}

/** 하루치 문제. 한 통화는 한 번만 나오게 하고, 차이가 큰(쉬운) 짝부터 보여줍니다. */
export function daily(questions, get, distortion, seed, n = PER_DAY) {
  const known = (x) => Math.min(get(x.a).rank, get(x.b).rank) <= 20;
  const pool = answerPairs(questions, get, distortion)
    .filter((x) => x.gap >= MIN_GAP)
    .map((x) => ({ ...x, order: mix(`${seed}/${x.k}`) }))
    .sort((x, y) => known(y) - known(x) || x.order - y.order);
  const out = [],
    used = new Set(),
    cur = (x) => [get(x.a), get(x.b)].map((c) => c.cur || c.currency);
  for (const x of pool) {
    if (out.length === n) break;
    const c = cur(x);
    if (c.some((y) => used.has(y))) continue;
    c.forEach((y) => used.add(y));
    out.push(x);
  }
  for (const x of pool) {
    if (out.length === n) break;
    if (!out.includes(x)) out.push(x);
  } // 나라가 적은 주에는 같은 통화를 다시 씁니다.
  // 하루 문제의 정답이 한쪽에 몰리지 않게, 절반(다섯 개면 둘이나 셋)만 왼쪽에 무거운 가방을 놓습니다.
  const half = Math.floor((out.length + (mix(`${seed}/half`) % 2)) / 2),
    onLeft = new Set([...out].sort((x, y) => mix(`${seed}/side/${x.k}`) - mix(`${seed}/side/${y.k}`)).slice(0, half));
  return out
    .sort((x, y) => y.gap - x.gap)
    .map((x) => {
      const [slug, ai] = x.seen[x.order % x.seen.length],
        heavy = weigh(get(x.a), 1, distortion).power > weigh(get(x.b), 1, distortion).power ? x.a : x.b;
      const light = heavy === x.a ? x.b : x.a,
        [left, right] = onLeft.has(x) ? [heavy, light] : [light, heavy];
      return { key: x.k, left, right, heavy, light, slug, ai };
    });
}

/** 답을 고른 뒤의 설명. 화면에 찍힌 두 숫자를 뺀 값을 쓰고, 물가가 거꾸로면 그것도 알립니다. */
export function answerHtml(t, right, get, distortion) {
  const h = get(t.heavy),
    l = get(t.light),
    far = priceGap(l, h);
  return `<b>${right ? '맞았어요!' : '아쉬워요.'}</b> ${esc(josa(h.name, '이', '가'))} <b class="up">${gain(l, h, 100, distortion)}만 원어치</b> 더 무거워요.${far.long ? ` ${far.long}` : ''}`;
}
/** 어느 AI의 어떤 답에서 나온 짝인지 */
export const askOf = (text, ai) => `“${esc(text)}”<br>${esc(ai)}의 답에 나란히 나왔어요.`;
export const cheer = (score, n) =>
  score === n
    ? '눈저울이 진짜 저울이네요'
    : score >= n - 1
      ? '환전 창구에 앉으셔도 되겠어요'
      : score >= n / 2
        ? '절반 넘게 맞혔어요'
        : '느낌으로 재면 빗나가기 쉬워요';
/** 보내기용 글. 답은 알려주지 않습니다. */
export const shareText = (date, marks) => {
  const [, m, d] = date.split('-').map(Number);
  return `오늘의 가방 맞히기 ${m}월 ${d}일\n${marks.map((x) => (x ? '🧳' : '⬜')).join('')} ${marks.filter(Boolean).length}/${marks.length}`;
};
/** 며칠째 이어서 풀었는지. 어제 끝냈으면 하루를 더하고, 아니면 1부터 다시 셉니다. */
export function streak(last, date) {
  if (last?.d === date) return last.run;
  return last && Date.parse(date) - Date.parse(last.d) === 864e5 ? last.run + 1 : 1;
}
