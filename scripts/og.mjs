// 공유용 그림(1200×630). 날마다 바뀌는 숫자는 넣지 않아 낡지 않습니다. Playwright가 있는 곳에서만 돌립니다.
import { mkdir, readFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { createRequire } from 'node:module';
import { heroBag, pairBag } from '../src/draw.mjs';
import { ogCards } from '../src/ogcards.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const src = process.argv.includes('--sample') ? 'fixtures/genrank.sample.json' : 'data/genrank.json';
const gr = JSON.parse(await readFile(new URL(`../${src}`, import.meta.url), 'utf8'));
const cards = ogCards(gr.questions);
await mkdir(new URL('../og/', import.meta.url), { recursive: true });
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 1200, height: 630 } });
await p.setContent(
  `<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Gothic+A1:wght@700;900&display=swap"><style>*{margin:0;box-sizing:border-box}body{width:1200px;height:630px;background:linear-gradient(#57B6E0 0 476px,#2C4452 476px 486px,#10222E 486px);font-family:'Gothic A1',sans-serif;color:#10222E;position:relative;overflow:hidden}h1{position:absolute;left:70px;top:76px;font-size:70px;line-height:1.2;font-weight:900;letter-spacing:-.03em;word-break:keep-all}.bag{position:absolute;right:20px;top:75px;width:528px}p{position:absolute;left:70px;bottom:44px;color:#fff;font-size:36px;font-weight:700}</style><h1></h1><div id="b"></div><p>여행 환율 저울</p>`,
);
// 받은 AI 답: 무게가 실린 글자. 어느 나라가 무거운지는 날마다 바뀌므로 나라 이름은 적지 않습니다.
const hang = (t, size, rope, color, right) =>
    `<div style="position:absolute;right:${right}px;top:62px;display:flex;flex-direction:column;align-items:center;color:${color};font-size:${size}px;font-weight:900;line-height:1.2;text-align:center"><i style="width:5px;height:${rope}px;background:#2C4452"></i>${t}</div>`,
  hung = `<div style="position:absolute;right:50px;top:58px;width:560px;height:7px;background:#2C4452"></div>${hang('가벼운<br>나라', 50, 34, '#2C4452', 430)}${hang('무거운<br>나라', 116, 118, '#C2331D', 76)}`;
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
      tag === 'hung'
        ? hung
        : tag === 'pair'
          ? `<div style="position:absolute;right:56px;bottom:154px;display:flex;gap:34px">${pairBag('?').replace('<svg', '<svg width="258" height="334"').replace('font-size="30"', 'font-size="50"').replace('y="-90"', 'y="-83"').repeat(2)}</div>`
          : heroBag(tag, 1),
    ],
  );
  await p.evaluate(() => document.fonts.ready);
  await p.screenshot({ path: new URL(`../og/${file}.png`, import.meta.url).pathname });
}
await b.close();
console.log(`공유 그림 ${todo.length}장`);
