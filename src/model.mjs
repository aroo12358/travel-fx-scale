// GenRank 조각 + 환율 + 물가 → 화면이 쓰는 모델
import { countries, findCountry } from './countries.mjs';
import { priceRatio, realPower } from './fx.mjs';
import { weigh, swaps } from './shared.mjs';

export function buildModel(gr, fx) {
  const skipped = [];
  const seen = new Set();
  const list = [];
  const slugToPath = new Map();
  for (const e of gr.entities) {
    const c = findCountry(e.name);
    if (!c) { skipped.push(e.name); continue; }
    slugToPath.set(e.slug, c.path);
    if (seen.has(c.path)) continue; // 같은 나라가 두 이름으로 잡히면 순위가 높은 쪽만 씁니다.
    seen.add(c.path);
    const f = fx.currencies[c.currency] || null;
    const price = f ? priceRatio(fx.ppp, c.iso3, f.now) : null;
    list.push({
      ...c,
      slug: e.slug, rank: e.rank, previousRank: e.previousRank, cells: e.cells,
      fx: f && { now: f.now, avg: f.avg, better: f.better, days: f.days },
      est: f?.est || null, asOf: f?.asOf || null, source: f?.source || null, yearAgo: f?.yearAgo || null, weekly: f?.weekly || null,
      price: price?.ratio || null, real: f ? realPower(fx.ppp, c.iso3, f) : null, priceYear: price?.year || null,
    });
  }
  const byPath = new Map(list.map((c) => [c.path, c]));
  const place = (pick) => byPath.get(slugToPath.get(pick.slug) || findCountry(pick.name)?.path) || null;

  const questions = gr.questions.map((q) => {
    const by = {};
    const answers = q.answers.map((a) => {
      const picks = [], ai = gr.models.findIndex((m) => m.id === a.model);
      for (const p of a.picks) { const c = place(p); if (c && !picks.includes(c)) { picks.push(c); (by[c.path] ||= []).push(ai); } }
      return { ...a, name: gr.models[ai]?.name || a.model, picks };
    });
    return { ...q, answers, by, n: answers.filter((a) => a.picks.length).length };
  }).filter((q) => q.n);
  const names = questions.map((q) => purpose(q.text));
  questions.forEach((q, i) => { q.label = names[i] && names.indexOf(names[i]) === names.lastIndexOf(names[i]) ? names[i] : q.text; });
  // 점수가 높은 질문부터 짝을 정하고, 이미 나온 나라는 다른 질문에서 되도록 다시 쓰지 않습니다.
  const get = (p) => byPath.get(p), used = new Set();
  for (const q of questions) q.pair = bestPair(q, get);
  for (const q of [...questions].sort((a, b) => (b.pair?.score || 0) - (a.pair?.score || 0))) { q.pair = bestPair(q, get, used) || q.pair; if (q.pair) used.add(q.pair.from); }
  const ok = questions.flatMap((q) => q.answers.filter((a) => a.status === 'ok').map((a) => ({ ...a, question: q })));
  const talk = { answers: ok.length, price: ok.filter((a) => a.price).length, rate: ok.filter((a) => a.rate).length, quotes: ok.filter((a) => a.quote) };
  const start = questions.filter((q) => q.pair).sort((a, b) => b.pair.score - a.pair.score)[0] || null;
  return { ...gr, countries: list, byPath, questions, start, talk, skipped, fxAsOf: fx.asOf, fxFrom: fx.from, pppYear: list.find((c) => c.priceYear)?.priceYear || null, known: countries.length };
}

/** 질문을 '여행 이유'로 줄입니다. 처음 보는 질문이면 null을 돌려주고, 화면은 질문 문장을 그대로 씁니다. */
const PURPOSES = [[/신혼/, '신혼여행'], [/부모님|효도/, '부모님과 가는 여행'], [/첫 해외|처음 가는/, '첫 해외여행'], [/겨울.*따뜻|따뜻.*겨울/, '따뜻한 겨울 여행'], [/물가|가성비/, '물가 싼 여행'], [/역사|문화/, '역사와 문화 여행'], [/혼자/, '혼자 가는 여행'], [/비행/, '비행시간 짧은 여행'], [/아이/, '아이와 가는 여행'], [/가장 좋은/, '어디든 좋은 여행']];
export const purpose = (text) => PURPOSES.find(([re]) => re.test(text))?.[1] || null;

/** 이 질문에서 보여줄 짝 하나. 많은 AI가 추천했는데 바꿨을 때 차이가 큰 나라를 고르고, 물가가 더 높아지는 짝은 뒤로 미룹니다. */
export function bestPair(q, get, skip = new Set()) {
  return Object.entries(q.by).flatMap(([p, ais]) => {
    const s = swaps(p, q, get), t = s.list[0];
    if (ais.length < 2 || skip.has(p) || s.status !== 'found') return [];
    return [{ from: p, to: t.p, score: ais.length * (t.power - weigh(get(p), 1).power) * (t.price.kind === 'dear' ? 0.1 : 1) }];
  }).sort((a, b) => b.score - a.score)[0] || null;
}
