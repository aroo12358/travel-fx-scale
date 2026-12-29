import test from 'node:test';
import assert from 'node:assert/strict';

import { readFileSync } from 'node:fs';
import {
  resultHtml,
  weigh,
  daysText,
  josa,
  signed,
  clampBudget,
  bagScale,
  estimateNote,
  one,
  gain,
  ro,
  swaps,
  swapHtml,
  rewindText,
  askLine,
  weekText,
  heft,
  keptBags,
  keptAnswers,
} from '../src/shared.mjs';
import { parseEcb, ecbSeries, summarize, checkEcb, priceRatio, realPower, parsePpp } from '../src/fx.mjs';
import { parseBis, bisDailySeries, estimateSeries } from '../src/bis.mjs';
import { createClient, collect, readAnswer, readNewWeek } from '../src/genrank.mjs';
import { rehearse, NOTICE, loadRecord, sourceStatus } from '../src/states.mjs';
import { atLine, askedDecade, leaders, pastedDecade, reign } from '../src/decade.mjs';
import { minify, pick as pickCss, wordsIn } from '../src/css.mjs';
import { roll, leaning } from '../src/tilt.mjs';
import { countries, findCountry } from '../src/countries.mjs';
import {
  buildModel,
  purpose,
  answerSpread,
  firstPicks,
  heavyTalk,
  fame,
  monthly,
  yearly,
  lastWeek,
  movers,
} from '../src/model.mjs';
import { fameLine } from '../src/render.mjs';
import { ogAlt, ogCards } from '../src/ogcards.mjs';

const jp = { unit: '엔', fx: { now: 8, avg: 10, better: 10, days: 2558 }, price: 1.03 };

test('평소 1엔 10원, 지금 8원이면 100만 원은 125만 원어치다', () => {
  const w = weigh(jp, 100);
  assert.equal(w.worth, '125');
  assert.equal(w.pct, '+25.0%');
  assert.equal(w.heavy, true);
  assert.equal(w.money, '125,000엔');
  assert.equal(w.usual, '100,000엔');
  assert.equal(w.local, '103');
});
test('예산이 세 배면 결과도 세 배다', () => assert.equal(weigh(jp, 300).money, '375,000엔'));
test('환율 자료가 없거나 통화 가치가 크게 무너진 나라는 재지 않는다', () => {
  assert.equal(weigh({ unit: '동', fx: null }, 100).status, 'nofx');
  assert.equal(weigh({ unit: '리라', fx: { now: 30, avg: 130, better: 0, days: 2558 } }, 100).status, 'distorted');
});
test('순위 문구는 날짜 수를 그대로 말한다', () => {
  assert.match(daysText(0, 2558), /가장 유리/);
  assert.match(daysText(10, 2558), /10일뿐/);
  assert.match(daysText(127, 2558), /95%의 날보다 유리/);
  assert.match(daysText(1958, 2558), /77%의 날이 지금보다 유리했어요/);
});
test('조사, 부호, 예산 범위', () => {
  assert.equal(josa('일본', '은', '는'), '일본은');
  assert.equal(josa('프랑스', '은', '는'), '프랑스는');
  assert.equal(signed(-3.84), '−3.8%');
  assert.equal(signed(0.04), '0.0%');
  assert.equal(clampBudget('0'), null);
  assert.equal(clampBudget('abc'), null);
  assert.equal(clampBudget('12000'), 9999);
  assert.equal(clampBudget('150.7'), 150);
  assert.ok(bagScale(5) <= 1 && bagScale(0.1) >= 0.74);
});
test('ECB XML을 읽어 원화 값으로 바꾼다', () => {
  const xml = `<Cube><Cube time="2026-01-02"><Cube currency="USD" rate="1.25"/><Cube currency="KRW" rate="1500"/></Cube><Cube time='2026-01-05'><Cube currency='KRW' rate='1600'/></Cube></Cube>`;
  const d = parseEcb(xml);
  assert.deepEqual(ecbSeries(d, 'USD'), [['2026-01-02', 1200]]);
  assert.deepEqual(ecbSeries(d, 'EUR'), [
    ['2026-01-02', 1500],
    ['2026-01-05', 1600],
  ]);
});
test('10년을 채우지 못한 시계열은 쓰지 않는다', () => {
  assert.equal(
    summarize([
      ['2020-01-02', 1],
      ['2026-01-02', 2],
    ]),
    null,
  );
  const s = [];
  for (let t = Date.parse('2015-01-01'); t <= Date.parse('2026-01-02'); t += 864e5)
    s.push([new Date(t).toISOString().slice(0, 10), 10]);
  s.at(-1)[1] = 8;
  const r = summarize(s);
  assert.equal(r.better, 0);
  assert.equal(r.now, 8);
  assert.equal(r.yearAgo, 10);
  assert.ok(r.weekly.length > 515 && r.weekly.length < 530);
  assert.equal(
    r.months.reduce((s, [, , n]) => s + n, 0),
    r.days,
  );
  assert.ok(Math.abs(r.months.reduce((s, [, v, n]) => s + v * n, 0) / r.days / r.avg - 1) < 1e-6); // 달별 평균을 모으면 10년 평균과 같습니다
});
test('멈춘 파일이나 시험용 값이 섞인 ECB 파일은 거절한다', () => {
  assert.throws(
    () => checkEcb(parseEcb(`<Cube time="2010-02-14"><Cube currency="KRW" rate="1.7"/></Cube>`)),
    /ECB 자료 이상/,
  );
});
test('물가 비율은 연도가 크게 다르면 쓰지 않는다', () => {
  assert.equal(
    priceRatio({ KOR: { 2024: 1, 2025: 880 }, JPN: { 2025: 100 } }, 'JPN', 8, new Date('2026-12-24')).ratio,
    1.1,
  );
  assert.equal(priceRatio({ KOR: { 2011: 1, 2025: 880 }, JPN: { 2011: 100 } }, 'JPN', 8, new Date('2026-12-24')), null);
});
test('답에서 환율과 물가를 말했는지 구분하고 전문은 남기지 않는다', () => {
  const a = readAnswer('**일본**은 가깝습니다. 최근 엔화 환율이 낮아 부담이 줄었습니다. ' + '가'.repeat(500));
  assert.equal(a.rate, true);
  assert.match(a.quote, /환율/);
  assert.ok(a.quote.length <= 110);
  assert.deepEqual(readAnswer('물가가 저렴합니다.'), { rate: false, price: true, quote: null });
  assert.equal(
    readAnswer('**환전과 결제:** 트래블 카드가 있어 환전 수수료 걱정이 없습니다. 예산을 알려주세요.').rate,
    false,
  );
  assert.equal(readAnswer('예산과 비용을 알려주시면 추천해 드릴게요.').price, false);
  assert.equal(
    readAnswer('- **환율도 영향을 줍니다.** 엔저가 이어져 일본 여행의 체감 물가가 낮아졌다고 합니다. 확인해 보세요.')
      .quote,
    '엔저가 이어져 일본 여행의 체감 물가가 낮아졌다고 합니다.',
  );
  assert.deepEqual(readAnswer(undefined), { rate: false, price: false, quote: null });
});
test('나라 표에는 겹치는 이름, 주소, 잘못된 코드가 없다', () => {
  assert.equal(new Set(countries.map((c) => c.path)).size, countries.length);
  for (const c of countries) {
    assert.match(c.iso3, /^[A-Z]{3}$/);
    assert.match(c.currency, /^[A-Z]{3}$/);
    assert.ok(c.unit);
  }
  assert.equal(findCountry('터키').path, 'turkiye');
  assert.equal(findCountry('일본 (도쿄)').path, 'japan');
  assert.equal(findCountry('다낭'), null);
});
test('API 클라이언트: 429는 기다렸다 다시, 할당량 소진과 키는 오류에 남기지 않는다', async () => {
  const waits = [];
  let n = 0;
  const ok = createClient({
    key: 'grk_secret',
    wait: async (ms) => waits.push(ms),
    fetchImpl: async (u, o) => {
      assert.equal(o.headers.Authorization, 'Bearer grk_secret');
      assert.equal(u.searchParams.get('language'), 'ko');
      return n++
        ? new Response('{"a":1}')
        : new Response('{"code":"RATE_LIMITED"}', { status: 429, headers: { 'retry-after': '23' } });
    },
  });
  assert.deepEqual(await ok.get('/runs'), { a: 1 });
  assert.ok(waits.includes(23000));
  const bad = createClient({
    key: 'grk_secret',
    wait: async () => {},
    fetchImpl: async () => new Response('{"code":"QUOTA_EXCEEDED"}', { status: 429 }),
  });
  await assert.rejects(bad.get('/runs'), (e) => /QUOTA_EXCEEDED/.test(e.message) && !/grk_/.test(e.message));
  assert.throws(() => createClient({ key: '' }), /GENRANK_API_KEY/);
});
test('새 주 갱신: 저장한 주가 최신이면 /runs 한 번만 묻고, 새 주의 측정이 끝났을 때만 다시 읽는다', async () => {
  const run = (week_start, status = 'completed') => ({ week_start, status, scope: 'national' });
  const api = (runs, asked = []) => ({
    asked,
    get: async (path) => {
      asked.push(path);
      if (path === '/runs') return { runs };
      if (path.endsWith('/rankings')) return { week_start: '2027-01-03', rankings: [] };
      return { questions: [], rows: [] };
    },
  });
  const same = api([run('2026-12-27'), run('2026-12-20')]);
  assert.equal(await readNewWeek(same, 'c', { week: '2026-12-27' }), null);
  assert.deepEqual(same.asked, ['/runs']);
  const measuring = api([run('2027-01-03', 'running'), run('2026-12-27')]);
  assert.equal(await readNewWeek(measuring, 'c', { week: '2026-12-27' }), null, '아직 재는 중인 주는 읽지 않는다');
  const next = api([run('2027-01-03'), run('2026-12-27')]);
  assert.equal((await readNewWeek(next, 'c', { week: '2026-12-27' })).week, '2027-01-03');
  assert.equal(next.asked.length, 4);
  const first = api([]);
  assert.equal((await readNewWeek(first, 'c', null)).week, '2027-01-03', '저장한 것이 없으면 바로 읽는다');
  assert.ok(!first.asked.includes('/runs'));
});
test('10년 기록: 느린 응답, 서버 오류, 빈 응답, 끊긴 인터넷을 저마다 다른 말로 알리고 다시 시도할 수 있게 한다', async () => {
  const good = { months: ['2026-12'], k: { JPY: [1196] } },
    ok = (body) => async () => new Response(JSON.stringify(body)),
    wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const run = async (get, more = {}) => {
    const said = [];
    const got = await loadRecord('x', (t, retry) => said.push(retry ? `${t} [다시 시도]` : t), {
      get,
      online: () => true,
      slowMs: 10,
      limitMs: 60,
      ...more,
    });
    return { said, got };
  };
  assert.deepEqual(await run(ok(good)), { said: [NOTICE.loading], got: good });
  const slow = await run(async () => (await wait(30), new Response(JSON.stringify(good))));
  assert.deepEqual(slow, { said: [NOTICE.loading, NOTICE.slow], got: good }, '늦게라도 오면 쓴다');
  const last = async (...a) => {
    const { said, got } = await run(...a);
    assert.equal(got, null);
    return said.at(-1);
  };
  assert.equal(await last(async () => new Response('', { status: 503 })), `${NOTICE.failed} [다시 시도]`);
  assert.equal(await last(async () => new Response('<html>')), `${NOTICE.failed} [다시 시도]`);
  for (const body of [null, {}, { months: [], k: {} }])
    assert.equal(await last(ok(body)), `${NOTICE.empty} [다시 시도]`);
  const never = (u, { signal }) => new Promise((_, no) => signal.addEventListener('abort', () => no(signal.reason)));
  assert.equal(await last(never), `${NOTICE.failed} [다시 시도]`, '끝내 오지 않으면 그만 기다린다');
  const cut = async () => {
    throw new TypeError('Failed to fetch');
  };
  assert.equal(await last(cut, { online: () => false }), `${NOTICE.offline} [다시 시도]`);
});
test('오류 화면 직접 보기: 주소에 적은 상태를 한 번만 넣고, 다시 시도하면 진짜로 불러온다', async () => {
  assert.equal(rehearse('없는 값'), undefined);
  const said = [],
    get = rehearse('empty');
  assert.equal(await loadRecord('x', (t, retry) => said.push(retry ? `${t} [다시 시도]` : t), { get }), null);
  assert.equal(said.at(-1), `${NOTICE.empty} [다시 시도]`);
  assert.equal(rehearse('empty'), undefined, '두 번째부터는 진짜 응답');
});
test('같은 답의 10년: 3% 넘게 앞설 때만 1위를 바꾸고, 같은 돈을 쓰는 나라는 묶고, 바뀐 횟수를 센다', () => {
  const move = leaders([
    [1000, 1000, 1000, 900, 900],
    [990, 1029, 1031, 1031, null],
  ]);
  assert.deepEqual(move, [0, 0, 1, 1, 0], '3%를 넘게 앞설 때만 자리를 넘기고, 값이 없는 달은 비켜 간다');
  const near = [
    { name: '태국', k: [1005, 1100] },
    { name: '일본', k: [1020, 900] },
  ];
  assert.match(atLine('2022-10', near, 0, 0, 2), /<b>태국<\/b> 100.5만 원어치.*일본이 더 무겁지만 3% 안쪽이라 그대로/);
  assert.doesNotMatch(atLine('2022-11', near, 0, 1, 2), /그대로/, '1위가 정말 가장 무거우면 덧붙이지 않는다');
  const c = (p, cur, fx = { now: 1, avg: 1, better: 50, days: 9 }) => ({ p, name: p.toUpperCase(), cur, fx });
  const h = {
    months: ['2025-11', '2025-12', '2026-01'],
    k: { X: [1200, 900, 900], E: [1000, 1000, 1000], Z: [800, 800, 1100] },
  };
  const all = [c('x', 'X'), c('e', 'E'), c('f', 'E'), c('z', 'Z'), c('none', 'N')],
    r = reign(all, h);
  assert.equal(r.changes, 2);
  assert.deepEqual(
    r.lanes.map((x) => [x.name, x.on]),
    [
      ['X', [0]],
      ['E 외 1곳', [1]],
      ['Z', [2]],
    ],
  );
  assert.equal(reign([c('e', 'E'), c('f', 'E')], h), null, '같은 돈끼리는 견줄 것이 없다');
  const q = { label: '<신혼>', url: 'https://www.genrank.com/ko-kr/q/a', n: 3, by: { x: [0, 1], z: [0, 2], e: [1] } },
    get = (p) => all.find((y) => y.p === p),
    html = askedDecade(q, get, h, 1.15);
  assert.match(html, /1번 바뀌었어요/);
  assert.match(html, /추천한 2곳을/, 'AI 한 곳만 추천한 나라는 뺀다');
  assert.match(html, /“&lt;신혼&gt;” 답 3개<\/a>/);
  assert.match(html, /2026년 1월 <b>Z<\/b> 110만 원어치/);
  assert.match(pastedDecade(all, h, 1.15), /받은 답은 그대로인데[^]*2번 바뀌었어요/);
  assert.equal(pastedDecade(all.slice(0, 1), h, 1.15), '');
  assert.match(
    askedDecade({ ...q, by: { x: [0, 1], e: [0, 1] } }, get, { ...h, k: { X: [2, 2, 2], E: [1, 1, 1] } }, 1.15),
    /10년 내내 가장 무거운 가방은<br>X/,
  );
});
test('페이지마다 쓰는 스타일만 담는다: 없는 이름의 규칙은 빼고, 태그와 :not과 글꼴은 남긴다', () => {
  const css = minify(`/* 설명 */
@font-face {
  font-family: 'A';
}
body,
.gone {
  color: red;
}
.bag .tag {
  top: 0;
}
.bag .gone {
  top: 1px;
}
li:not(.gone) {
  top: 2px;
}
#net.stay {
  top: 3px;
}
@media (max-width: 400px) {
  .gone {
    top: 4px;
  }
}
@media (max-width: 500px) {
  .gone {
    top: 5px;
  }
  .tag:hover {
    width: calc(100% - 4px);
  }
}`);
  const words = wordsIn('<b class="bag tag" id="net">', "net.classList.add('stay')");
  assert.equal(
    pickCss(css, words),
    "@font-face{font-family:'A'}body,.gone{color:red}.bag .tag{top:0}li:not(.gone){top:2px}#net.stay{top:3px}@media (max-width: 500px){.tag:hover{width:calc(100% - 4px)}}",
  );
  const all = minify(
    ['style', 'screens'].map((n) => readFileSync(new URL(`../src/${n}.css`, import.meta.url), 'utf8')).join('\n'),
  );
  assert.equal(pickCss(all, wordsIn(all)), all, '모두 쓰는 페이지라면 하나도 빠지지 않는다');
});
test('견본으로 전체 모델을 만든다', () => {
  const gr = JSON.parse(readFileSync(new URL('../fixtures/genrank.sample.json', import.meta.url)));
  const fx = JSON.parse(readFileSync(new URL('../data/fx.json', import.meta.url)));
  const m = buildModel(gr, fx);
  assert.equal(m.countries[0].name, '일본');
  assert.deepEqual(m.skipped, ['북유럽']);
  assert.equal(m.talk.answers, 41);
  assert.equal(m.talk.rate, 1);
  assert.equal(m.talk.price, 5);
  assert.equal(m.questions.length, 7);
  assert.ok(m.questions.every((q) => q.n === 6 || q.n === 5));
  assert.equal(new Set(m.questions.map((q) => q.label)).size, 7);
});

test('BIS: 매일 환율은 같은 날끼리 나누고, 달러를 따라 움직이는 통화만 어림한다', () => {
  const csv =
    'FREQ,Frequency,REF_AREA,CURRENCY,COLLECTION,TITLE,2026-10,2026-11,2026-12-01,2026-12-02\nD,Daily,KR,KRW,A,"Korea, won",,,1300,1400\nD,Daily,TW,TWD,A,Taipei,,,32.5,NaN\nD,Daily,TW,TWD,E,Taipei,,,99,99\nM,Monthly,VN,VND,A,"Viet Nam, dong",25000,25500,,\nM,Monthly,XX,EGP,A,Egypt,30,50,,\n';
  const b = parseBis(csv, ['KRW', 'TWD', 'VND', 'EGP']);
  assert.deepEqual(bisDailySeries(b, 'TWD'), [['2026-12-01', 40]]);
  const usd = [
    ['2026-11-15', 1275],
    ['2026-12-23', 1326],
  ];
  const v = estimateSeries(b, 'VND', usd);
  assert.deepEqual(
    v.series.map(([, x]) => Number(x.toFixed(4))),
    [0.05, 0.052],
  );
  assert.deepEqual(v.est, { month: '2026-11', max: 2 });
  assert.equal(estimateSeries(b, 'EGP', usd), null);
  assert.equal(estimateSeries(b, 'VND', [['2027-09-01', 1300]]), null);
});
test('어림값은 약이라고 적고 자릿수를 줄이며 오차를 알린다', () => {
  const c = {
    name: '베트남',
    unit: '동',
    est: { month: '2026-08', max: 2.9 },
    fx: { now: 0.0523, avg: 0.0541, better: 1500, days: 2558 },
  };
  const w = weigh(c, 100);
  assert.equal(w.worth, '약 103');
  assert.equal(w.money, '약 19,100,000동');
  assert.equal(w.pct, '약 +3%');
  // 잘라 내지 않고 반올림합니다: 과테말라의 −6.7%를 −6%로 적은 적이 있습니다
  const pct = (avg) => weigh({ ...c, fx: { now: 100, avg, better: 1500, days: 2558 } }, 100).pct;
  assert.deepEqual([pct(93.28), pct(103.6), pct(99.7)], ['약 −7%', '약 +4%', '약 0%']);
  assert.match(estimateNote(c), /8월 것까지.*2\.9%/);
});

test('물가가 두 배가 되고 돈값이 반이 된 나라는 무거워진 것이 아니므로 재지 않는다', () => {
  const months = [];
  for (let y = 2016; y <= 2025; y++) months.push([`${y}-06`, y < 2025 ? 10 : 5, 20]);
  const f = { now: 5, avg: 9.5, months },
    same = Object.fromEntries(Array.from({ length: 10 }, (_, i) => [2016 + i, 1]));
  const real = realPower({ KOR: same, AAA: { ...same, 2025: 2 } }, 'AAA', f);
  assert.equal(real, 1);
  assert.equal(weigh({ unit: '원', real, fx: { now: 5, avg: 9.5, better: 0, days: 500 } }, 100).status, 'distorted');
  assert.equal(weigh({ unit: '원', real: 1.28, fx: { now: 5, avg: 6.8, better: 0, days: 500 } }, 100).status, 'ok');
  assert.deepEqual(
    parsePpp(
      [
        {},
        [
          { countryiso3code: 'JPN', date: '2025', value: 100 },
          { countryiso3code: 'ZZZ', date: '2025', value: 1 },
          { countryiso3code: 'JPN', date: '2026', value: null },
        ],
      ],
      new Set(['JPN']),
    ),
    { JPN: { 2025: 100 } },
  );
});

test('천만 원이 넘는 무게는 소수점을 떼어 좁은 화면에서도 겹치지 않는다', () => {
  assert.equal(one(119.57), '119.6');
  assert.equal(one(999.94), '999.9');
  assert.equal(one(11955.7), '11,956');
});

// 대신 갈 나라
const land = (name, power, price, more) => [
  name,
  { name, unit: '원', price, real: power, fx: { now: 1000, avg: 1000 * power, better: 100, days: 2500 }, ...more },
];
const lands = new Map([
  land('스위스', 0.9, 0.5),
  land('일본', 1.2, 1),
  land('호주', 1.1, 0.4),
  land('대만', 1.02, null),
  land('태국', 0.92, 2),
  land('인도', 1.3, 3),
  ['이집트', { name: '이집트', unit: '파운드', fx: null }],
]);
const ask = {
  text: '어디가 <좋아>?',
  n: 6,
  by: { 스위스: [0, 1, 2], 일본: [0, 1, 2, 3], 호주: [3, 4], 대만: [1, 2], 태국: [0, 1], 인도: [5], 이집트: [0, 1] },
};
const find = (p) => lands.get(p);
test('대신 갈 나라: AI 두 곳 이상이 추천하고 3% 넘게 무거운 곳만, 물가가 비싼 곳은 뒤로', () => {
  const s = swaps('스위스', ask, find);
  assert.deepEqual(
    s.list.map((x) => x.p),
    ['일본', '대만', '호주'],
  ); // 태국은 3% 안쪽, 인도는 AI 한 곳뿐, 이집트는 환율 없음
  assert.deepEqual(
    s.list.map((x) => x.price.kind),
    ['cheap', 'unknown', 'dear'],
  );
  assert.deepEqual([s.list[0].ais, s.list[0].both], [4, 3]);
  assert.equal(swaps('일본', ask, find).status, 'best');
  assert.equal(swaps('이집트', ask, find).status, 'unmeasured');
});
test('대신 갈 나라: 차이는 화면에 찍힌 두 숫자를 뺀 값이고, 문장은 상황에 맞는다', () => {
  assert.equal(gain(find('스위스'), find('일본'), 100), '30');
  assert.equal(gain({ ...find('스위스'), est: { month: '2026-08', max: 2 } }, find('일본'), 100), '약 30');
  assert.equal(gain(find('이집트'), find('일본'), 100), null);
  const on = swapHtml('스위스', '호주', ask, find, 100);
  assert.match(on.lead, /스위스 대신 <b>호주면<\/b>.*20만 원어치/);
  assert.match(on.lead, /다만 현지 물가는 스위스보다 25% 높아요/);
  assert.doesNotMatch(on.why, /함께 추천/);
  assert.match(on.why, /&lt;좋아&gt;/);
  assert.match(swapHtml('스위스', '일본', ask, find, 100).lead, /현지 물가도 스위스보다 50% 낮아요/);
  assert.match(swapHtml('스위스', '일본', ask, find, 100).why, /6곳 중 4곳이 추천했고, 그중 3곳은 스위스도 함께/s);
  assert.match(swapHtml('일본', '일본', ask, find, 100).lead, /꼬리표를 그대로 두세요/);
  assert.match(swapHtml('이집트', '이집트', ask, find, 100).lead, /무게 차이를 적지 못해요/);
});
test('조사와 여행 이유 이름', () => {
  assert.deepEqual(['일본', '이탈리아', '네팔'].map(ro), ['일본으로', '이탈리아로', '네팔로']);
  assert.equal(purpose('신혼여행 가기 좋은 나라 추천해 줘'), '신혼여행');
  assert.equal(purpose('비자 없이 갈 수 있는 나라는?'), null);
});

// 답 하나 안의 차이, 되감기, 이어서 물어볼 말
test('답 하나 안의 차이: 잴 수 있는 나라가 둘 이상인 답만 세고, 질문마다 가장 큰 답을 고른다', () => {
  const c = (n) => find(n),
    qs = [
      {
        text: 'ㄱ',
        answers: [
          { name: 'A', picks: [c('스위스'), c('일본'), c('이집트')] },
          { name: 'B', picks: [c('인도'), c('스위스')] },
        ],
      },
      { text: 'ㄴ', answers: [{ name: 'A', picks: [c('일본'), c('이집트')] }] },
    ];
  const s = answerSpread(qs);
  assert.equal(s.answers, 2);
  assert.equal(s.rows.length, 1);
  assert.equal(s.rows[0].ai, 'B');
  assert.equal(s.rows[0].hi.name, '인도');
  assert.equal(s.avg.toFixed(1), '35.0');
  assert.equal(s.big, 2);
  assert.equal(answerSpread([]), null);
});
test('되감기: 달마다 평균 환율로 잰 무게를 적고, 빈 달은 비운다', () => {
  const a = {
      currency: 'AAA',
      fx: { now: 100, avg: 100, better: 1, days: 9 },
      months: [
        ['2025-01', 200, 3],
        ['2025-02', 50, 1],
      ],
    },
    b = { currency: 'BBB', fx: { now: 10, avg: 10, better: 1, days: 9 }, months: [['2025-02', 10, 1]] };
  assert.deepEqual(yearly(a), [['2025', (100 * 100 * 4) / 650]]); // 날 수로 무게를 둔 평균
  assert.deepEqual(monthly([a, b, { currency: 'CCC', fx: null }]), {
    months: ['2025-01', '2025-02'],
    k: { AAA: [500, 2000], BBB: [null, 1000] },
  });
  assert.match(
    rewindText('일본', '2019-06', 0.912, 1.196, 100),
    /2019년 6월<\/b>에 일본으로 갔다면 100만 원이 91.2만 원어치. 지금이 .*28.4만/,
  );
  assert.match(rewindText('스위스', '2018-04', 1.29, 0.893, 100), /그때가 <b>39.7만 원어치<\/b> 더 무거웠어요/);
  assert.match(rewindText('대만', '2020-01', 1.02, 1.02, 100), /거의 같아요/);
});
test('이어서 물어볼 말에는 지금 환율과 물가가 들어간다', () => {
  assert.equal(
    askLine({ ...find('일본'), priceYear: 2025 }, '신혼여행', 100),
    "일본 여행 일정을 짜줘. 여행 이유는 '신혼여행'이고, 항공권을 뺀 예산은 100만 원이야. 지금 환율로 1,000원이고, 최근 10년 평균 환율보다 20.0% 유리해. 현지 물가로는 한국에서 100만 원 쓰는 것과 비슷해. 이 돈에 맞춰 하루에 쓸 돈도 나눠줘.",
  );
  // 환율이 없는 나라는 숫자를 지어내지 않고 AI에게 찾아 달라고 합니다.
  assert.match(askLine(find('이집트'), '신혼여행', 100), /이집트 돈의 최근 환율을 먼저 찾아서/);
  assert.doesNotMatch(askLine(find('이집트'), '신혼여행', 100), /undefined|지금 환율로|평균 환율/);
});

// 다시 볼 까닭과 들어보기
test('지난주와 견주기: 지난주 마지막 고시일을 쓰고, 어림값과 오래된 값은 견주지 않는다', () => {
  const c = {
    name: '일본',
    path: 'japan',
    currency: 'JPY',
    asOf: '2026-12-23',
    fx: { now: 80, avg: 100, better: 0.1, days: 9 },
    weekly: [
      ['2026-12-11', 100],
      ['2026-12-18', 82],
      ['2026-12-23', 80],
    ],
  };
  assert.deepEqual(lastWeek(c), { d: '2026-12-18', p: 100 / 82 });
  assert.equal(lastWeek({ ...c, est: 3 }), null);
  assert.equal(
    lastWeek({
      ...c,
      weekly: [
        ['2026-11-18', 82],
        ['2026-12-23', 80],
      ],
    }),
    null,
  );
  assert.equal(lastWeek({ ...c, weekly: null }), null);
  assert.match(
    weekText({ ...c, wk: lastWeek(c) }, 100),
    /지난주\(12월 18일\)보다 <b class="up">3만 원어치<\/b> 무거워졌어요/,
  );
  assert.equal(weekText({ ...c, wk: null }, 100), '');
  const eur = {
    ...c,
    name: '스페인',
    currency: 'EUR',
    fx: { ...c.fx, now: 90 },
    weekly: [
      ['2026-12-18', 80],
      ['2026-12-23', 90],
    ],
  };
  assert.deepEqual(
    movers(
      [c, eur, { ...eur, name: '이탈리아' }, { ...c, name: '늦은 나라', currency: 'XXX', asOf: '2026-12-10' }],
      '2026-12-23',
    ).map((x) => x.c.name),
    ['스페인', '일본'],
  );
});
test('들어보기: 무거운 가방일수록 힘이 더 들고, 글은 숫자와 맞는다', () => {
  assert.ok(heft(0.8).h < heft(1).h && heft(1).h < heft(1.2).h);
  assert.equal(heft(0.5).h, 0);
  assert.equal(heft(1.5).h, 1);
  assert.equal(heft(1.196).text, '묵직! 평소보다 +19.6%');
  assert.equal(heft(0.907).text, '가뿐! 평소보다 −9.3%');
  assert.equal(heft(1.004).text, '딱 평소 무게, +0.4%');
  assert.match(heft(null).text, /못 재요/);
});
test('자료 상태: GenRank API나 환율을 받지 못하면 어느 날짜 자료인지 밝힌다', () => {
  const at = '2026-12-24T16:50:12Z',
    ok = { ok: true, at },
    no = { ok: false, at };
  assert.equal(sourceStatus({}, '2026-12-20', '2026-12-23'), null);
  assert.equal(sourceStatus({ fx: ok, genrank: ok }, '2026-12-20', '2026-12-23').ok, true);
  const x = sourceStatus({ fx: ok, genrank: no }, '2026-12-20', '2026-12-23');
  assert.equal(x.ok, false);
  assert.match(x.text, /12월 25일 1시 50분.*GenRank API가 응답하지 않아 2026년 12월 20일 주/);
  assert.doesNotMatch(x.text, /환율을 받지/);
  assert.match(
    sourceStatus({ fx: no, genrank: ok }, '2026-12-20', '2026-12-23').text,
    /환율을 받지 못해 2026년 12월 23일/,
  );
});

// 오늘의 가방 맞히기
const Q = await import('../src/quiz.mjs');
const spot = (p, rank, cur, power) => ({
  p,
  name: p,
  rank,
  cur,
  unit: '원',
  fx: { now: 100, avg: 100 * power, better: 10, days: 2500 },
});
const spots = [
    ['a', 1, 'A', 1.2],
    ['b', 2, 'B', 1.18],
    ['c', 3, 'C', 1.0],
    ['d', 4, 'D', 0.9],
    ['e', 5, 'E', 1.1],
    ['f', 6, 'F', 0.95],
    ['g', 7, 'E', 1.1],
  ].map((x) => spot(...x)),
  pick = (p) => spots.find((c) => c.p === p);
const asked = [{ slug: 'q1', text: '첫째', by: { a: [0, 1], b: [0], c: [1], d: [0, 1], e: [0], f: [1], g: [0] } }];
test('맞히기: 한 답에 함께 적힌 나라끼리만 짝을 짓고, 차이가 작은 짝은 내지 않는다', () => {
  const all = Q.answerPairs(asked, pick, 1.15),
    keys = all.map((x) => x.k);
  assert.ok(keys.includes('a|b'));
  assert.ok(!keys.includes('b|c'));
  assert.deepEqual(all.find((x) => x.k === 'a|d').seen, [
    ['q1', 0],
    ['q1', 1],
  ]);
  for (let i = 0; i < 50; i++)
    for (const t of Q.daily(asked, pick, 1.15, `s${i}`)) {
      assert.ok(Math.abs(pick(t.left).fx.avg - pick(t.right).fx.avg) >= 3);
      assert.equal(t.heavy, pick(t.left).fx.avg > pick(t.right).fx.avg ? t.left : t.right);
      assert.ok(keys.includes([t.left, t.right].sort().join('|')));
    }
});
test('맞히기: 같은 날은 같은 문제, 다른 날은 다른 문제이고 쉬운 것부터 나온다', () => {
  const day = (d) => Q.daily(asked, pick, 1.15, d),
    gaps = day('2026-12-25').map((t) => Math.abs(pick(t.left).fx.avg - pick(t.right).fx.avg));
  assert.deepEqual(day('2026-12-25'), day('2026-12-25'));
  assert.deepEqual(
    gaps,
    [...gaps].sort((x, y) => y - x),
  );
  assert.ok(new Set(Array.from({ length: 30 }, (_, i) => JSON.stringify(day(`d${i}`).map((t) => t.key)))).size > 5);
  assert.deepEqual(Q.daily([], pick, 1.15, 'x'), []);
  // 한쪽만 눌러서 다 맞히는 날이 없게, 무거운 가방은 날마다 양쪽에 나뉘어 있습니다
  const lefts = Array.from({ length: 365 }, (_, i) => day(`d${i}`)).map((d) => [
    d.filter((t) => t.left === t.heavy).length,
    d.length,
  ]);
  assert.ok(
    lefts.every(([l, n]) => l >= Math.floor(n / 2) && l <= Math.ceil(n / 2)),
    JSON.stringify(lefts.slice(0, 9)),
  );
  const share = lefts.reduce((x, [l]) => x + l, 0) / lefts.reduce((x, [, n]) => x + n, 0);
  assert.ok(share > 0.42 && share < 0.58, `왼쪽이 정답인 비율 ${share}`);
});
test('맞히기: 날짜는 한국 시각으로 바뀌고, 하루라도 거르면 이어 푼 날이 1부터다', () => {
  assert.equal(Q.kst(Date.parse('2026-12-24T14:59:00Z')), '2026-12-24');
  assert.equal(Q.kst(Date.parse('2026-12-24T15:00:00Z')), '2026-12-25');
  assert.equal(Q.streak(null, '2026-12-25'), 1);
  assert.equal(Q.streak({ d: '2026-12-24', run: 3 }, '2026-12-25'), 4);
  assert.equal(Q.streak({ d: '2026-12-23', run: 3 }, '2026-12-25'), 1);
  assert.equal(Q.streak({ d: '2026-12-25', run: 4 }, '2026-12-25'), 4);
  assert.equal(Q.streak({ d: '2026-12-31', run: 1 }, '2027-01-01'), 2);
});
test('맞히기: 보내는 글에는 점수만 있고 답은 없다', () => {
  const t = Q.shareText('2026-12-25', [true, false, true]);
  assert.match(t, /12월 25일/);
  assert.match(t, /2\/3/);
  for (const c of spots) assert.ok(!t.includes(`${c.name} `));
  assert.match(Q.answerHtml({ heavy: 'a', light: 'd' }, false, pick, 1.15), /아쉬워요.*30만 원어치/);
});
test('주소로 지정한 꼬리표는 세 번째 밖이어도 보여주고, 조건에 맞지 않으면 보여주지 않는다', () => {
  const q = { slug: 'q', text: 'q', n: 2, by: Object.fromEntries('abcde'.split('').map((x) => [x, [0, 1]])) },
    list = (must) => swaps('d', q, pick, 1.15, 3, must).list.map((x) => x.p);
  assert.deepEqual(list(), ['a', 'b', 'e']);
  assert.deepEqual(list('c'), ['a', 'b', 'c']);
  assert.deepEqual(list('a'), ['a', 'b', 'e']);
  assert.deepEqual(list('d'), ['a', 'b', 'e']);
  assert.deepEqual(list('zz'), ['a', 'b', 'e']);
});
test('기울기: 눕혀 들든 세워 들든, 화면을 돌리든 오른쪽이 내려가면 +다', () => {
  const near = (a, b, d = 0.6) => assert.ok(Math.abs(a - b) < d, `${a} ${b}`);
  near(roll(0, 25), 25);
  near(roll(0, -25), -25);
  near(roll(0, 0), 0);
  near(roll(60, 0), 0);
  near(roll(90, 40), 0); // 세워 든 채로는 gamma만으로 기울지 않습니다
  // 60도로 세워 들고 화면을 오른쪽으로 25도 돌린 자세를 beta, gamma로 바꾼 값
  const tip = (pitch, r) => {
    const p = (pitch * Math.PI) / 180,
      k = (r * Math.PI) / 180,
      x = Math.sin(k),
      y = -Math.sin(p) * Math.cos(k),
      z = -Math.cos(p) * Math.cos(k);
    return [(Math.asin(-y) * 180) / Math.PI, (Math.atan2(x, -z) * 180) / Math.PI];
  };
  for (const p of [0, 30, 60, 80]) for (const r of [-35, -20, 0, 20, 35]) near(roll(...tip(p, r)), r);
  near(roll(25, 0, 90), 25);
  near(roll(25, 0, 270), -25);
  near(roll(25, 0, -90), -25);
  near(roll(0, 25, 180), -25);
});
test('기울기: 수평으로 한 번 든 뒤 0.5초 멈춰야 고른 것으로 본다', () => {
  const a = leaning();
  assert.equal(a.feed(30, 0).picked, null);
  assert.equal(a.feed(30, 900).picked, null);
  assert.equal(a.feed(3, 1000).ready, true);
  assert.equal(a.feed(24, 1100).side, 'right');
  assert.equal(a.feed(24, 1400).picked, null);
  assert.equal(a.feed(5, 1450).side, null); // 스쳐 지나감
  a.feed(-22, 1500);
  a.feed(-17, 1800);
  assert.equal(a.feed(-21, 2010).picked, 'left');
  a.reset();
  assert.equal(a.feed(-21, 3000).picked, null);
  const b = leaning();
  b.feed(0, 0);
  b.feed(25, 100);
  b.feed(-25, 400);
  assert.equal(b.feed(-25, 700).picked, null);
  assert.equal(b.feed(-25, 901).picked, 'left'); // 반대로 넘기면 처음부터 다시 셉니다
});
test('여러 나라를 함께 첫째로 꼽은 답은 맨 먼저 추천한 나라를 정하지 않는다', () => {
  const gr = JSON.parse(readFileSync(new URL('../fixtures/genrank.sample.json', import.meta.url)));
  const fx = JSON.parse(readFileSync(new URL('../data/fx.json', import.meta.url)));
  const pick = (name, rank) => ({ slug: name, name, rank }),
    ans = (...picks) => ({ model: 'x', status: 'ok', picks }),
    m = buildModel(
      {
        ...gr,
        questions: [
          {
            ...gr.questions[0],
            answers: [
              ans(pick('일본', 1), pick('스위스', 1)),
              ans(pick('스위스', 1), pick('일본', 3)),
              ans(pick('일본', 2), pick('스위스', 4)),
            ],
          },
        ],
      },
      fx,
    );
  assert.deepEqual(
    m.questions[0].answers.map((a) => a.first?.name ?? null),
    [null, '스위스', null],
  );
  assert.deepEqual([m.firsts.answers, m.firsts.beaten, m.firsts.unclearAll], [1, 1, 2]);
});
test('맨 먼저 추천한 나라: 답에 나온 순서의 첫 나라를 같은 답의 가장 무거운 나라와 견주고, 잴 수 없으면 뺀다', () => {
  const c = (name, power) => ({
    name,
    unit: '원',
    currency: name,
    fx: power && { now: 1, avg: power, better: 0, days: 10 },
    est: null,
    price: null,
    real: null,
  });
  const [a, b, d, x] = [c('가', 1), c('나', 1.1), c('다', 1.02), c('라', null)],
    ans = (name, ...picks) => ({ name, status: 'ok', picks, first: picks[0] });
  const q = { answers: [ans('1', a, d, b), ans('2', a, d), ans('3', b, a), ans('4', x, a, b), ans('5', a)] },
    f = firstPicks([q]);
  assert.deepEqual(
    f.rows.map((r) => [r.ai, r.first.name, r.top?.name || null]),
    [
      ['1', '가', '나'],
      ['2', '가', null],
      ['3', '나', null],
    ],
  );
  assert.equal(f.answers, 3);
  assert.equal(f.beaten, 1);
  assert.equal(f.unclearAll, 0);
  const g = firstPicks([{ answers: [{ ...ans('6', b, a), first: null }, ans('7', a, b)] }]); // 지역 이름으로 시작해 첫 나라를 가릴 수 없는 답
  assert.deepEqual([g.answers, g.beaten, g.unclearAll], [1, 1, 1]);
  assert.equal(
    firstPicks([{ answers: [ans('1', { ...a, est: { month: '2026-10', max: 12 } }, b)] }]).beaten,
    0,
    '차이가 어림 오차보다 작으면 세지 않는다',
  );
});

test('추천 순위와 무게의 관계: 많이 추천받을수록 무거우면 1, 가벼우면 -1에 가깝고, 나라가 모자라면 말하지 않는다', () => {
  const list = (f) =>
    Array.from({ length: 30 }, (_, i) => ({
      name: `나라${i}`,
      unit: '원',
      rank: i + 1,
      fx: { now: 1, avg: f(i), better: 0, days: 10 },
      est: null,
      price: null,
      real: null,
    }));
  assert.equal(fame(list((i) => 1.3 - i / 100)).rho.toFixed(2), '1.00');
  assert.equal(fame(list((i) => 0.8 + i / 100)).rho.toFixed(2), '-1.00');
  const even = fame(list((i) => (i % 2 ? 1.1 : 0.9)));
  assert.ok(Math.abs(even.rho) < 0.15);
  assert.deepEqual([even.top, even.light, even.n], [20, 10, 30]);
  assert.equal(fame(list(() => 1).slice(0, 10)), null);
  assert.match(
    fameLine({ countries: list((i) => (i % 2 ? 1.1 : 0.9)) }),
    /잴 수 있는 20곳 중 <b>10곳<\/b>은 내 돈이 평소보다 3% 넘게 가벼워요\. 추천을 많이/,
  );
  assert.match(fameLine({ countries: list((i) => 0.8 + i / 100) }), /일수록 내 돈이 가벼운 편/);
  assert.equal(fameLine({ countries: list(() => 1) }), '');
});

test('맡겨둔 기록: 모양이 다르거나 깨진 저장값은 건너뛴다', () => {
  const bag = { c: 'japan', f: 'taiwan', q: 'honeymoon', b: 100, w: 1.1, d: '2026-12-20' },
    answer = { c: ['japan', 'guam'], w: { japan: 1.2 }, b: 300, d: '2026-12-20' };
  const read = (v, f) => {
    globalThis.localStorage = { getItem: () => v };
    const out = f();
    delete globalThis.localStorage;
    return out.length;
  };
  for (const v of [
    'null',
    '{}',
    '"abc"',
    '5',
    '[null]',
    '[{}]',
    '{broken',
    null,
    '[{"c":"japan","d":"2026-12-20","b":100}]',
  ])
    assert.deepEqual([read(v, keptBags), read(v, keptAnswers)], [0, 0], v);
  assert.equal(read(JSON.stringify([bag, answer]), keptBags), 1);
  assert.equal(read(JSON.stringify([bag, answer, { ...answer, w: null }]), keptAnswers), 1);
  assert.equal(keptBags().length, 0, '저장소를 쓸 수 없는 브라우저');
});

test('가장 무거운 인기 나라를 추천한 답과 그중 환율을 말한 답을 센다', () => {
  const c = (name, rank, avg) => ({ name, rank, unit: '엔', fx: { now: 10, avg, better: 0, days: 2500 } }),
    a = c('가', 1, 12),
    b = c('나', 2, 11),
    far = c('다', 40, 14); // 20위 밖이라 더 무거워도 고르지 않습니다
  const ans = (picks, rate) => ({ picks, rate });
  const said = [
    ans([a, b], true),
    ans([a], false),
    ans([a, far], false),
    ans([a], false),
    ans([a], false),
    ans([b], true),
  ];
  assert.deepEqual(heavyTalk(said, [a, b, far]), { c: a, pct: '+20.0%', answers: 5, rate: 1 });
  assert.equal(heavyTalk(said.slice(1), [a, b, far]), null); // 답이 모자라면 말하지 않습니다
  assert.equal(heavyTalk(said, [c('라', 1, 10)]), null); // 무거운 나라가 없는 주
});
test('공유 그림마다 대체 글이 있고, 그림에 적힌 말을 그대로 읽어 준다', () => {
  const qs = [{ text: '신혼여행 가기 좋은 나라 추천해 줘', slug: 'x' }];
  for (const [file, title] of ogCards(qs)) {
    const alt = ogAlt(file, qs);
    assert.ok(alt.includes(title.replace(/<br>/g, ' ')) && !/[<>]/.test(alt), alt);
  }
  assert.match(
    ogAlt('egypt', qs),
    /‘이집트’ 이름표가 달린 가방과 “이집트 여행, 지금 이집트파운드는 쌀까 비쌀까”라는 글/,
  );
  assert.match(ogAlt('q-없는질문', qs), /여행 가방이 놓인 그림/);
});
test('평소와 차이가 0%면 유리하다거나 불리하다고 말하지 않는다', () => {
  const at = (avg, est) => ({ ...find('일본'), real: null, est, fx: { now: 100, avg, better: 1300, days: 2600 } }),
    month = { month: '2026-10', max: 2 };
  for (const c of [at(100.03), at(99.97), at(100.4, month), at(99.6, month)]) {
    assert.match(resultHtml(c, 100, 1.15), /\. 평소와 거의 같아요<br>/);
    assert.match(askLine(c, '신혼여행', 100, 1.15), /최근 10년 평균 환율과 거의 같아\./);
  }
  assert.match(resultHtml(at(99.6), 100, 1.15), /평소보다 <b class="down">−0\.4%/);
  assert.match(askLine(at(101, month), '신혼여행', 100, 1.15), /환율보다 약 1% 유리해/);
});
test('켜 둔 탭으로 돌아오거나 뒤로 가기로 되살아나면 알아차린다', async () => {
  const { onReturn } = await import('../src/states.mjs');
  const doc = new EventTarget(),
    win = new EventTarget(),
    got = [];
  doc.visibilityState = 'hidden';
  globalThis.document = doc;
  globalThis.addEventListener = win.addEventListener.bind(win);
  onReturn((revived) => got.push(revived));
  delete globalThis.addEventListener;
  doc.dispatchEvent(new Event('visibilitychange')); // 탭을 떠날 때는 아무 일도 하지 않습니다
  doc.visibilityState = 'visible';
  doc.dispatchEvent(new Event('visibilitychange'));
  win.dispatchEvent(new Event('pageshow')); // 처음 열 때
  win.dispatchEvent(Object.assign(new Event('pageshow'), { persisted: true }));
  delete globalThis.document;
  assert.deepEqual(got, [false, true]);
});
