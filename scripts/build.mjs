import { createHash } from 'node:crypto';
import { cp, mkdir, readFile, rm, writeFile, access, readdir } from 'node:fs/promises';
import { config } from '../config.mjs';
import { buildModel, monthly } from '../src/model.mjs';
import { home, country, question, about, today, answer, movedTo, notFound } from '../src/render.mjs';
import { kst } from '../src/quiz.mjs';
import { minify, pick, wordsIn } from '../src/css.mjs';

const sample = process.argv.includes('--sample');
const at = (p) => new URL(`../${p}`, import.meta.url);
const json = async (p) => JSON.parse(await readFile(at(p), 'utf8'));
const gr = await json(sample ? 'fixtures/genrank.sample.json' : 'data/genrank.json').catch(() => {
  throw new Error('data/genrank.json이 없습니다. npm run refresh로 받거나, 견본은 npm run build:sample 로 보세요.');
});
if (!sample && gr.sample) throw new Error('견본 자료로는 공개용 사이트를 만들지 않습니다.');
const m = buildModel(gr, await json('data/fx.json'));
m.css = minify((await Promise.all(['style', 'screens'].map((n) => readFile(at(`src/${n}.css`), 'utf8')))).join('\n'));
m.og = new Set(await readdir(at('og/')).catch(() => []));
m.today = kst(Date.now());
m.history = monthly([...m.countries, ...m.rest]);
m.status = sample ? {} : await json('data/status.json').catch(() => ({}));
if (m.countries.length < 3) throw new Error('저울에 올릴 나라가 너무 적습니다. 이름 표를 확인하세요.');

// 브라우저가 쓰는 코드. 내용이 바뀌면 주소 끝의 표시(?v=)도 바뀌어, 새 코드와 예전 코드가 섞여 돌지 않습니다.
const names = [
  'app',
  'shared',
  'states',
  'quiz',
  'draw',
  'card',
  'tilt',
  'today',
  'answer',
  'places',
  'countries',
  'words',
  'paste',
  'decade',
  'play',
];
const source = async (n) => readFile(at(`src/${n}.js`), 'utf8').catch(() => readFile(at(`src/${n}.mjs`), 'utf8'));
const raw = await Promise.all(names.map(async (n) => [n, await source(n)]));
m.version = createHash('sha256').update(raw.join('\n')).digest('hex').slice(0, 8);
const scripts = raw.map(([n, code]) => [
  `${n}.js`,
  code.replace(/'\.\/([a-z]+)\.mjs'/g, `'./$1.js?v=${m.version}'`).replace('__VERSION__', m.version),
]);

const pages = {
  'index.html': home(m),
  'about/index.html': about(m),
  'today/index.html': today(m),
  'answer/index.html': answer(m),
  '404.html': notFound(m),
};
for (const c of [...m.countries, ...m.rest]) pages[`country/${c.path}/index.html`] = country(m, c);
for (const q of m.questions) pages[`question/${q.key}/index.html`] = question(m, q);
const old = Object.fromEntries(
  m.questions.filter((q) => q.key !== q.slug).map((q) => [`question/${q.slug}/index.html`, movedTo(q)]),
);

// 페이지가 부르는 스크립트를, 그 스크립트가 다시 부르는 것까지 따라가 모읍니다.
const code = Object.fromEntries(raw);
const calls = (n, seen = new Set()) => {
  if (code[n] && !seen.has(n)) {
    seen.add(n);
    for (const [, next] of code[n].matchAll(/from '\.\/([a-z]+)\.m?js'/g)) calls(next, seen);
  }
  return seen;
};
const slim = (html) => {
  const [before, css, after] = html.split(/<style>|<\/style>/);
  if (!after) return html;
  const js = [...after.matchAll(/assets\/([a-z]+)\.js/g)].flatMap(([, n]) => [...calls(n)]);
  return `${before}<style>${pick(css, wordsIn(before, after, ...js.map((n) => code[n])))}</style>${after}`;
};

await rm(at('dist/'), { recursive: true, force: true });
for (const [p, html] of Object.entries({ ...pages, ...old })) {
  await mkdir(new URL('.', at(`dist/${p}`)), { recursive: true });
  await writeFile(at(`dist/${p}`), slim(html));
}
await mkdir(at('dist/assets/'), { recursive: true });
for (const [from, to] of [
  ['src/icons/icon-180.png', 'icon-180.png'],
  ['src/icons/icon-192.png', 'icon-192.png'],
  ['src/icons/icon-512.png', 'icon-512.png'],
  ['src/icon.svg', 'icon.svg'],
])
  await cp(at(from), at(`dist/assets/${to}`));
for (const [name, code] of scripts) await writeFile(at(`dist/assets/${name}`), code);
await cp(at('src/fonts/'), at('dist/assets/fonts/'), { recursive: true });
// 홈 화면에 추가하면 앱처럼 열리고, 인터넷이 끊겨도 마지막에 본 환율로 잽니다.
await writeFile(
  at('dist/manifest.webmanifest'),
  JSON.stringify({
    name: config.name,
    short_name: '환율 저울',
    lang: 'ko',
    start_url: './',
    scope: './',
    display: 'standalone',
    background_color: '#57B6E0',
    theme_color: '#57B6E0',
    icons: [
      { src: 'assets/icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: 'assets/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any maskable' },
    ],
    // 아이콘을 길게 누르면 나오는 바로가기
    shortcuts: [
      { name: '오늘의 가방 맞히기', url: 'today/', icons: [{ src: 'assets/icon-192.png', sizes: '192x192' }] },
      { name: '받은 AI 답 달아보기', url: 'answer/', icons: [{ src: 'assets/icon-192.png', sizes: '192x192' }] },
    ],
    // 안드로이드에서 다른 앱의 글을 공유로 받습니다. 받는 일은 sw.js가 이 기기 안에서 합니다.
    share_target: {
      action: 'answer/',
      method: 'POST',
      enctype: 'multipart/form-data',
      params: { title: 'title', text: 'text' },
    },
  }),
);
await writeFile(
  at('dist/sw.js'),
  (await readFile(at('src/sw.js'), 'utf8')).replace('__VERSION__', `${m.week}-${m.fxAsOf}-${m.version}`),
);
if (
  await access(at('og/')).then(
    () => true,
    () => false,
  )
)
  await cp(at('og/'), at('dist/og/'), { recursive: true });
await writeFile(at('dist/assets/history.json'), JSON.stringify({ week: m.week, fxAsOf: m.fxAsOf, ...m.history }));
await writeFile(at('dist/.nojekyll'), '');
await writeFile(
  at('dist/robots.txt'),
  sample
    ? 'User-agent: *\nDisallow: /\n'
    : `User-agent: *\nAllow: /\n${config.siteUrl ? `Sitemap: ${config.siteUrl}/sitemap.xml\n` : ''}`,
);
if (config.siteUrl && !sample)
  await writeFile(
    at('dist/sitemap.xml'),
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${Object.keys(
      pages,
    )
      .filter((p) => !pages[p].includes('content="noindex"'))
      .map(
        (p) =>
          `<url><loc>${encodeURI(`${config.siteUrl}/${p.replace(/index\.html$/, '')}`)}</loc><lastmod>${m.fxAsOf}</lastmod></url>`,
      )
      .join('\n')}\n</urlset>\n`,
  );
console.log(
  `${sample ? '[견본] ' : ''}페이지 ${Object.keys(pages).length}개. 나라 ${m.countries.length}곳 중 환율 없음 ${
    m.countries
      .filter((c) => !c.fx)
      .map((c) => c.name)
      .join(' ') || '없음'
  }. 나라 표에 없는 이름: ${m.skipped.join(', ') || '없음'}`,
);
