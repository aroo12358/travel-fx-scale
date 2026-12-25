// 만들어진 페이지의 주소, 제목, 설명, 공유 그림을 docs/pages.md에 적습니다. 빌드한 뒤에 돌립니다.
import { readdir, readFile, writeFile } from 'node:fs/promises';
const dist = new URL('../dist/', import.meta.url);
const all = (await readdir(dist, { recursive: true })).filter((f) => f.endsWith('index.html')),
  texts = new Map(await Promise.all(all.map(async (f) => [f, await readFile(new URL(f, dist), 'utf8')])));
const files = all
  .filter((f) => !texts.get(f).includes('http-equiv="refresh"'))
  .sort((a, b) => a.length - b.length || a.localeCompare(b));
const cell = (s) => (s || '').replace(/&amp;/g, '&').replace(/\|/g, '/');
const rows = await Promise.all(
  files.map(async (f) => {
    const h = texts.get(f),
      get = (re) => cell(h.match(re)?.[1]),
      url = get(/rel="canonical" href="([^"]*)/);
    return {
      f,
      line: `| [/${f.replace(/index\.html$/, '')}](${url}) | ${get(/<title>([^<]*) \/ |<title>([^<|]*)/) || get(/<title>([^<|]*)/)} | ${get(/name="description" content="([^"]*)/)} | [${get(/og:image" content="[^"]*\/og\/([^"]*)/)}](../og/${get(/og:image" content="[^"]*\/og\/([^"]*)/)}) |`,
    };
  }),
);
const pick = (re) =>
    rows
      .filter((r) => re.test(r.f))
      .map((r) => r.line)
      .join('\n'),
  head = '| 주소 | 제목 | 설명 | 공유 그림 |\n|---|---|---|---|\n',
  at = (await readFile(new URL('index.html', dist), 'utf8')).match(/"fxAsOf":"([^"]*)/)[1];
await writeFile(
  new URL('../docs/pages.md', import.meta.url),
  `# 페이지 ${files.length}쪽의 제목, 설명, 공유 그림\n\n\`npm run build && npm run pages\`로 만든 목록입니다. 설명에 든 숫자는 환율이 바뀌면 함께 바뀝니다(${at} 환율 기준).\n\n## 질문\n\n${head}${pick(/^question/)}\n\n## 첫 화면, 맞히기, 재는 법\n\n${head}${pick(/^(index|about|today)/)}\n\n## 나라\n\n${head}${pick(/^country/)}\n`,
);
console.log(`페이지 목록 ${files.length}쪽`);
