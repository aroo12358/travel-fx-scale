import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { EMPTY, NOTICE } from '../src/states.mjs';

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const readme = read('README.md');

test('README는 짧고, 실행 방법과 API 경로가 맨 앞에 있다. 긴 설명은 docs/details.md에 적는다', () => {
  assert.ok(readme.length < 6000, `README ${readme.length}자`);
  assert.ok(readme.indexOf('npm run serve') < 800);
  assert.ok(readme.indexOf('/questions/{slug}/results') < 1500);
});
test('README의 API 경로는 코드가 실제로 부르는 경로와 같다', () => {
  const code = read('src/genrank.mjs')
    .replaceAll('${key}', 'places-travel-countries')
    .replaceAll('${encodeURIComponent(q.slug)}', '{slug}');
  const paths = [...readme.matchAll(/^\| `(\/[^`]+)` \|/gm)].map((m) => m[1]);
  assert.equal(paths.length, 5);
  for (const p of paths) assert.ok(code.includes(p), p);
});
test('README에 옮겨 적은 코드는 실제 코드에 그대로 있다', () => {
  const flat = (t) => t.replace(/\s+/g, ' '),
    code = flat(['scripts/build.mjs', 'src/states.mjs', '.github/workflows/site.yml'].map(read).join('\n'));
  const lines = [...readme.matchAll(/```(?:js|yaml)\n([\s\S]*?)```/g)].flatMap((m) => m[1].trim().split('\n'));
  assert.ok(lines.length > 6);
  for (const l of lines) assert.ok(code.includes(flat(l.trim())), l);
  const css = flat(['src/style.css', 'src/screens.css'].map(read).join('\n')),
    rules = [...readme.matchAll(/```css\n([\s\S]*?)```/g)].flatMap((m) => m[1].trim().split('\n'));
  assert.ok(rules.length > 4);
  for (const l of rules) assert.ok(css.includes(flat(l.replace(/\/\*.*?\*\//, '').trim())), l);
});
test('README에 적은 안내 문구는 화면에 나오는 문구와 같다', () => {
  const said = Object.values(NOTICE).join('\n') + EMPTY.noSwap('', '') + read('src/states.mjs');
  for (const t of [
    'GenRank API가 응답하지 않아',
    '10년 기록을 불러오는 데 시간이 걸리고 있어요',
    '불러오지 못했어요',
    '비어서 왔어요',
    '3% 넘게 무거운 곳은 없어요',
    '인터넷이 끊겨',
  ]) {
    assert.ok(readme.includes(t), `README ${t}`);
    assert.ok(said.includes(t), `화면 ${t}`);
  }
});
test('문서의 링크와 그림이 가리키는 파일이 모두 있다', () => {
  for (const [file, base] of [
    ['README.md', ''],
    ['docs/details.md', 'docs/'],
  ])
    for (const [, u] of read(file).matchAll(/(?:\]\(|src=")((?!https?:|#)[^)"#]+)/g))
      assert.ok(existsSync(new URL(`../${base}${u}`, import.meta.url)), `${file} ${u}`);
});
