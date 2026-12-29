import test from 'node:test';
import assert from 'node:assert/strict';
import {
  findPlaces,
  findAbsent,
  judge,
  missing,
  verdict,
  basis,
  boardHtml,
  rowsHtml,
  askBack,
  opening,
  RATE,
} from '../src/answer.mjs';
import { liftable } from '../src/shared.mjs';
import { hungNames, hungText, load } from '../src/words.mjs';
import { countries, names } from '../src/countries.mjs';
import { places, english } from '../src/places.mjs';

const see = (t) =>
  findPlaces(t)
    .map((x) => x.p)
    .join(' ');
test('도시와 다른 이름으로도 나라를 찾고, 나온 순서를 지킨다', () => {
  assert.equal(
    see('**1. 발리(인도네시아)** 풀빌라가 좋아요. **2. 도쿄·오사카** 가깝고, 3. 터키 이스탄불도 추천해요.'),
    'indonesia japan turkiye',
  );
  assert.equal(
    see('타이완, 오스트레일리아, 네델란드'),
    'taiwan australia'.concat(names.some(([n]) => n === '네델란드') ? ' netherlands' : ''),
  );
  assert.equal(
    see('Top picks: Japan, Vietnam (Da Nang), South Africa, USA and the UK.'),
    'japan vietnam south-africa united-states united-kingdom',
  );
  const [x] = findPlaces('다낭은 좋아요. 베트남 물가는 싸요. 다낭 공항에서');
  assert.deepEqual([x.p, x.by, x.city, x.named, x.n], ['vietnam', '다낭', true, true, 3]);
});
test('붙여 쓴 이름과 말끝, 이 저울에 없는 나라', () => {
  assert.equal(see('태국방콕이랑 베트남다낭, 역시 일본이죠. 괌죠'), 'thailand vietnam japan guam');
  assert.equal(see('일본온천과 대만맛집'), 'japan taiwan');
  assert.deepEqual(findAbsent('카타르 도하를 거쳐 팔라우로. 여행이란, 오만 원'), ['카타르', '팔라우']);
  assert.deepEqual(findAbsent('두바이와 오만을 묶어'), ['오만']);
  assert.deepEqual(findAbsent('일본과 대만'), []);
});
test('다른 낱말 속에 든 이름은 나라로 세지 않는다', () => {
  for (const t of [
    '세부 일정과 세부사항을 알려 주세요',
    '인도양의 섬',
    '대만족이에요',
    '중국어와 일본어 안내',
    '다른 나라보다',
    '빈 방이 없어요',
    '사파리 투어',
    '파리바게뜨',
    '아야 소피아 대성당',
    '프리미어리그 리가',
    '로마 숫자',
    '여행이란 이런 것',
    'https://www.example.com/japan/uk/turkey',
    '[자세히](https://example.kr/italy)',
    'peruse the oman',
    '',
  ])
    assert.equal(see(t), '', t);
  assert.equal(see('인도네시아'), 'indonesia', '인도로 세지 않는다');
  assert.equal(see('인도와 인도네시아'), 'india indonesia');
  assert.equal(see('동유럽은 체코, 남미는 페루가'), 'czechia peru');
  assert.equal(see('남프랑스와 북이탈리아'), 'france italy');
});
test('이름 표: 모든 도시가 표에 있는 나라를 가리키고, 나라 이름과 겹치거나 두 번 적히지 않는다', () => {
  const paths = new Set(countries.map((c) => c.path)),
    known = new Set(names.map(([n]) => n)),
    once = new Set();
  for (const [n, p] of places) {
    assert.ok(paths.has(p), `${n} → ${p}`);
    assert.ok(!known.has(n), `${n}은(는) 나라 표에 이미 있음`);
    assert.ok(!once.has(n), `${n} 두 번`);
    once.add(n);
  }
  for (const [n, p] of english) {
    assert.ok(paths.has(p), `${n} → ${p}`);
    assert.ok(!once.has(n), `${n} 두 번`);
    once.add(n);
    assert.equal(see(`I'd suggest ${n.replace(/\b[a-z]/g, (x) => x.toUpperCase())}, and`), p, n);
  }
  assert.equal(see('도쿄(Tokyo)와 발리(Bali)'), 'japan indonesia');
  assert.equal(findPlaces('Try Hoi An first')[0].by, 'Hoi An', '글에 적힌 대문자 그대로 보여준다');
  assert.equal(see('A nice bath, split the bill, porter, romeo, comparison'), '', '흔한 영어 낱말');
  assert.equal(see('그리스도교 성지와 그리스도의 교회'), '');
  assert.ok(
    RATE.test('Thanks to the weaker yen, Japan is a bargain') &&
      RATE.test('Check the Exchange Rate') &&
      !RATE.test('a strong wonton soup'),
  );
  assert.equal(see('이탈리아도 그리스도 좋아요'), 'italy greece');
  assert.equal(see('오아후, 마우이, 빅아일랜드'), 'united-states', '하와이의 섬이지 아일랜드가 아니다');
  assert.equal(see('빅 아일랜드와 북아일랜드, 아일랜드'), 'united-states united-kingdom ireland');
  assert.equal(see('아일랜드 호핑과 프라이빗 아일랜드'), '');
  for (const c of countries) assert.equal(see(`여행지로는 ${c.name}, 그리고`), c.path, c.name);
  for (const [n, p] of places) assert.equal(see(`여행지로는 ${n}, 그리고`), p, n);
});
const c = (p, name, avg, more = {}) => ({
  p,
  name,
  unit: '원',
  cur: p,
  rank: 5,
  fx: avg && { now: 1, avg, better: 0, days: 10 },
  est: null,
  real: null,
  price: null,
  ...more,
});
const all = [
    c('a', '가나', 1),
    c('b', '나라', 1.1),
    c('d', '다도', 1.02),
    c('x', '라마', null),
    c('e', '마루', 1.3, { rank: 3 }),
    c('z', '바위', 1.4, { rank: 40 }),
  ],
  get = (p) => all.find((k) => k.p === p),
  of = (...ps) =>
    judge(
      ps.map((p) => ({ p })),
      get,
      1.15,
    );
test('맨 먼저 나온 나라와 가장 무거운 나라를 견준다. 3% 안쪽은 차이로 치지 않는다', () => {
  const j = of('a', 'd', 'b');
  assert.equal(j.top.p, 'b');
  assert.deepEqual(
    j.sorted.map((x) => x.p),
    ['b', 'd', 'a'],
  );
  assert.match(verdict(j, 100, 1.15), /10만 원어치<\/b> 더 무거워요/);
  assert.match(boardHtml(j, 100, 1.15), /--r:3\.20deg/);
  assert.equal(of('a', 'd').top, null);
  assert.match(verdict(of('a', 'd'), 100, 1.15), /눈에 띄게 무거운 나라는 없어요/);
  assert.equal(of('b', 'a').top, null);
  assert.match(boardHtml(of('b', 'a'), 100, 1.15), /--r:-/, '먼저 나온 나라가 무거우면 왼쪽으로 기운다');
});
test('잴 수 없는 나라, 하나뿐인 나라, 없는 나라', () => {
  const j = of('x', 'a', 'b');
  assert.equal(j.first.p, 'a');
  assert.match(verdict(j, 100, 1.15), /^라마는 환율로 잴 수 없어서/);
  assert.equal(j.sorted.at(-1).p, 'x');
  assert.match(basis(j), /^물가는 가나와/);
  assert.match(verdict(of('x'), 100, 1.15), /모두 환율로 잴 수 없어요/);
  assert.equal(boardHtml(of('x'), 100, 1.15), '');
  assert.equal(boardHtml(of('a'), 100, 1.15), '');
  assert.match(verdict(of('a'), 100, 1.15), /가나<\/b>에서 100만 원은/);
  assert.equal(verdict(of('없음'), 100, 1.15), '');
  assert.equal(of('없음', 'a').rows.length, 1);
});
test('답에 없던 나라는 자주 추천받는 곳 중에서만, 더 무거울 때만 보여준다', () => {
  assert.deepEqual(
    missing(of('a', 'b'), all, 1.15).map((x) => x.c.p),
    ['e'],
  );
  assert.deepEqual(missing(of('e', 'a'), all, 1.15), []);
  assert.deepEqual(missing(of('x'), all, 1.15), []);
});
test('목록과 되묻는 질문: 붙여 넣은 글자를 이스케이프하고, 지난 무게와의 차이를 적는다', () => {
  const j = judge([{ p: 'a', by: '<b>', city: true }, { p: 'b' }], get, 1.15),
    h = rowsHtml(j, 100, 1.15, '../', { b: 1.05 });
  assert.match(h, /‘&lt;b&gt;’/);
  assert.match(h, /지난번보다 \+5만/);
  assert.match(rowsHtml(j, 300, 1.15, '../'), /country\/b\/index\.html\?krw=300/);
  const q = askBack(j, 100, 1.15, '2026-12-23');
  assert.match(q, /2026년 12월 23일 환율로 100만 원이/);
  assert.match(q, /나라 110만 원어치/);
  assert.doesNotMatch(q, /<|undefined|NaN/);
});

test('보내는 글의 첫 줄: 맨 먼저 나온 나라를 잴 수 없으면 먼저 말했다고 적지 않는다', () => {
  const row = (name, status = 'ok') => ({ c: { name }, r: { status } }),
    [swiss, japan, egypt] = [row('스위스'), row('일본'), row('이집트', 'nofx')];
  assert.equal(opening({ rows: [swiss, japan], first: swiss, top: japan }), 'AI는 스위스를 먼저 말했지만');
  assert.equal(opening({ rows: [japan, swiss], first: japan, top: null }), 'AI가 먼저 말한 일본');
  assert.equal(opening({ rows: [egypt, swiss, japan], first: swiss, top: japan }), 'AI 답에 나온 스위스와 견주면');
  assert.equal(opening({ rows: [egypt, japan], first: japan, top: null }), 'AI 답에 나온 일본');
});

test('글자에 무게를 싣는다: 글은 그대로 두고, 무거운 나라는 크게 내리고 가벼운 나라는 작게 띄운다', () => {
  const c = (p, name, avg) => ({ p, name, cur: 'X', fx: { now: 1, avg, better: 5, days: 10 } }),
    of = {
      japan: c('japan', '일본', 1.2),
      switzerland: c('switzerland', '스위스', 0.9),
      italy: c('italy', '이탈리아', 1),
    },
    see10 = (t) => hungText(t, (p) => of[p], 100, 1.15),
    text = (h) => h.replace(/<small>.*?<\/small>/g, '').replace(/<[^>]+>/g, '');
  const h = see10('**추천해요**\n1. **일본**: 도쿄와 온천\n2. 스위스와 이탈리아(로마)');
  assert.equal(text(h), '1. 일본: 도쿄와 온천2. 스위스와 이탈리아(로마)', '나라가 나온 줄을 글자 그대로');
  assert.match(h, /hang heavy" style="--s:1\.68;--y:26px[^>]*><span>일본<\/span><small>120만/);
  assert.match(h, /hang light" style="--s:0\.80;--y:-15px[^>]*><span>스위스<\/span><small>90만/);
  assert.match(h, /<span>도쿄<\/span><\/b>와/, '같은 나라가 또 나오면 무게를 다시 적지 않는다');
  assert.ok(load(1.2).s > load(1.05).s && load(0.8).y < load(0.95).y);
  assert.doesNotMatch(see10('<img src=x onerror=alert(1)> 일본 <script>x</script>'), /<img|<script/);
  assert.match(see10('일본 '.repeat(3) + '가'.repeat(300)), /…/, '긴 글은 이름 둘레만 남긴다');
  assert.match(see10('일본 좋아요\n'.repeat(12)), /나머지 7줄도 보기/);
  assert.equal(see10('좋은 여행 되세요'), '');
  assert.match(hungNames([of.japan, of.italy], 300, 1.15), /<span>일본<\/span><small>360만<\/small><\/b>,<\/span> /);
});
test('이름을 누르는 동안 들리고, 손을 떼거나 화면을 밀면 내려놓는다. 무거울수록 진동이 길다', (t) => {
  const on = {},
    all = {},
    buzz = [],
    old = Object.getOwnPropertyDescriptor(globalThis, 'navigator');
  globalThis.addEventListener = (k, f) => (all[k] = f);
  Object.defineProperty(globalThis, 'navigator', { value: { vibrate: (ms) => buzz.push(ms) }, configurable: true });
  t.after(() => {
    delete globalThis.addEventListener;
    if (old) Object.defineProperty(globalThis, 'navigator', old);
    else delete globalThis.navigator;
  });
  const name = (h) => {
      const c = new Set(),
        el = { classList: { add: (x) => c.add(x), remove: (x) => c.delete(x) }, style: { getPropertyValue: () => h } };
      return Object.assign(el, { c, closest: () => el });
    },
    [light, heavy] = [name('0.1'), name('0.9')];
  liftable({ addEventListener: (k, f) => (on[k] = f) });
  for (const x of [light, heavy]) {
    on.pointerdown({ target: x });
    assert.ok(x.c.has('up'));
    all.pointerup({ type: 'pointerup' });
    assert.ok(!x.c.has('up'));
  }
  assert.ok(buzz[1] > buzz[0] * 2);
  on.pointerdown({ target: heavy });
  all.pointercancel({ type: 'pointercancel' }); // 화면을 밀 때
  assert.ok(!heavy.c.has('up'));
  assert.equal(buzz.length, 2);
  on.pointerdown({ target: { closest: () => null } }); // 글의 다른 곳
  all.pointerup({ type: 'pointerup' });
});
