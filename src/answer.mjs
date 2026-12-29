// 붙여넣은 여행 답에서 나라를 찾고, 맨 먼저 말한 나라와 가장 무거운 나라를 견줍니다. 화면과 빌드가 함께 씁니다.
import { countries, names } from './countries.mjs';
import { places, english } from './places.mjs';
import { smallBag, pairBag } from './draw.mjs';
import { weigh, gain, priceGap, display, bagScale, esc, josa, one, whole } from './shared.mjs';

const HANGUL = /[가-힣]/;
/** 이름 바로 뒤에 붙어도 되는 말. '대만족', '인도양', '중국어', '발리볼'처럼 다른 낱말이 되면 세지 않습니다. */
const AFTER =
  /^(?:은|는|이|가|을|를|의|에|로|으로|와|과|도|만|나|랑|하고|보다|까지|부터|처럼|및|등|라|여행|행|섬|쪽|편|인데|이나|이랑|이라|입니다|이에요|예요|이고|이며|자유|신혼|시내|근교|공항|현지|직항|항공|특가|패키지|호텔|리조트|휴양|온천|맛집|음식|문화|물가|환율|도시|소도시|남부|북부|중부|동부|서부|본토|전역|한|두|중|죠|지요|네요|엔|든|뿐|밖|정도|쯤|역시|야)/;
/** 붙은 말만으로는 가릴 수 없는 이름. '세부 일정', '사파리', '프리미어 리가' */
const NOT = {
  세부: /^\s*(?:적|일정|사항|내용|정보|계획|항목|조건)/,
  로마: /^\s*(?:자|숫자|가톨릭|유적|제국|시대)/,
  스페인: /^\s*(?:식민|제국)/,
  그리스: /^(?:도교|도인|도의|정교)|^[·∙\s]*로마\s*(?:도시\s*)?유적/, // '그리스도 좋아요'는 나라입니다
  파리: /^\s*바게[트뜨]/,
  아일랜드: /^\s*(?:호핑|리조트|풀|뷰|키친)/, // 섬(island)을 소리대로 적은 말
};
const LEAD = { 소피아: /(?:성|아야|하기아)\s*$/, 리가: /리그\s*$/, 아일랜드: /(?:빅|롱|프라이빗|코랄)\s*$/ };
const words = new Map(
  [
    ...[...places, ...english].map(([n, p]) => [n, { p, city: true }]),
    ...names.map(([n, c]) => [n, { p: c.path }]),
    ...countries.map((c) => [c.path.replaceAll('-', ' '), { p: c.path }]),
    ['usa', { p: 'united-states' }],
    ['uk', { p: 'united-kingdom' }],
    ['turkey', { p: 'turkiye' }],
    ['türkiye', { p: 'turkiye' }],
    ['czech republic', { p: 'czechia' }],
    ['united arab emirates', { p: 'uae' }],
    ['체스키 크룸로프', { p: 'czechia', city: true }],
    ['빅 아일랜드', { p: 'united-states', city: true }],
    ['북 아일랜드', { p: 'united-kingdom', city: true }],
  ].map(([n, v]) => [n.toLowerCase(), v]),
);
const ANY = [...words.keys()]
    .sort((a, b) => b.length - a.length)
    .map((n) => n.replace(/[()]/g, '\\$&'))
    .join('|'),
  RE = new RegExp(ANY, 'g'),
  NEXT = new RegExp(`^(?:${ANY})`); // 긴 이름부터: 인도네시아가 인도보다 먼저

/** 링크 주소와 각주 번호를 걷어냅니다. 주소에 든 글자를 나라로 읽지 않게 합니다. */
const clean = (text) =>
  String(text ?? '')
    .normalize('NFC')
    .replace(/\]\([^)\s]*[^)]*\)/g, ']')
    .replace(/(?:https?:\/\/|www\.)\S+|\b[\w-]+(?:\.[\w-]+)*\.(?:com|net|org|kr|travel|io)\b\S*/gi, ' ');
/** 글에 나온 이름을 모두 찾습니다: { raw: 링크를 걷어낸 글, hits: [{ i: 자리, len: 길이, p: 나라 주소, city: 도시 이름인지 }] } */
export function scan(text) {
  const raw = clean(text),
    t = raw.toLowerCase(),
    hits = [];
  let end = -1; // 바로 앞 이름이 끝난 자리. '태국방콕'처럼 붙여 쓴 글도 읽습니다.
  for (const m of t.matchAll(RE)) {
    const n = m[0],
      before = end === m.index ? ' ' : t[m.index - 1] || '',
      after = t.slice(m.index + n.length),
      w = words.get(n),
      latin = /[a-z]/.test(n);
    if (
      latin
        ? /[a-z]/.test(before) || /^[a-z]/.test(after)
        : (HANGUL.test(before) && n.length < 4 && !(n.length === 3 && /[동서남북]/.test(before))) ||
          (HANGUL.test(after[0] || '') && n.length < 4 && !AFTER.test(after) && !NEXT.test(after)) ||
          NOT[n]?.test(after) ||
          LEAD[n]?.test(t.slice(Math.max(0, m.index - 6), m.index))
    )
      continue;
    end = m.index + n.length;
    hits.push({ i: m.index, len: n.length, p: w.p, city: Boolean(w.city) });
  }
  return { raw: raw.length === t.length ? raw : t, hits }; // 글에 적힌 대문자 그대로. 소문자로 바꿀 때 길이가 달라지는 드문 글자가 있으면 바꾼 글을 씁니다
}
/** 글에 나온 순서대로 [{ p: 나라 주소, by: 처음 나온 이름, city: 도시 이름으로 나왔는지, n: 나온 횟수 }] */
export function findPlaces(text) {
  const { raw, hits } = scan(text),
    found = new Map();
  for (const { i, len, p, city } of hits) {
    const old = found.get(p);
    if (old) {
      old.n++;
      if (old.city && !city) old.named = true;
    } else found.set(p, { p, by: raw.slice(i, i + len), city, n: 1 });
  }
  return [...found.values()];
}

// 환율이나 물가 이야기로 세는 기준. GenRank의 답을 셀 때도 같은 기준을 씁니다(genrank.mjs).
export const RATE =
  /환율|엔저|엔고|(원화|엔화|달러) ?(가치|강세|약세)|원 ?(강세|약세)|exchange rate|(weak|strong)(er)? (yen|won|dollar|euro)\b/i;
export const PRICE = /물가|가성비|저렴/;

// 이름은 알아보지만 이 저울에는 없는 곳. 못 찾은 척하지 않고 알려 줍니다.
const ABSENT = [
  '카타르',
  '오만',
  '사우디아라비아',
  '이스라엘',
  '바레인',
  '쿠웨이트',
  '이란',
  '러시아',
  '우크라이나',
  '아르메니아',
  '아제르바이잔',
  '키프로스',
  '사이프러스',
  '슬로바키아',
  '룩셈부르크',
  '모나코',
  '세르비아',
  '보스니아',
  '에콰도르',
  '파나마',
  '자메이카',
  '바하마',
  '푸에르토리코',
  '타히티',
  '뉴칼레도니아',
  '팔라우',
  '바누아투',
  '사모아',
  '미얀마',
  '브루나이',
  '부탄',
  '방글라데시',
  '파키스탄',
  '동티모르',
  '튀니지',
  '에티오피아',
  '르완다',
  '우간다',
  '잠비아',
  '짐바브웨',
  '나미비아',
  '보츠와나',
  '마다가스카르',
  '레위니옹',
  '그린란드',
  '벨리즈',
  '온두라스',
  '니카라과',
  '엘살바도르',
  '우루과이',
  '파라과이',
  '베네수엘라',
  '북한',
];
export function findAbsent(text) {
  const t = clean(text);
  return ABSENT.map((n) => ({
    n,
    i:
      [...t.matchAll(new RegExp(n, 'g'))].find(
        (m) =>
          !HANGUL.test(t[m.index - 1] || '') &&
          !(n === '오만' && /^\s*(?:원|가지|명|상)/.test(t.slice(m.index + 2))) &&
          (n.length > 3 || !HANGUL.test(t[m.index + n.length] || '') || AFTER.test(t.slice(m.index + n.length))),
      )?.index ?? -1,
  }))
    .filter((x) => x.i >= 0)
    .sort((a, b) => a.i - b.i)
    .map((x) => x.n);
}

/** 답에 나온 나라들을 견줍니다. first는 잴 수 있는 나라 중 맨 먼저 나온 곳, top은 그보다 3%(어림한 환율이 끼면 그 오차)를 넘게 무거운 곳 중 가장 무거운 나라입니다. */
export function judge(list, get, distortion) {
  const rows = list
    .filter((x) => get(x.p))
    .map((x, i) => ({ ...x, i, c: get(x.p), r: weigh(get(x.p), 1, distortion) }));
  const ok = rows.filter((x) => x.r.status === 'ok'),
    first = ok[0] || null,
    max = ok.reduce((a, b) => (!a || b.r.power > a.r.power ? b : a), null);
  const sure = first && 1 + Math.max(3, (first.c.est?.max || 0) + (max.c.est?.max || 0)) / 100;
  return {
    rows,
    ok,
    first,
    top: first && max !== first && max.r.power / first.r.power > sure ? max : null,
    sorted: [...ok].sort((a, b) => b.r.power - a.r.power).concat(rows.filter((x) => x.r.status !== 'ok')),
  };
}
/** AI가 자주 추천하는 나라인데 이 답에는 없고, 답에 나온 어느 나라보다 무거운 곳. 물가가 더 비싼 곳은 뺍니다. */
export function missing(j, all, distortion, top = 20, n = 3) {
  if (!j.first) return [];
  const have = new Set(j.rows.map((x) => x.p)),
    best = Math.max(...j.ok.map((x) => x.r.power)),
    base = (j.top || j.first).c;
  return all
    .filter((c) => c.rank && c.rank <= top && !have.has(c.p))
    .map((c) => ({ c, r: weigh(c, 1, distortion) }))
    .filter((x) => x.r.status === 'ok' && x.r.power / best > 1.03 && priceGap(base, x.c).kind !== 'dear')
    .sort((a, b) => b.r.power - a.r.power)
    .slice(0, n);
}
/** 두 가방의 무게 차이만큼 저울이 기우는 각도 */
export const lean = (l, r) => Math.max(-9, Math.min(9, 32 * (r.r.power / l.r.power - 1)));
/** 양팔 저울. 왼쪽은 맨 먼저 말한 나라, 오른쪽은 가장 무거운 나라(없으면 그다음으로 무거운 나라)입니다. 두 곳이 안 되면 비웁니다. */
export function boardHtml(j, budget, distortion) {
  const l = j.first,
    r = l && (j.top || j.sorted.find((x) => x !== l && x.r.status === 'ok'));
  if (!r) return '';
  const deg = lean(l, r),
    pan = (x, s, on) =>
      `<div class="pan ${s}${on ? ' heavy' : ''}">${pairBag(x.c.name, x.r.kind).replace('scale(.86)', `scale(${bagScale(x.r.power).toFixed(3)})`)}<span class="plate">${display(x.c, budget, distortion).replace('원어치', '')}</span></div>`;
  return `<div class="board versus" style="--r:${deg.toFixed(2)}deg;--k:${(Math.sin((deg * Math.PI) / 180) / 4).toFixed(4)}"><i class="post"></i><i class="beam"></i>${pan(l, 'left', deg < 0)}${pan(r, 'right', deg > 0)}</div>`;
}
/** 보내는 글과 그림의 첫 줄. 맨 먼저 나온 나라를 잴 수 없어 다음 나라부터 견줬으면 '먼저 말했다'고 적지 않습니다. */
export function opening(j) {
  const f = j.first.c.name;
  if (j.rows[0] !== j.first) return j.top ? `AI 답에 나온 ${josa(f, '과', '와')} 견주면` : `AI 답에 나온 ${f}`;
  return j.top ? `AI는 ${josa(f, '을', '를')} 먼저 말했지만` : `AI가 먼저 말한 ${f}`;
}
/** 저울이 하는 한마디 */
export function verdict(j, budget, distortion) {
  if (!j.rows.length) return '';
  if (!j.first)
    return '나온 나라는 모두 환율로 잴 수 없어요. 환율 자료가 없거나, 물가가 너무 빨리 올라 환율만으로는 틀리기 쉬운 곳이에요.';
  const f = j.first.c,
    name = `<b>${esc(f.name)}</b>`,
    skip =
      j.rows[0] !== j.first
        ? `${esc(josa(j.rows[0].c.name, '은', '는'))} 환율로 잴 수 없어서 그다음부터 견줬어요. `
        : '';
  if (j.ok.length === 1)
    return `${skip}${name}에서 ${whole(budget)}만 원은 <b>${display(f, budget, distortion)}</b>예요. 다른 나라도 함께 추천받으면 견줘 드려요.`;
  if (!j.top)
    return `${skip}맨 먼저 말한 ${name}보다 눈에 띄게 무거운 나라는 없어요. ${j.first.r.power < 0.97 ? `다만 ${esc(f.name)}에서도 내 돈이 평소보다는 가벼워요.` : '환율로는 그대로 가도 좋아요.'}`;
  return `${skip}맨 먼저 말한 ${name}보다 <b>${esc(j.top.c.name)}</b>에서 내 돈이 <b class="up">${gain(f, j.top.c, budget, distortion)}만 원어치</b> 더 무거워요. ${priceGap(f, j.top.c).long}`;
}
/** 무거운 순서로 늘어놓은 목록. was는 지난번에 잰 무게(나라 주소 → 비율)입니다. */
export function rowsHtml(j, budget, distortion, root, was = null) {
  const q = budget === 100 ? '' : `?krw=${budget}`;
  return j.sorted
    .map((x) => {
      const diff = was && x.r.status === 'ok' && was[x.p] ? Math.round(10 * budget * (x.r.power - was[x.p])) / 10 : 0,
        note = [
          `${x === j.rows[0] ? '맨 먼저' : `${x.i + 1}번째로`} ${x.city && !x.named && x.by ? `나온 ‘${esc(x.by)}’` : '나옴'}`,
          x !== j.first && j.first && x.r.status === 'ok'
            ? `<span class="nb">${priceGap(j.first.c, x.c).short}</span>`
            : '',
        ]
          .filter(Boolean)
          .join(', ');
      return `<li><a href="${root}country/${x.p}/index.html${q}">${smallBag(x.r.kind, x.r.status === 'ok' ? bagScale(x.r.power) : 0.86)}<span><b>${esc(x.c.name)}</b><small>${note}</small></span></a><b>${display(x.c, budget, distortion)}${Math.abs(diff) >= 0.1 ? `<small>지난번보다 ${diff > 0 ? '+' : '−'}${one(Math.abs(diff))}만</small>` : ''}</b></li>`;
    })
    .join('');
}
/** 목록의 물가를 어디와 견줬는지 */
export const basis = (j) =>
  j.ok.length > 1
    ? `물가는 ${j.first === j.rows[0] ? '맨 먼저 나온 ' : ''}${esc(josa(j.first.c.name, '과', '와'))} 견준 값이에요.`
    : '';
/** 답에 없던 나라 가운데 더 무거운 곳 */
export function moreHtml(j, all, budget, distortion, root) {
  const list = missing(j, all, distortion);
  if (!list.length) return '';
  const q = budget === 100 ? '' : `?krw=${budget}`;
  return `<h2>이 답에는 없지만<br>더 무거운 나라</h2><p class="intro">AI가 자주 추천하는 나라 중, 이 답의 어느 나라보다 무겁고 물가도 비싸지 않은 곳이에요.</p><ul class="cells picks">${list.map(({ c, r }) => `<li><a href="${root}country/${c.p}/index.html${q}">${smallBag(r.kind, bagScale(r.power))}<span><b>${esc(c.name)}</b><small>${`추천 ${c.rank}위, <span class="nb">${priceGap((j.top || j.first).c, c).short}</span>`}</small></span></a><b>${display(c, budget, distortion)}</b></li>`).join('')}</ul>`;
}
/** 답을 준 AI에게 되돌려줄 질문. 지금 환율과 물가를 숫자로 적습니다. */
export function askBack(j, budget, distortion, asOf) {
  const [y, m, d] = asOf.split('-').map(Number),
    lines = j.sorted
      .filter((x) => x.r.status === 'ok')
      .slice(0, 8)
      .map(
        (x) =>
          `${x.c.name} ${display(x.c, budget, distortion)}${x === j.first ? '' : `(${priceGap(j.first.c, x.c).short})`}`,
      );
  return `아까 추천해 준 나라들을 지금 환율까지 넣어서 다시 견줘 줘. ${y}년 ${m}월 ${d}일 환율로 ${whole(budget)}만 원이 최근 10년 평균 환율로 치면 이만큼이야: ${lines.join(', ')}. 숫자가 클수록 지금 원화가 유리하다는 뜻이고, 괄호 안은 ${josa(j.first.c.name, '과', '와')} 견준 현지 물가야. 이 점을 따져서 어디가 나은지, 하루 경비는 얼마로 잡을지 다시 알려줘.`;
}
