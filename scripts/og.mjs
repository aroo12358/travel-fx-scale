// 공유용 그림(1200×630). 날마다 바뀌는 숫자는 넣지 않아 낡지 않습니다. Playwright가 있는 곳에서만 돌립니다.
import { mkdir, readFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { createRequire } from 'node:module';
import { heroBag, pairBag, esc } from '../src/draw.mjs';
import { countries } from '../src/countries.mjs';
import { josa } from '../src/shared.mjs';
import { purpose, purposeKey } from '../src/model.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const src = process.argv.includes('--sample') ? 'fixtures/genrank.sample.json' : 'data/genrank.json';
const gr = JSON.parse(await readFile(new URL(`../${src}`, import.meta.url), 'utf8'));
const cards = [
  ['home', '가려던 나라 대신<br>내 돈이 더<br>무거운 곳은?', '대신 갈 나라'],
  ['today', '둘 중 어느 가방이<br>더 무거울까?', 'pair'],
  ['answer', '받은 AI 답,<br>저울에<br>달아보기', 'AI 답'],
  ['question', 'AI의 여행지 추천,<br>지금 환율로<br>재보면', 'AI 추천'],
  ...gr.questions.map((q) => [
    `q-${purposeKey(q.text) || q.slug}`,
    `${esc(purpose(q.text) || q.text)},<br>내 돈이 가장<br>무거운 곳은?`,
    'AI 추천',
  ]),
  ...countries.map((c) => [c.path, `${esc(c.name)} 여행,<br>지금 ${josa(c.unit, '은', '는')}<br>쌀까 비쌀까`, c.name]),
];
await mkdir(new URL('../og/', import.meta.url), { recursive: true });
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 1200, height: 630 } });
await p.setContent(
  `<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Gothic+A1:wght@700;900&display=swap"><style>*{margin:0;box-sizing:border-box}body{width:1200px;height:630px;background:linear-gradient(#57B6E0 0 476px,#2C4452 476px 486px,#10222E 486px);font-family:'Gothic A1',sans-serif;color:#10222E;position:relative;overflow:hidden}h1{position:absolute;left:70px;top:76px;font-size:70px;line-height:1.2;font-weight:900;letter-spacing:-.03em;word-break:keep-all}.bag{position:absolute;right:20px;top:75px;width:528px}p{position:absolute;left:70px;bottom:44px;color:#fff;font-size:36px;font-weight:700}</style><h1></h1><div id="b"></div><p>여행 환율 저울</p>`,
);
const only = process.argv.find((a) => a.startsWith('--only='))?.slice(7); // 예: --only=q- 는 질문 그림만
const todo = cards.filter(
  ([f]) =>
    (!only || f.startsWith(only)) &&
    !(process.argv.includes('--missing') && existsSync(new URL(`../og/${f}.png`, import.meta.url))),
); // --missing은 없는 그림만
for (const [file, title, tag] of todo) {
  await p.evaluate(
    ([t, s]) => {
      document.querySelector('h1').innerHTML = t;
      document.querySelector('#b').innerHTML = s;
    },
    [
      title,
      tag === 'pair'
        ? `<div style="position:absolute;right:56px;bottom:154px;display:flex;gap:34px">${pairBag('?').replace('<svg', '<svg width="258" height="334"').replace('font-size="30"', 'font-size="50"').replace('y="-90"', 'y="-83"').repeat(2)}</div>`
        : heroBag(tag, 1),
    ],
  );
  await p.evaluate(() => document.fonts.ready);
  await p.screenshot({ path: new URL(`../og/${file}.png`, import.meta.url).pathname });
}
await b.close();
console.log(`공유 그림 ${todo.length}장`);
