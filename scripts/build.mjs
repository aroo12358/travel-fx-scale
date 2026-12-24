import { cp, mkdir, readFile, rm, writeFile, access, readdir } from 'node:fs/promises';
import { config } from '../config.mjs';
import { buildModel, monthly } from '../src/model.mjs';
import { home, country, question, about, notFound } from '../src/render.mjs';

const sample = process.argv.includes('--sample');
const at = (p) => new URL(`../${p}`, import.meta.url);
const json = async (p) => JSON.parse(await readFile(at(p), 'utf8'));
const gr = await json(sample ? 'fixtures/genrank.sample.json' : 'data/genrank.json').catch(() => { throw new Error('data/genrank.json이 없습니다. npm run refresh로 받거나, 견본은 npm run build:sample 로 보세요.'); });
if (!sample && gr.sample) throw new Error('견본 자료로는 공개용 사이트를 만들지 않습니다.');
const m = buildModel(gr, await json('data/fx.json'));
m.css = (await readFile(at('src/style.css'), 'utf8')).trim(); // 첫 화면이 스타일 파일을 기다리지 않도록 HTML에 함께 넣습니다.
m.og = new Set(await readdir(at('og/')).catch(() => []));
m.status = sample ? {} : await json('data/status.json').catch(() => ({}));
if (m.countries.length < 3) throw new Error('저울에 올릴 나라가 너무 적습니다. 이름 표를 확인하세요.');

const pages = { 'index.html': home(m), 'about/index.html': about(m), '404.html': notFound(m) };
for (const c of m.countries) pages[`country/${c.path}/index.html`] = country(m, c);
for (const q of m.questions) pages[`question/${q.slug}/index.html`] = question(m, q);

await rm(at('dist/'), { recursive: true, force: true });
for (const [p, html] of Object.entries(pages)) { await mkdir(new URL('.', at(`dist/${p}`)), { recursive: true }); await writeFile(at(`dist/${p}`), html); }
await mkdir(at('dist/assets/'), { recursive: true });
for (const [from, to] of [['src/shared.mjs', 'shared.js'], ['src/icon.svg', 'icon.svg']]) await cp(at(from), at(`dist/assets/${to}`));
await writeFile(at('dist/assets/app.js'), (await readFile(at('src/app.js'), 'utf8')).replace('./shared.mjs', './shared.js'));
if (await access(at('og/')).then(() => true, () => false)) await cp(at('og/'), at('dist/og/'), { recursive: true });
await writeFile(at('dist/assets/history.json'), JSON.stringify({ week: m.week, fxAsOf: m.fxAsOf, ...monthly(m.countries) }));
await writeFile(at('dist/.nojekyll'), '');
await writeFile(at('dist/robots.txt'), sample ? 'User-agent: *\nDisallow: /\n' : `User-agent: *\nAllow: /\n${config.siteUrl ? `Sitemap: ${config.siteUrl}/sitemap.xml\n` : ''}`);
if (config.siteUrl && !sample) await writeFile(at('dist/sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${Object.keys(pages).filter((p) => p !== '404.html').map((p) => `<url><loc>${encodeURI(`${config.siteUrl}/${p.replace(/index\.html$/, '')}`)}</loc><lastmod>${m.fxAsOf}</lastmod></url>`).join('\n')}\n</urlset>\n`);
console.log(`${sample ? '[견본] ' : ''}페이지 ${Object.keys(pages).length}개. 나라 ${m.countries.length}곳 중 환율 없음 ${m.countries.filter((c) => !c.fx).map((c) => c.name).join(' ') || '없음'}. 나라 표에 없는 이름: ${m.skipped.join(', ') || '없음'}`);
