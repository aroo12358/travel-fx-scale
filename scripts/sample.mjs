// API 키 없이 화면을 확인하기 위한 견본. 문서에 적힌 응답 모양대로 가짜 서버를 흉내 내 같은 수집 코드를 태웁니다.
// 여기 나오는 순위와 답은 실제 측정값이 아니며, 견본 빌드에는 화면마다 표시가 붙습니다.
import { writeFile } from 'node:fs/promises';
import { config } from '../config.mjs';
import { createClient, collect } from '../src/genrank.mjs';

const names = [
  '일본',
  '베트남',
  '태국',
  '대만',
  '스페인',
  '이탈리아',
  '인도네시아',
  '스위스',
  '프랑스',
  '싱가포르',
  '필리핀',
  '호주',
  '말레이시아',
  '튀르키예',
  '포르투갈',
  '뉴질랜드',
  '몽골',
  '미국',
  '체코',
  '크로아티아',
  '영국',
  '캐나다',
  '홍콩',
  '헝가리',
  '북유럽',
];
const ai = [
  'GPT-6 Luna',
  'Naver AI Briefing',
  'Naver AI Tab',
  'Claude Haiku 5.5',
  'Gemini 3.5 Flash-Lite',
  'Google AI Overviews',
].map((name, i) => ({ model_id: `sample-${i + 1}`, name }));
const texts = [
  '견본 질문: 처음 가는 해외여행, 어느 나라가 좋을까요?',
  '견본 질문: 부모님과 가기 좋은 나라는 어디인가요?',
  '견본 질문: 100만 원으로 다녀올 만한 나라는 어디인가요?',
  '견본 질문: 겨울에 따뜻한 나라를 추천해 주세요',
  '견본 질문: 신혼여행으로 좋은 나라는 어디인가요?',
  '견본 질문: 혼자 여행하기 안전한 나라는 어디인가요?',
  '견본 질문: 비행시간이 짧은 나라를 추천해 주세요',
];
let seed = 7;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const ent = names.map((name, i) => ({
  id: `s${i}`,
  slug: name,
  name,
  rank: i + 1,
  score: 300 - i * 11,
  previous_rank: i === 16 ? null : Math.max(1, i + 1 + Math.round((rnd() - 0.5) * 4)),
}));
const cat = { key: config.category, name_ko: '국가', name_en: 'Countries' };
const week = '2026-12-20';
const routes = {
  rankings: () => ({
    category: cat,
    week_start: week,
    previous_week: '2026-12-13',
    methodology_version: 'sample',
    total: ent.length,
    offset: 0,
    rankings: ent,
  }),
  matrix: () => ({
    category: cat,
    window: { from_week: '2026-11-29', to_week: week },
    surfaces: ai.map((a) => ({ ...a, role: 'scored', weight: 1 })),
    rows: ent.map((e, i) => ({
      ...e,
      cells: ai.map((a) => ({
        model_id: a.model_id,
        trials: 28,
        mentions: Math.max(0, Math.round((26 - i) * (0.35 + rnd() * 0.75))),
      })),
    })),
  }),
  questions: () => ({
    category: cat,
    total: texts.length,
    questions: texts.map((text, i) => ({ id: `q${i}`, slug: `sample-${i + 1}`, text, status: 'active' })),
  }),
  results: (slug) => ({
    question: { slug },
    week_start: week,
    models: ai,
    responses: ai.map((a, i) => {
      const picks = ent
        .map((e, k) => ({ e, s: k * 0.5 + rnd() * 9 }))
        .sort((x, y) => x.s - y.s)
        .slice(0, 5)
        .map((x, r) => ({ ...x.e, rank: r + 1, role: 'answer' }));
      const extra =
        slug === 'sample-3' && i === 3
          ? ' 견본 문장: 최근 엔화 환율이 낮아 일본에서 쓰는 돈의 부담이 줄었습니다.'
          : slug === 'sample-3'
            ? ' 견본 문장: 물가가 저렴해 경비를 아끼기 좋습니다.'
            : '';
      return {
        model_id: a.model_id,
        week_start: week,
        status: slug === 'sample-5' && i === 5 ? 'empty' : 'ok',
        response_text: slug === 'sample-5' && i === 5 ? '' : `견본 답입니다.${extra}`,
        entities: slug === 'sample-5' && i === 5 ? [] : picks,
        citations: [],
      };
    }),
  }),
};
const fetchImpl = async (url) => {
  const p = url.pathname.split('/');
  const body = p.at(-1) === 'results' ? routes.results(p.at(-2)) : routes[p.at(-1)]();
  return new Response(JSON.stringify(body), { headers: { 'content-type': 'application/json' } });
};
const data = await collect(
  createClient({ key: 'sample', fetchImpl, wait: async () => {} }),
  config.category,
  new Date('2026-12-24T00:00:00Z'),
);
await writeFile(
  new URL('../fixtures/genrank.sample.json', import.meta.url),
  JSON.stringify({ ...data, sample: true }, null, 1) + '\n',
);
console.log('견본을 만들었습니다: fixtures/genrank.sample.json');
