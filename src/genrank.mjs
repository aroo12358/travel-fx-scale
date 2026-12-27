import { RATE, PRICE } from './answer.mjs';
// GenRank API v2 클라이언트. 키는 인자로만 받고, 오류 메시지에도 남기지 않습니다.
const BASE = 'https://www.genrank.com/api/v2';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export function createClient({ key, language = 'ko', fetchImpl = fetch, wait = sleep, gapMs = 6500 }) {
  if (!key) throw new Error('GENRANK_API_KEY가 없습니다. 견본으로 보려면 npm run sample 을 쓰세요.');
  let calls = 0,
    gap = gapMs;
  async function get(path, params = {}) {
    const url = new URL(BASE + path);
    url.searchParams.set('language', language);
    for (const [k, v] of Object.entries(params)) if (v != null) url.searchParams.set(k, String(v));
    for (let attempt = 1; ; attempt++) {
      if (calls++) await wait(gap); // 처음에는 기본 키의 한도(분당 10회)에 맞추고, 서버가 알려준 한도로 조절합니다.
      let res;
      try {
        res = await fetchImpl(url, {
          headers: { Authorization: `Bearer ${key}`, Accept: 'application/json' },
          signal: AbortSignal.timeout(30_000),
        });
      } catch (e) {
        if (attempt >= 3) throw new Error(`GenRank ${path}: 연결 실패 (${e.name})`);
        await wait(attempt * 3000);
        continue;
      }
      const limit = Number(res.headers.get('x-ratelimit-limit'));
      if (limit > 0) gap = Math.ceil((60_000 / limit) * 1.1);
      if (res.ok) return res.json();
      const body = await res.json().catch(() => ({}));
      const code = body.code || body.error?.code || '';
      const retry = Number(res.headers.get('retry-after')) || attempt * 5;
      if ((res.status === 429 && code !== 'QUOTA_EXCEEDED') || res.status === 503) {
        if (attempt < 4 && retry <= 90) {
          await wait(retry * 1000);
          continue;
        }
      }
      throw new Error(`GenRank ${path}: HTTP ${res.status}${code ? ' ' + code : ''}`);
    }
  }
  return { get, count: () => calls };
}

/**
 * 저장해 둔 주보다 새 주의 측정이 끝났을 때만 한 주치를 다시 읽습니다. 날마다 돌려도 새 주가 없으면 요청은 /runs 1회뿐입니다.
 * saved = data/genrank.json에 저장해 둔 지난 응답. 새로 읽을 것이 없으면 null을 돌려주고, 화면은 저장한 응답을 계속 씁니다.
 */
export async function readNewWeek(api, category, saved, now = new Date()) {
  if (saved) {
    const { runs = [] } = await api.get('/runs', { weeks: 2 });
    const latest = runs
      .filter((r) => r.status === 'completed' && r.scope === 'national')
      .map((r) => r.week_start)
      .sort()
      .at(-1);
    if (latest && latest <= saved.week) return null;
  }
  return collect(api, category, now);
}

// 원문을 읽고 정한 기준입니다. '환전 수수료 카드'나 '예산을 알려주세요'는 환율이나 물가 이야기로 세지 않습니다.
const plain = (s) =>
  s
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '')
    .replace(/[*_#`>|]/g, '')
    .replace(/^\s*(?:[-•]|\d+\.)\s*/, '')
    .replace(/^[^:.]{1,8}:\s*/, '')
    .replace(/\s+/g, ' ')
    .trim();

/** 답 전문은 저장하지 않습니다. 환율이나 물가를 말했는지와, 환율을 말한 짧은 한 문장만 남깁니다. */
export function readAnswer(text = '') {
  const parts = String(text)
    .split(/\n+/)
    .flatMap((l) => l.split(/(?<=[.!?。]\**)\s+/))
    .map(plain)
    .filter(Boolean);
  // 환율을 말한 문장이 여럿이면 내용이 가장 많은 문장을 고릅니다.
  const s = parts.filter((p) => RATE.test(p)).sort((x, y) => y.length - x.length)[0];
  return {
    rate: Boolean(s),
    price: parts.some((p) => PRICE.test(p)),
    quote: s ? (s.length > 110 ? s.slice(0, 109).trim() + '…' : s) : null,
  };
}

/** 한 주치를 읽어 화면에 필요한 조각만 돌려줍니다. 요청은 모두 합쳐 10여 회입니다. */
export async function collect(api, category, now = new Date()) {
  const key = encodeURIComponent(category);
  const ranking = await api.get(`/categories/${key}/rankings`, { limit: 100 });
  const matrix = await api.get(`/categories/${key}/matrix`, { limit: 50 });
  const list = await api.get(`/categories/${key}/questions`);
  const questions = [];
  const models = new Map((matrix.surfaces || []).map((s) => [s.model_id, { id: s.model_id, name: s.name }]));
  for (const q of list.questions.filter((x) => x.status !== 'retired')) {
    const r = await api.get(`/questions/${encodeURIComponent(q.slug)}/results`);
    for (const m of r.models || [])
      if (!models.has(m.model_id)) models.set(m.model_id, { id: m.model_id, name: m.name });
    questions.push({
      slug: q.slug,
      text: q.text,
      week: r.week_start,
      answers: (r.responses || []).map((a) => ({
        model: a.model_id,
        status: a.status,
        picks: (a.entities || [])
          .filter((e) => e.role === 'answer' || !e.role)
          .sort((x, y) => x.rank - y.rank)
          .map((e) => ({ slug: e.slug, name: e.name, rank: e.rank })),
        ...readAnswer(a.response_text),
      })),
    });
  }
  const cells = new Map((matrix.rows || []).map((r) => [r.slug, r.cells]));
  return {
    sample: false,
    week: ranking.week_start,
    previousWeek: ranking.previous_week || null,
    window: matrix.window || null,
    methodology: ranking.methodology_version || null,
    fetchedAt: now.toISOString(),
    category: { key: category, name: ranking.category?.name_ko || '국가' },
    models: [...models.values()],
    entities: ranking.rankings.map((e) => ({
      slug: e.slug,
      name: e.name,
      rank: e.rank,
      previousRank: e.previous_rank ?? null,
      cells: (cells.get(e.slug) || []).map((c) => ({ model: c.model_id, trials: c.trials, mentions: c.mentions })),
    })),
    questions,
  };
}

export const genrankUrl = {
  entity: (slug) => `https://www.genrank.com/ko-kr/e/${encodeURIComponent(slug)}`,
  question: (slug) => `https://www.genrank.com/ko-kr/q/${encodeURIComponent(slug)}`,
  category: (key) => `https://www.genrank.com/ko-kr/c/${encodeURIComponent(key)}`,
};
