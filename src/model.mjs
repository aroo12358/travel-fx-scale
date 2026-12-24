// GenRank 조각 + 환율 + 물가 → 화면이 쓰는 모델
import { countries, findCountry } from './countries.mjs';
import { priceRatio, realPower } from './fx.mjs';
import { weigh } from './shared.mjs';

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

  const ais = gr.models.map((m) => {
    const row = list
      .map((c) => ({ c, cell: c.cells.find((x) => x.model === m.id) }))
      .filter((x) => x.cell && x.cell.mentions > 0)
      .sort((a, b) => b.cell.mentions - a.cell.mentions || a.c.rank - b.c.rank);
    const top = row.slice(0, 5).map(({ c, cell }) => ({ country: c, mentions: cell.mentions, trials: cell.trials }));
    return { ...m, top, only: standout(list, m.id), power: weightedPower(row) };
  }).filter((m) => m.top.length);

  const questions = gr.questions.map((q) => ({
    ...q,
    answers: q.answers.map((a) => {
      const picks = [];
      for (const p of a.picks) { const c = place(p); if (c && !picks.includes(c)) picks.push(c); }
      return { ...a, name: gr.models.find((m) => m.id === a.model)?.name || a.model, picks, power: meanPower(picks) };
    }),
  }));
  const ok = questions.flatMap((q) => q.answers.filter((a) => a.status === 'ok').map((a) => ({ ...a, question: q })));
  const talk = { answers: ok.length, price: ok.filter((a) => a.price).length, rate: ok.filter((a) => a.rate).length, quotes: ok.filter((a) => a.quote) };
  return { ...gr, countries: list, ais, questions, talk, skipped, fxAsOf: fx.asOf, fxFrom: fx.from, common: ais.length > 1 ? ais[0].top.map((t) => t.country).filter((c) => ais.every((a) => a.top.some((t) => t.country === c))) : [], pppYear: list.find((c) => c.priceYear)?.priceYear || null, known: countries.length };
}

/** 다른 AI들보다 유독 자주 추천한 나라 하나. 우연히 한두 번 더 나온 것은 말하지 않습니다. */
function standout(list, id) {
  const rows = list.map((c) => {
    const mine = c.cells.find((x) => x.model === id), rest = c.cells.filter((x) => x.model !== id && x.trials);
    if (!mine?.trials || rest.length < 2) return null;
    const others = rest.reduce((s, x) => s + x.mentions, 0) / rest.length;
    return { country: c, mentions: mine.mentions, trials: mine.trials, others, gap: mine.mentions - others };
  }).filter((x) => x && x.mentions >= 5 && x.gap >= 4 && x.mentions >= x.others * 1.8);
  return rows.sort((a, b) => b.gap - a.gap)[0] || null;
}

/** 추천한 횟수만큼 무게를 실은 평균. 저울에 올릴 수 있는 추천이 80%를 넘을 때만 냅니다. */
export function weightedPower(row) {
  let sum = 0, n = 0, all = 0;
  for (const { c, cell } of row) { all += cell.mentions; const r = weigh(c, 1); if (r.status === 'ok') { sum += r.power * cell.mentions; n += cell.mentions; } }
  return all && n / all >= 0.8 ? sum / n : null;
}

/** 저울에 올릴 수 있는 나라들의 평균 배율. 나라가 둘보다 적으면 평균을 내지 않습니다. */
export function meanPower(cs) {
  const p = cs.map((c) => weigh(c, 1)).filter((w) => w.status === 'ok').map((w) => w.power);
  return p.length >= 2 ? p.reduce((a, b) => a + b, 0) / p.length : null;
}
