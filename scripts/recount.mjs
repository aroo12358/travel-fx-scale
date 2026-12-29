// 만들어진 페이지(dist/)에 적힌 숫자를 원자료(data/)에서 따로 다시 계산해 대조합니다. 쓰는 법: npm run build && npm run recount
// 화면을 만드는 계산(src/model.mjs, src/shared.mjs, src/quiz.mjs)은 일부러 쓰지 않습니다. 나라 이름표만 함께 씁니다.
import { readFileSync, readdirSync } from 'node:fs';
import { countries, findCountry } from '../src/countries.mjs';

const root = new URL('../', import.meta.url),
  read = (p) => readFileSync(new URL(p, root), 'utf8'),
  fx = JSON.parse(read('data/fx.json')),
  gr = JSON.parse(read('data/genrank.json'));
const wrong = [];
let checked = 0,
  where = '';
const check = (ok, what) => {
  checked++;
  if (!ok) wrong.push(`${where}: ${what}`);
};
/** 화면에 보이는 글만 남깁니다. */
const plain = (html) =>
  html
    .replace(/<(script|style|svg|noscript)\b[\s\S]*?<\/\1>/g, '')
    .replace(/<br>|<\/(h\d|p|li|tr|td|th|div|summary|small|b|span|option|a)>/g, ' ')
    .replace(/<[^>]+>/g, '')
    .replace(/&#39;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ');
const page = (p) => {
  where = p;
  const html = read(`dist/${p}`);
  return { html, text: plain(html), h1: plain(html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/)?.[1] || '').trim() };
};
const num = (s) => Number(s.replace(/,/g, '').replace('−', '-').replace('약 ', '').replace('+', ''));
/** 화면의 숫자(적힌 자릿수까지)와 계산한 값이 같은지 봅니다. */
const same = (shown, real, what) => {
  const digits = shown.split('.')[1]?.length || 0;
  check(
    Math.abs(num(shown) - real) <= 0.5 / 10 ** digits + 1e-6,
    `${what} 화면 ${shown}, 계산 ${real.toFixed(digits + 2)}`,
  );
};

// 1. 나라마다: 무게, 평소와의 차이, 받는 돈, 유리했던 날, 물가, 순위, AI별 횟수
const power = new Map(), // 환율로 잴 수 있는 나라의 무게(평소 = 1)
  rough = new Map(); // 어림한 환율의 최대 오차(%)
const entity = new Map();
for (const e of gr.entities) {
  const c = findCountry(e.name);
  if (c && !(entity.get(c.name)?.rank < e.rank)) entity.set(c.name, e);
}
for (const c of countries) {
  const { html, text, h1 } = page(`country/${c.path}/index.html`),
    f = fx.currencies[c.currency];
  if (!f || h1.includes('환율만으로')) {
    check(!/만 원어치/.test(h1), '잴 수 없는 나라의 제목에 무게가 있음');
    continue;
  }
  const x = f.avg / f.now;
  power.set(c.name, x);
  if (f.est) rough.set(c.name, f.est.max);
  check(
    Math.min(Math.abs(x - 1.03), Math.abs(x - 0.97)) < 1e-6 || // 딱 경계면 어느 쪽이든 맞습니다
      (x > 1.03 ? h1.includes('무거워요') : x < 0.97 ? h1.includes('가벼워요') : /평소|비슷/.test(h1)),
    `제목 "${h1}", 계산 ${x.toFixed(3)}`,
  );
  const find = (re, real, what) => {
    const m = text.match(re);
    if (m) same(m[1], real, what);
    return m;
  };
  check(find(/(?:약 )?([\d.,]+)만 원어치/, 100 * x, '무게'), '무게가 없음');
  if (text.includes('평소와 거의 같아요'))
    check(Math.abs(x - 1) < (f.est ? 0.0051 : 0.00051), '평소와 다른데 같다고 적음');
  else check(find(/평소보다 ((?:약 )?[+−]?[\d.]+)%/, 100 * (x - 1), '평소와의 차이'), '평소와의 차이가 없음');
  find(/최근 10년 중 (\d+)%의 날보다 유리해요/, 100 * (1 - f.better / f.days), '유리한 날');
  find(/최근 10년 중 (\d+)%의 날이 지금보다 유리했어요/, (100 * f.better) / f.days, '유리했던 날');
  for (const [, y, shown] of html.matchAll(/<tr><td>(\d{4})<\/td><td>([\d.]+)만 원어치/g)) {
    const mine = f.months.filter(([m]) => m.startsWith(y)),
      days = mine.reduce((s, [, , n]) => s + n, 0);
    same(shown, (100 * f.avg * days) / mine.reduce((s, [, v, n]) => s + v * n, 0), `${y}년 평균`);
  }
  if (f.yearAgo) find(/1년 전 같은 날에는 100만 원이 (?:약 )?([\d.]+)만/, (100 * f.avg) / f.yearAgo, '1년 전');
  const money = text.match(/100만 원이면 (?:약 )?([\d,.]*\d)(만)?/);
  if (money) check(Math.abs((num(money[1]) * (money[2] ? 1e4 : 1) * f.now) / 1e6 - 1) < 0.006, `받는 돈 ${money[0]}`);
  const price = text.match(/한국에서 ([\d.]+)만 원 ?쓰는 것과 비슷해요\. (\d{4})년/);
  if (price) same(price[1], ((100 / f.now) * fx.ppp.KOR[price[2]]) / fx.ppp[c.iso3][price[2]], '물가');
  const e = entity.get(c.name);
  if (!e?.rank) continue;
  check(text.includes(`AI 추천 ${e.rank}위`), `추천 ${e.rank}위`);
  const up = e.previousRank && e.previousRank - e.rank;
  if (up)
    check(
      text.includes(`지난주보다 ${Math.abs(up)}계단 ${up > 0 ? '위' : '아래'}`),
      `순위 ${e.previousRank} → ${e.rank}`,
    );
  for (const k of e.cells)
    if (k.trials) {
      const ai = gr.models.find((m) => m.id === k.model).name;
      check(text.includes(`${ai} ${k.trials}번 중 ${k.mentions}번`), `${ai} ${k.mentions}/${k.trials}`);
    }
}

// 2. 답마다: 가장 무거운 나라와 가벼운 나라, 맨 먼저 추천한 나라, 나란히 나온 짝
const answers = gr.questions.flatMap((q) =>
  q.answers.map((a) => {
    const picks = [...a.picks]
      .sort((x, y) => x.rank - y.rank)
      .map((p) => ({ rank: p.rank, name: findCountry(p.name)?.name }));
    return {
      q,
      ai: gr.models.find((m) => m.id === a.model).name,
      picks,
      rate: a.status === 'ok' && a.rate,
      known: [...new Set(picks.map((p) => p.name).filter(Boolean))],
    };
  }),
);
const spread = [],
  firsts = [],
  pairs = new Map();
for (const a of answers) {
  const ok = a.known.filter((n) => power.has(n)).sort((x, y) => power.get(y) - power.get(x));
  if (ok.length < 2) continue;
  spread.push({ ...a, gap: 100 * (power.get(ok[0]) - power.get(ok.at(-1))) });
  ok.forEach((x, i) =>
    ok.slice(i + 1).forEach((y) => pairs.set([x, y].sort().join(), 100 * (power.get(x) - power.get(y)))),
  );
  const first = a.picks[0];
  if (first.rank !== 1 || a.picks[1]?.rank === 1 || !power.has(first.name)) continue; // 공동 1번이면 첫 나라를 가릴 수 없음
  const over = 100 * (power.get(ok[0]) / power.get(first.name) - 1),
    error = (rough.get(ok[0]) || 0) + (rough.get(first.name) || 0);
  firsts.push({ ...a, first: first.name, top: ok[0], heavier: over > Math.max(3, error) });
}

// 3. 질문 페이지 일곱 쪽
const key = new Map(); // 질문 → 주소에 쓰는 이름
for (const dir of readdirSync(new URL('dist/question/', root), { withFileTypes: true })) {
  if (!dir.isDirectory()) continue;
  const { html, text, h1 } = page(`question/${dir.name}/index.html`),
    q = gr.questions.find((x) => x.text === h1);
  if (!q) continue; // 옛 주소에서 새 주소로 이어 주는 쪽
  key.set(q, dir.name);
  const mine = answers.filter((a) => a.q === q && a.picks.length),
    by = new Map();
  for (const a of mine) for (const n of a.known) by.set(n, [...(by.get(n) || []), a.ai]);
  check(text.includes(`AI ${mine.length}곳이 추천한 나라 ${by.size}곳`), `AI ${mine.length}곳, 나라 ${by.size}곳`);
  const rows = [
    ...(html.match(/<ul class="cells picks">[\s\S]*?<\/ul>/)?.[0] || '').matchAll(/<li>[\s\S]*?<\/li>/g),
  ].map((m) => plain(m[0]).trim());
  const most = Math.max(...[...by.values()].map((x) => x.length)),
    said = text.match(/가장 많은 AI가 고른 곳은 (.*?)이에요/)?.[1] || '';
  for (const [n, ais] of by) {
    check(
      said.split('(')[0].split(', ').includes(n) === (ais.length === most),
      `${n}: 가장 많은 AI(${most}곳)가 고른 곳`,
    );
    const row = rows.find((r) => r.startsWith(`${n} AI `)) || '';
    check(
      row.includes(ais.length === mine.length ? `AI ${ais.length}곳 모두 추천` : `AI ${ais.length}곳 추천: `) &&
        (ais.length === mine.length || ais.every((a) => row.includes(a))),
      `${n}: 추천한 AI ${ais.length}곳, 화면 "${row}"`,
    );
  }
  const heavy = [...by.keys()].filter((n) => power.has(n)).sort((a, b) => power.get(b) - power.get(a))[0];
  check(new RegExp(`내 돈이 가장 무거운 곳은 ${heavy} ?,`).test(text), `가장 무거운 곳 ${heavy}`);
  const f = firsts.filter((a) => a.q === q),
    k = f.filter((a) => a.heavier);
  if (k.length && f.length > 1) {
    const m = text.match(/답 (\d+)개 (?:중 (\d+)개는|모두) 더 무거운/);
    check(
      m && Number(m[1]) === f.length && Number(m[2] || m[1]) === k.length,
      `맨 먼저 추천한 나라: 견준 답 ${f.length}개 중 ${k.length}개, 화면 "${m?.[0]}"`,
    );
  }
  for (const a of k)
    check(
      new RegExp(`${a.ai.replace(/[.()]/g, '\\$&')} ${a.first} .{0,16}만 ${a.top} `).test(text),
      `${a.ai}: ${a.first} → ${a.top}`,
    );
}

// 4. 대신 갈 나라: 같은 질문에서 AI 두 곳 이상이 추천했고, 3% 넘게 무겁고, 물가가 10% 넘게 비싸지 않은 나라부터 무거운 순서로 셋
const level = (from, to) => {
  // 가려던 나라의 물가를 1로 본 물가. 같은 해의 구매력평가를 지금 환율로 견줍니다.
  const cost = (n) => {
    const c = countries.find((x) => x.name === n),
      p = fx.ppp[c.iso3],
      year =
        p &&
        Object.keys(p)
          .filter((y) => p[y] && fx.ppp.KOR[y])
          .sort()
          .at(-1);
    return year && new Date().getUTCFullYear() - year <= 3
      ? (p[year] * fx.currencies[c.currency].now) / fx.ppp.KOR[year]
      : null;
  };
  const [a, b] = [cost(from), cost(to)];
  return a && b ? b / a : null;
};
const priceWords = (x) =>
  x === null
    ? '물가 자료 없음'
    : x >= 2
      ? `물가 ${Math.round(x * 10) / 10}배`
      : x > 1.1
        ? `물가 ${Math.round(100 * (x - 1))}% 높음`
        : x < 0.9
          ? `물가 ${Math.round(100 * (1 - x))}% 낮음`
          : '물가 비슷';
/** 화면에 찍힌 두 숫자의 차이. 어림한 나라가 끼면 만 원 단위로 셉니다. */
const plus = (from, to) => {
  const about = rough.has(from) || rough.has(to),
    r = (n) => (about ? Math.round(100 * power.get(n)) : Math.round(1000 * power.get(n)) / 10),
    d = Math.round((r(to) - r(from)) * 10) / 10;
  return `${about ? '약 ' : ''}+${d}만`;
};
const chosen = (q, from) => {
  const by = new Map();
  for (const a of answers.filter((x) => x.q === q)) for (const n of a.known) by.set(n, (by.get(n) || 0) + 1);
  if (!by.has(from)) return null;
  const last = (x) => (x === null ? 1 : x > 1.1 ? 2 : 0);
  return [...by]
    .filter(([n, k]) => n !== from && k >= 2 && power.has(n) && power.get(n) / power.get(from) > 1.03)
    .map(([n]) => ({ n, x: level(from, n) }))
    .sort((a, b) => last(a.x) - last(b.x) || power.get(b.n) - power.get(a.n))
    .slice(0, 3);
};
const labels = new Map(
  [...read('dist/index.html').matchAll(/<option value="([a-z-]+)"[^>]*>([^<]+)</g)].map((m) => [m[1], m[2]]),
);
for (const c of countries) {
  if (!power.has(c.name)) continue;
  const { html } = page(`country/${c.path}/index.html`),
    part = html.match(/<h2>[^<]*대신<br>내 돈이 더 무거운 나라[\s\S]*?<\/section>/)?.[0] || '';
  if (html.includes('무거운 가방은 없어요'))
    check(
      [...power.values()].every((x) => x <= power.get(c.name) * 1.03),
      '더 무거운 나라가 있는데 없다고 적음',
    );
  for (const q of gr.questions) {
    const want = chosen(q, c.name);
    if (!want) continue;
    const label = labels.get(key.get(q)),
      row = [...part.matchAll(/<li>[\s\S]*?<\/li>/g)].map((m) => m[0]).find((h) => h.includes(`>${label}</a>`));
    const shown = [...(row || '').matchAll(/<span><b>(.*?)<\/b> <i[^>]*>(.*?)<\/i> <small>(.*?)<\/small>/g)]
        .map((m) => m.slice(1).join(' '))
        .join(', '),
      real = want.map(({ n, x }) => `${n} ${plus(c.name, n)} ${priceWords(x)}`).join(', ');
    check(shown === real, `${label}: 화면 "${shown}", 계산 "${real}"`);
    if (!want.length && html.includes('바꿔 달 곳이 없는'))
      check(new RegExp(`바꿔 달 곳이 없는 여행: .*?>${label}<`).test(html), `${label}: 바꿔 달 곳이 없음`);
    for (const { n } of want) {
      const error = (rough.get(n) || 0) + (rough.get(c.name) || 0),
        over = 100 * (power.get(n) / power.get(c.name) - 1);
      if (over <= error) console.log(`어림 오차 안: ${c.name} → ${n} ${over.toFixed(1)}% (오차 ${error}%)`);
    }
  }
}

// 5. 첫 화면과 맞히기의 묶음 숫자
{
  const { html, text } = page('index.html'),
    find = (re, ...real) => {
      const m = text.match(re);
      check(
        m && real.every((v, i) => (Number.isInteger(v) ? num(m[i + 1]) === v : Math.abs(num(m[i + 1]) - v) <= 0.0501)),
        `${re.source} 화면 "${m?.[0]}", 계산 ${real.map((v) => Math.round(v * 100) / 100)}`,
      );
    };
  find(/평균 ([\d.]+)만 원어치 차이/, spread.reduce((s, a) => s + a.gap, 0) / spread.length);
  find(/답 (\d+)개 중 (\d+)개 ?는 어느 나라를/, spread.length, spread.filter((a) => a.gap >= 20).length);
  const lost = firsts.filter((a) => a.heavier).map((a) => 100 * (power.get(a.top) - power.get(a.first)));
  if (lost.length) {
    find(/답 (\d+)개 중 (\d+)개 ?는 맨 먼저/, firsts.length, lost.length);
    find(/두 나라의 차이는 평균 ([\d.]+)만 원어치/, lost.reduce((s, x) => s + x, 0) / lost.length + 1e-9);
  } else check(!text.includes('맨 먼저 추천한 나라보다'), '더 무거운 나라를 뒤에 적은 답이 없는데 있다고 적음');
  find(/환율을 말한 답은 (\d+)개예요/, answers.filter((a) => a.rate).length);
  const said = text.match(
    /평소보다 ([\d.]+)% 무거운 (.+?)[을를] 추천한 답도 (\d+)개인데, 그중 환율을 말한 답은 (\d+)개뿐이에요/,
  );
  if (said) {
    const best = [...entity]
        .filter(([n, e]) => e.rank <= 20 && power.has(n))
        .sort(([a], [b]) => power.get(b) - power.get(a))[0][0],
      his = answers.filter((a) => a.known.includes(best));
    check(
      said[2] === best && num(said[3]) === his.length && num(said[4]) === his.filter((a) => a.rate).length,
      `${best}을(를) 추천한 답 ${his.length}개, 화면 "${said[0]}"`,
    );
    same(said[1], 100 * (power.get(best) - 1), best);
  }
  const top = [...entity].filter(([n, e]) => e.rank <= 20 && power.has(n));
  const light = top.filter(([n]) => power.get(n) < 0.97).length;
  if (light) find(/20위 안에서 잴 수 있는 (\d+)곳 중 (\d+)곳/, top.length, light);
  else check(!/20위 안에서 잴 수 있는/.test(text), '20위 안에 가벼운 나라가 없는데 있다고 적음');
  for (const q of gr.questions) {
    const most = spread.filter((a) => a.q === q).sort((a, b) => b.gap - a.gap)[0];
    if (most) check(text.includes(`${most.ai}의 답`), `차이가 가장 큰 답 ${most.ai}`);
  }
  // 나라 목록. 유로를 쓰는 나라는 한 줄에 모여 있습니다.
  const all = html.slice(html.indexOf('id="countries"'));
  const rows = [...all.matchAll(/<li\b[\s\S]*?<\/li>/g)].map((m) => [m[0], plain(m[0]).trim()]);
  for (const [n, e] of entity) {
    const [li, row] = rows.find(([h]) => h.includes(`>${n}<`)) || [];
    if (!power.has(n)) {
      check(all.includes(`>${n}<`), `목록에 없는 나라: ${n}`); // 잴 수 없는 나라는 목록 아래에 이름만 적습니다.
      continue;
    }
    check(row, `목록에 없는 나라: ${n}`);
    if (!row) continue;
    if (!li.includes('class="euro"')) check(row.includes(`AI 추천 ${e.rank}위`), `${n} ${e.rank}위, 화면 "${row}"`);
    same(row.match(/([\d,.]+)만 원어치/)?.[1] || '0', 100 * power.get(n), `${n} 무게`);
  }
}
{
  const { text } = page('today/index.html'),
    m = text.match(/나라 짝이 (\d+)개 나란히.*?(\d+)개 ?는 100만 원이/);
  check(
    Number(m?.[1]) === pairs.size && Number(m?.[2]) === [...pairs.values()].filter((x) => x >= 3).length,
    `나란히 나온 짝 ${pairs.size}개, 화면 "${m?.[0]}"`,
  );
}

// 6. 모든 쪽에 흩어진 무게와 차이. 화면의 숫자에는 어느 나라의 숫자인지가 주소 이름으로 붙어 있습니다.
{
  const name = new Map(countries.map((c) => [c.path, c.name])),
    all = [
      'index.html',
      ...countries.map((c) => `country/${c.path}/index.html`),
      ...[...key.values()].map((k) => `question/${k}/index.html`),
    ];
  for (const p of all) {
    const { html } = page(p);
    for (const [, a, b, shown] of html.matchAll(/data-gain="([^"|]+)\|([^"]+)"[^>]*>([^<]+)</g))
      check(
        shown === plus(name.get(a), name.get(b)),
        `${a} → ${b} 화면 ${shown}, 계산 ${plus(name.get(a), name.get(b))}`,
      );
    for (const [, a, shown] of html.matchAll(/data-(?:worth|list)="([^"|]+)"[^>]*>([^<]+)</g)) {
      const m = shown.match(/^(?:약 )?([\d,.]+)만/);
      if (m) same(m[1], 100 * power.get(name.get(a)), `${a} 무게`);
      else check(!power.has(name.get(a)), `${a}: 잴 수 있는데 화면은 "${shown}"`);
    }
  }
}

// 7. 되감기. 달별 평균을 모두 모으면 10년 평균이 되어야 하고, 통화마다 121개 달의 무게가 그 평균에서 나와야 합니다.
{
  where = 'assets/history.json';
  const h = JSON.parse(read(`dist/${where}`));
  for (const [code, k] of Object.entries(h.k)) {
    const f = fx.currencies[code],
      of = new Map(f.months.map(([m, v]) => [m, v]));
    const sum = f.months.reduce((s, [, v, n]) => s + v * n, 0);
    check(Math.abs(sum / f.days / f.avg - 1) < 1e-6, `${code}: 달별 평균을 모은 값이 10년 평균과 다름`);
    h.months.forEach((m, i) =>
      check(
        of.has(m) ? Math.abs(k[i] - (1000 * f.avg) / of.get(m)) <= 0.5 + 1e-6 : k[i] === null,
        `${code} ${m}: 화면 ${k[i]}, 계산 ${((1000 * f.avg) / of.get(m)).toFixed(1)}`,
      ),
    );
  }
}

// 8. 같은 답의 10년. 달마다 가장 무거운 나라가 누구였고 몇 번 바뀌었는지, 달별 평균 환율에서 따로 셉니다.
{
  const of = new Map(countries.map((c) => [c.name, c.currency])),
    months = JSON.parse(read('dist/assets/history.json')).months;
  for (const [q, dir] of key) {
    const count = new Map();
    for (const a of answers.filter((x) => x.q === q)) for (const n of a.known) count.set(n, (count.get(n) || 0) + 1);
    const names = [...count].filter(([n, k]) => k > 1 && power.has(n)).map(([n]) => n),
      money = [...new Set(names.map((n) => of.get(n)))],
      worth = (code, m) => {
        const f = fx.currencies[code],
          v = f.months.find(([x]) => x === m)?.[1];
        return v ? Math.round((1000 * f.avg) / v) : -1;
      };
    let last = null,
      changes = 0;
    const reigned = new Map();
    for (const m of months) {
      const all = money.map((code) => [code, worth(code, m)]),
        max = Math.max(...all.map((x) => x[1]));
      const held = all.find(([code]) => code === last)?.[1] || 0;
      if (max > held * 1.03) {
        if (last) changes++;
        last = all.find((x) => x[1] === max)[0];
      }
      reigned.set(last, (reigned.get(last) || 0) + 1);
    }
    for (const p of [`question/${dir}/index.html`]) {
      const { html, text } = page(p),
        rows = [...(html.match(/<ol class="lanes"[^]*?<\/ol>/)?.[0] || '').matchAll(/<li[^]*?<\/li>/g)].map(
          (x) => x[0],
        );
      check(
        text.includes(changes ? `가장 무거운 가방은 ${changes}번 바뀌었어요` : '10년 내내'),
        `바뀐 횟수 ${changes}`,
      );
      check(text.includes(`AI 두 곳 이상이 추천한 ${names.length}곳`), `견준 나라 ${names.length}곳`);
      const end = months.at(-1),
        now = worth(last, end),
        more = money.filter((code) => reigned.has(code) && worth(code, end) > now),
        line = plain(html.match(/<p class="at"[^>]*>([^]*?)<\/p>/)[1]);
      check(line.includes(`${Math.round(now) / 10}만 원어치`), `지금 1위의 무게: 화면 ${line}, 계산 ${now}`);
      check(line.includes('3% 안쪽이라 그대로') === more.length > 0, `더 무거운 나라 ${more}: 화면 ${line}`);
      check(rows.length === reigned.size, `줄 ${rows.length}개, 계산 ${reigned.size}개`);
      for (const r of rows) {
        const name = plain(r.match(/<b>(.*?)<\/b>/)[1]).split(' 외 ')[0],
          code = of.get(name),
          k = r.match(/data-k="([^"]*)"/)[1].split(' ');
        check(
          plain(r).includes(`${months.length}달 중 ${reigned.get(code)}달`),
          `${name}: 가장 무거웠던 달 ${reigned.get(code)}`,
        );
        months.forEach((m, n) =>
          check(Number(k[n] || -1) === worth(code, m), `${name} ${m}: 화면 ${k[n]}, 계산 ${worth(code, m)}`),
        );
      }
    }
  }
}

// 9. 무게를 실은 글자: 첫 화면의 나라들이 그 AI가 답에 적은 순서 그대로인지, 이름 아래 숫자와 색이 맞는지
{
  const { html, text } = page('index.html'),
    part = html.match(/id="spoken"[^]*?<\/section>/)?.[0] || '',
    words = [
      ...part.matchAll(/<b class="hang (\w+)" style="--s:([\d.]+);[^>]*><span>(.*?)<\/span><small>(.*?)만<\/small>/g),
    ];
  const from = answers.find(
    (a) => text.includes(`“${a.q.text}”에 ${a.ai}가 차례로`) && a.known.join() === words.map((x) => plain(x[3])).join(),
  );
  check(from, '글자에 무게를 실은 답을 원자료에서 찾지 못함');
  for (const [, kind, size, name, shown] of words) {
    const x = power.get(plain(name));
    same(shown, 100 * x, `${name} 글자의 무게`);
    check(kind === (x > 1.03 ? 'heavy' : x < 0.97 ? 'light' : 'even'), `${name} 색 ${kind}, 계산 ${x.toFixed(3)}`);
    check(x > 1 === Number(size) > 1 || Math.abs(x - 1) < 0.005, `${name} 크기 ${size}, 계산 ${x.toFixed(3)}`);
  }
}

console.log(
  `${gr.week || gr.window?.to_week} 주, 환율 ${fx.asOf}: 숫자 ${checked}개를 대조해 ${wrong.length}개가 달랐습니다.`,
);
if (wrong.length) {
  console.log(wrong.slice(0, 40).join('\n'));
  process.exitCode = 1;
}
