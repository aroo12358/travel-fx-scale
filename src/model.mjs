// GenRank 조각 + 환율 + 물가 → 화면이 쓰는 모델
import { countries, findCountry } from './countries.mjs';
import { priceRatio, realPower } from './fx.mjs';
import { weigh, swaps } from './shared.mjs';

export function buildModel(gr, fx) {
  const skipped = [];
  const seen = new Set();
  const list = [];
  const slugToPath = new Map();
  const make = (c, e) => {
    const f = fx.currencies[c.currency] || null;
    const price = f ? priceRatio(fx.ppp, c.iso3, f.now) : null;
    return {
      ...c,
      slug: e.slug,
      rank: e.rank,
      previousRank: e.previousRank,
      cells: e.cells,
      fx: f && { now: f.now, avg: f.avg, better: f.better, days: f.days },
      est: f?.est || null,
      asOf: f?.asOf || null,
      source: f?.source || null,
      yearAgo: f?.yearAgo || null,
      weekly: f?.weekly || null,
      months: f?.months || null,
      price: price?.ratio || null,
      real: f ? realPower(fx.ppp, c.iso3, f) : null,
      priceYear: price?.year || null,
    };
  };
  for (const e of gr.entities) {
    const c = findCountry(e.name);
    if (!c) {
      skipped.push(e.name);
      continue;
    }
    slugToPath.set(e.slug, c.path);
    if (seen.has(c.path)) continue; // 같은 나라가 두 이름으로 잡히면 순위가 높은 쪽만 씁니다.
    seen.add(c.path);
    list.push(make(c, e));
  }
  // 이번 주 순위에 없는 나라도 저울에 올릴 수 있게 둡니다. 주가 바뀌어 순위에서 빠져도 그 나라의 주소가 사라지지 않습니다.
  const rest = countries
    .filter((c) => !seen.has(c.path))
    .map((c) => make(c, { slug: null, rank: null, previousRank: null, cells: [] }));
  const ranked = new Map(list.map((c) => [c.path, c])),
    byPath = new Map([...list, ...rest].map((c) => [c.path, c]));
  const place = (pick) => ranked.get(slugToPath.get(pick.slug) || findCountry(pick.name)?.path) || null;

  const questions = gr.questions
    .map((q) => {
      const by = {};
      const answers = q.answers.map((a) => {
        const picks = [],
          ai = gr.models.findIndex((m) => m.id === a.model),
          tops = a.picks.filter((p) => p.rank === 1), // 순번 1번이 도시나 지역이면(발리, 오키나와) 나라 목록에 1번이 없고, 여러 나라를 함께 첫째로 꼽으면 둘 이상입니다.
          head = tops.length === 1 ? tops[0] : null;
        for (const p of a.picks) {
          const c = place(p);
          if (c && !picks.includes(c)) {
            picks.push(c);
            (by[c.path] ||= []).push(ai);
          }
        }
        return { ...a, name: gr.models[ai]?.name || a.model, picks, first: head ? place(head) : null };
      });
      return { ...q, answers, by, n: answers.filter((a) => a.picks.length).length };
    })
    .filter((q) => q.n);
  // 여행 이유로 줄인 이름과 주소를 붙입니다. 처음 보는 질문이거나 이름이 겹치면 질문 문장과 GenRank의 주소를 그대로 씁니다.
  const names = questions.map((q) => purpose(q.text));
  questions.forEach((q, i) => {
    const own = names[i] && names.indexOf(names[i]) === names.lastIndexOf(names[i]);
    q.label = own ? names[i] : q.text;
    q.key = own ? purposeKey(q.text) : q.slug;
  });
  // 점수가 높은 질문부터 짝을 정하고, 이미 나온 나라는 다른 질문에서 되도록 다시 쓰지 않습니다.
  const get = (p) => byPath.get(p),
    used = new Set();
  for (const q of questions) q.pair = bestPair(q, get);
  for (const q of [...questions].sort((a, b) => (b.pair?.score || 0) - (a.pair?.score || 0))) {
    q.pair = bestPair(q, get, used) || q.pair;
    if (q.pair) used.add(q.pair.from);
  }
  const ok = questions.flatMap((q) => q.answers.filter((a) => a.status === 'ok').map((a) => ({ ...a, question: q })));
  const talk = {
    answers: ok.length,
    price: ok.filter((a) => a.price).length,
    rate: ok.filter((a) => a.rate).length,
    quotes: ok.filter((a) => a.quote),
    heavy: heavyTalk(ok, list),
  };
  const spread = answerSpread(questions),
    firsts = firstPicks(questions);
  const start = questions.filter((q) => q.pair).sort((a, b) => b.pair.score - a.pair.score)[0] || null;
  return {
    ...gr,
    countries: list,
    rest,
    byPath,
    questions,
    start,
    spread,
    firsts,
    talk,
    skipped,
    fxAsOf: fx.asOf,
    fxFrom: fx.from,
    pppYear: list.find((c) => c.priceYear)?.priceYear || null,
    known: countries.length,
  };
}

/** 질문을 '여행 이유'로 줄입니다. 처음 보는 질문이면 null을 돌려주고, 화면은 질문 문장을 그대로 씁니다. */
const PURPOSES = [
  [/신혼/, '신혼여행', 'honeymoon'],
  [/부모님|효도/, '부모님과 가는 여행', 'parents'],
  [/첫 해외|처음 가는/, '첫 해외여행', 'first-trip'],
  [/겨울.*따뜻|따뜻.*겨울/, '따뜻한 겨울 여행', 'warm-winter'],
  [/물가|가성비/, '물가 싼 여행', 'budget'],
  [/역사|문화/, '역사와 문화 여행', 'culture'],
  [/혼자/, '혼자 가는 여행', 'solo'],
  [/비행/, '비행시간 짧은 여행', 'short-flight'],
  [/아이/, '아이와 가는 여행', 'kids'],
  [/가장 좋은/, '어디든 좋은 여행', 'best'],
];
export const purpose = (text) => PURPOSES.find(([re]) => re.test(text))?.[1] || null;
/** 주소에 쓰는 짧은 이름. 예: ?for=honeymoon, /question/honeymoon/ */
export const purposeKey = (text) => PURPOSES.find(([re]) => re.test(text))?.[2] || null;

/** 이 질문에서 보여줄 짝 하나. 많은 AI가 추천했는데 바꿨을 때 차이가 큰 나라를 고르고, 물가가 더 높아지는 짝은 뒤로 미룹니다. */
export function bestPair(q, get, skip = new Set()) {
  return (
    Object.entries(q.by)
      .flatMap(([p, ais]) => {
        const s = swaps(p, q, get),
          t = s.list[0];
        if (ais.length < 2 || skip.has(p) || s.status !== 'found') return [];
        return [
          {
            from: p,
            to: t.p,
            score: ais.length * (t.power - weigh(get(p), 1).power) * (t.price.kind === 'dear' ? 0.1 : 1),
          },
        ];
      })
      .sort((a, b) => b.score - a.score)[0] || null
  );
}

/**
 * AI 답 하나에 함께 적힌 나라끼리 100만 원의 무게가 얼마나 다른지 잽니다. 잴 수 있는 나라가 둘 이상인 답만 셉니다.
 * rows는 질문마다 차이가 가장 큰 답 하나씩입니다.
 */
export function answerSpread(questions) {
  const all = questions.flatMap((q) =>
    q.answers.flatMap((a) => {
      const cs = a.picks
        .map((c) => ({ c, power: weigh(c, 1) }))
        .filter((x) => x.power.status === 'ok')
        .map((x) => ({ c: x.c, power: x.power.power }))
        .sort((x, y) => y.power - x.power);
      return cs.length < 2
        ? []
        : [
            {
              q,
              ai: a.name,
              n: cs.length,
              hi: cs[0].c,
              lo: cs.at(-1).c,
              loPower: cs.at(-1).power,
              hiPower: cs[0].power,
              gap: 100 * (cs[0].power - cs.at(-1).power),
            },
          ];
    }),
  );
  if (!all.length) return null;
  const rows = questions
    .map((q) => all.filter((x) => x.q === q).sort((a, b) => b.gap - a.gap)[0])
    .filter(Boolean)
    .sort((a, b) => b.gap - a.gap);
  return {
    answers: all.length,
    avg: all.reduce((s, x) => s + x.gap, 0) / all.length,
    big: all.filter((x) => x.gap >= 20).length,
    rows,
  };
}

/** AI가 자주 추천한 나라 중 지금 내 돈이 가장 무거운 나라를 추천한 답과, 그중 환율을 말한 답을 셉니다. 견줄 답이 5개는 있어야 말합니다. */
export function heavyTalk(answers, countries, top = 20) {
  const best = countries
    .filter((c) => c.rank && c.rank <= top)
    .map((c) => ({ c, r: weigh(c, 1) }))
    .filter((x) => x.r.kind === 'heavy')
    .sort((x, y) => y.r.power - x.r.power)[0];
  const said = best ? answers.filter((a) => a.picks.includes(best.c)) : [];
  return said.length < 5
    ? null
    : { c: best.c, pct: best.r.pct, answers: said.length, rate: said.filter((a) => a.rate).length };
}

/**
 * AI가 맨 먼저 추천한 나라보다 내 돈이 더 무거운 나라를 같은 답에서 뒤에 추천했는지 봅니다. GenRank의 답 안 순번(rank)은 답에 나온 순서입니다.
 * 도시나 지역 이름으로 시작한 답, 맨 먼저 추천한 나라를 환율로 잴 수 없는 답, 견줄 나라가 없는 답은 뺍니다. 3% 넘게 무거워야 더 무거운 나라로 칩니다(저울과 같은 기준).
 * 환율을 어림한 나라가 끼면 차이가 어림 오차보다도 커야 셉니다.
 */
export function firstPicks(questions) {
  const rows = questions.flatMap((q) =>
    q.answers.flatMap((a) => {
      const ok = a.picks.map((c) => ({ c, r: weigh(c, 1) })).filter((x) => x.r.status === 'ok'),
        first = ok.find((x) => x.c === a.first);
      if (!first || ok.length < 2) return [];
      const top = ok.reduce((x, y) => (y.r.power > x.r.power ? y : x));
      const sure = 1 + Math.max(3, (first.c.est?.max || 0) + (top.c.est?.max || 0)) / 100;
      return [
        {
          q,
          ai: a.name,
          first: first.c,
          top: top.r.power / first.r.power > sure ? top.c : null,
          over: 100 * (top.r.power - first.r.power),
        },
      ];
    }),
  );
  const unclear = (q) => q.answers.filter((a) => a.status === 'ok' && a.picks.length && !a.first).length; // 맨 먼저 나온 나라를 가릴 수 없는 답
  return {
    rows,
    answers: rows.length,
    beaten: rows.filter((x) => x.top).length,
    lost: rows.reduce((n, x) => n + (x.top ? x.over : 0), 0) / Math.max(1, rows.filter((x) => x.top).length), // 100만 원에 덜 받는 만큼(만 원)
    unclear,
    unclearAll: questions.reduce((n, q) => n + unclear(q), 0),
  };
}

/** 되감기용 기록. 통화마다 그달에 고시된 모든 날의 평균 환율로 잰 무게(천분율)를 적습니다. */
export function monthly(list) {
  const cur = new Map();
  for (const c of list) if (c.months && weigh(c, 1).status === 'ok') cur.set(c.currency, c);
  const months = [...new Set([...cur.values()].flatMap((c) => c.months.map(([m]) => m)))].sort(),
    k = {};
  for (const [code, c] of cur) {
    const of = new Map(c.months);
    k[code] = months.map((m) => (of.has(m) ? Math.round((1000 * c.fx.avg) / of.get(m)) : null));
  }
  return { months, k };
}
/** 해마다 평균 환율로 잰 무게(만 원어치). 달별 평균에 고시일 수를 곱해 더합니다. */
export function yearly(c) {
  const by = new Map();
  for (const [m, v, n] of c.months || []) {
    const [sum, days] = by.get(m.slice(0, 4)) || [0, 0];
    by.set(m.slice(0, 4), [sum + v * n, days + n]);
  }
  return [...by].map(([y, [sum, days]]) => [y, (100 * c.fx.avg * days) / sum]);
}

/** 지난주 마지막 고시일의 무게. 어림한 환율과 날마다 고시되지 않는 통화는 비웁니다. */
export function lastWeek(c) {
  const [d, v] = c.weekly?.at(-2) || [],
    now = c.weekly?.at(-1)?.[0];
  if (!d || c.est || !c.fx || (Date.parse(now) - Date.parse(d)) / 864e5 > 10) return null;
  return { d, p: c.fx.avg / v };
}
/** 지난주보다 무게가 많이 바뀐 나라. AI가 자주 추천한 나라 안에서 통화마다 하나씩만 고릅니다. */
export function movers(list, asOf, top = 20, n = 3) {
  const seen = new Set();
  return list
    .slice(0, top)
    .flatMap((c) => {
      const r = weigh(c, 1),
        k = lastWeek(c);
      if (r.status !== 'ok' || !k || c.asOf !== asOf || seen.has(c.currency)) return [];
      seen.add(c.currency);
      return [{ c, since: k.d, diff: 100 * (r.power - k.p) }];
    })
    .filter((x) => Math.abs(x.diff) >= 0.05)
    .sort((a, b) => Math.abs(b.diff) - Math.abs(a.diff))
    .slice(0, n);
}

/** 같은 값은 가운데 순위로 매깁니다. */
function ranks(values) {
  const sorted = values.map((v, i) => [v, i]).sort((a, b) => a[0] - b[0]),
    out = [];
  for (let i = 0; i < sorted.length;) {
    let j = i;
    while (j < sorted.length && sorted[j][0] === sorted[i][0]) j++;
    for (let k = i; k < j; k++) out[sorted[k][1]] = (i + j - 1) / 2;
    i = j;
  }
  return out;
}
/**
 * AI가 많이 추천하는 나라일수록 내 돈도 무거운지 봅니다. rho는 추천 순위와 무게의 순위상관(스피어만)입니다.
 * 1이면 많이 추천받을수록 무겁고, -1이면 가볍고, 0이면 관계가 없습니다.
 */
export function fame(list, top = 20) {
  const rows = list.map((c) => ({ c, r: weigh(c, 1) })).filter((x) => x.c.rank && x.r.status === 'ok');
  if (rows.length < 20) return null;
  const a = ranks(rows.map((x) => -x.c.rank)),
    b = ranks(rows.map((x) => x.r.power)),
    mean = (rows.length - 1) / 2,
    sum = (f) => rows.reduce((s, _, i) => s + f(i), 0);
  const rho =
    sum((i) => (a[i] - mean) * (b[i] - mean)) /
    Math.sqrt(sum((i) => (a[i] - mean) ** 2) * sum((i) => (b[i] - mean) ** 2));
  const often = rows.filter((x) => x.c.rank <= top);
  return { rho, n: rows.length, top: often.length, light: often.filter((x) => x.r.kind === 'light').length };
}
