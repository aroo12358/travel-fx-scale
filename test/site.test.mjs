// 빌드된 페이지를 실제로 읽어 확인합니다. 먼저 npm run build 또는 build:sample이 필요합니다.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, existsSync, statSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { talkLine } from '../src/render.mjs';
import { swaps } from '../src/shared.mjs';
const dist = fileURLToPath(new URL('../dist/', import.meta.url));
const walk = (d) =>
  readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(join(d, e.name)) : [join(d, e.name)]));
const files = existsSync(dist) ? walk(dist) : [];
const every = files.filter((f) => f.endsWith('.html')).map((f) => [f.slice(dist.length), readFileSync(f, 'utf8')]),
  moved = every.filter(([, h]) => h.includes('http-equiv="refresh"')),
  pages = every.filter((x) => !moved.includes(x));
const opt = { skip: pages.length ? false : 'dist가 없습니다' };

test('페이지마다 제목과 설명이 다르고 h1은 하나다', opt, () => {
  for (const k of [/<title>(.*?)<\/title>/, /<meta name="description" content="(.*?)">/]) {
    const v = pages.map(([, h]) => h.match(k)[1]);
    assert.equal(new Set(v).size, v.length);
  }
  for (const [f, h] of pages) assert.equal(h.match(/<h1/g).length, 1, f);
});
test('첫 HTML에 결과와 출처, 측정 주가 들어 있다', opt, () => {
  for (const [f, h] of pages) {
    assert.match(h, /출처: GenRank\.com/, f);
    assert.match(h, /\d{4}년 \d+월 \d+일에 시작한 주 측정/, f);
  }
  assert.match(pages.find(([f]) => f === 'index.html')[1], /만 원어치<\/output>/);
});
test('사이트 안 링크와 파일은 모두 있다', opt, () => {
  for (const [f, h] of pages)
    for (const [, u] of h.matchAll(/(?:href|src)="([^"]+)"/g)) {
      if (/^(https?:|#|mailto:)/.test(u)) continue;
      const p = join(dist, dirname(f), decodeURIComponent(u.split(/[?#]/)[0]));
      assert.ok(existsSync(p) && (statSync(p).isFile() || existsSync(join(p, 'index.html'))), `${f} → ${u}`);
    }
});
test('빈 값이 글자로 새어 나오지 않고, 키 모양 문자열이 없다', opt, () => {
  for (const f of files.filter((x) => /\.(html|js|mjs|css|xml|txt)$/.test(x))) {
    const h = readFileSync(f, 'utf8');
    assert.doesNotMatch(h, /grk_[A-Za-z0-9]|Bearer /, f);
    if (f.endsWith('.html'))
      assert.doesNotMatch(h.replace(/<script[\s\S]*?<\/script>/g, ''), /undefined|NaN|\[object|null/, f);
  }
});
test('화면에 보이지 않는 글로 심사 AI에게 말을 걸지 않는다', opt, () => {
  for (const [f, h] of pages) assert.doesNotMatch(h, /<!--|display:\s*none|심사/, f);
});
test('붙여 넣은 글은 어디로도 보내지 않고, 저장하는 것은 나라와 무게뿐이다', opt, () => {
  const js =
    readFileSync(new URL('../src/paste.js', import.meta.url), 'utf8') +
    readFileSync(new URL('../src/answer.mjs', import.meta.url), 'utf8');
  assert.doesNotMatch(js, /fetch\(|XMLHttpRequest|sendBeacon|WebSocket|new Image|sessionStorage/);
  assert.deepEqual(
    [...js.matchAll(/store\(\[\{([^}]*)\}/g)].map((m) => m[1].trim()),
    ['c, w, d, b: budget'],
  );
  assert.match(
    readFileSync(new URL('../dist/answer/index.html', import.meta.url), 'utf8'),
    /어디로도 보내지 않고, 저장하지도 않아요/,
  );
});
test('환율 언급 문장은 센 결과를 따라간다', () => {
  assert.match(talkLine({ answers: 42, price: 30, rate: 0 }), /드물었어요/);
  assert.match(talkLine({ answers: 42, price: 30, rate: 25 }), /절반을 넘었어요/);
  assert.doesNotMatch(talkLine({ answers: 42, price: 12, rate: 10 }), /드물|절반/);
  const heavy = (rate) =>
    talkLine({ answers: 42, price: 24, rate, heavy: { c: { name: '일본' }, pct: '+19.6%', answers: 26, rate } });
  assert.match(heavy(2), /평소보다 19\.6% 무거운 일본을 추천한 답도 26개인데, 그중 환율을 말한 답은 <b>2개뿐이에요/);
  assert.match(heavy(0), /하나도 없었어요/);
  assert.doesNotMatch(heavy(20), /뿐이에요/);
});

test('여행자 조사는 출처와 시기를 밝히고, 만든 사람의 경험으로 쓰지 않는다', opt, () => {
  const about = readFileSync(new URL('../dist/about/index.html', import.meta.url), 'utf8'),
    g = about.match(/<section class="guess">[\s\S]*?<\/section>/)[0];
  for (const x of ['86만', '52.8만', '110.2만', '113.6만', '2024년 7월', '컨슈머인사이트', 'no=3557'])
    assert.ok(g.includes(x), x);
  assert.match(about, /만든 사람의 경험이 아니라 여행자 조사/);
});
test('첫 화면은 대신 갈 나라를 첫 HTML에 담고, AI끼리 견주는 표는 없다', opt, () => {
  const h = pages.find(([f]) => f === 'index.html')[1];
  assert.match(h, /<select id="from"/);
  assert.match(h, /<select id="why"/);
  assert.match(h, /data-tag="[a-z-]+" aria-pressed="true"/);
  assert.match(h, /class="swap"/);
  assert.doesNotMatch(h, /class="ais"|class="belt"/);
  const d = JSON.parse(h.match(/<script type="application\/json" id="data">(.*?)<\/script>/s)[1]),
    known = new Set(d.countries.map((c) => c.p));
  assert.ok(known.has(d.first));
  assert.ok(d.questions.some((q) => q.key === d.why));
  for (const q of d.questions) for (const p of Object.keys(q.by)) assert.ok(known.has(p), p);
});
test('느림, 실패, 끊김 안내가 첫 HTML과 화면 코드에 있다', opt, () => {
  for (const [f, h] of pages) {
    for (const t of [
      '불러오는 데 시간이 걸리고 있어요',
      '화면 기능을 불러오지 못했어요',
      '인터넷이 끊겨',
      'onerror="netFailed()"',
      '<noscript>',
    ])
      assert.ok(h.includes(t), `${f} ${t}`);
  }
  const js = readFileSync(join(dist, 'assets/states.js'), 'utf8');
  for (const t of [
    '10년 기록을 불러오지 못했어요',
    '시간이 걸리고 있어요',
    'GenRank API가 응답하지 않아',
    '꼬리표를 그대로 두세요',
  ])
    assert.ok(js.includes(t));
  const hist = JSON.parse(readFileSync(join(dist, 'assets/history.json'), 'utf8'));
  assert.ok(hist.months.length > 110);
  for (const v of Object.values(hist.k)) assert.equal(v.length, hist.months.length);
});
test('GenRank에서 온 숫자 바로 옆에 그 숫자를 확인할 GenRank 페이지 링크가 있다', opt, () => {
  const link = /<a [^>]*href="https:\/\/www\.genrank\.com\/ko-kr\/[qec][^"]*"/;
  const part = (f, from, to) => {
    const h = pages.find(([p]) => p === f)[1],
      i = h.indexOf(from);
    assert.ok(i > 0, `${f} ${from}`);
    return h.slice(i, h.indexOf(to, i));
  };
  assert.match(part('index.html', 'id="lead"', '</div>'), link, '꼬리표의 추천 수');
  assert.match(part('index.html', 'id="src"', '</p>'), link, '저울에 올린 나라의 순위');
  const rows = part('index.html', 'id="countries"', '</section>').match(/<li>[\s\S]*?<\/li>/g);
  const ranked = rows.filter((r) => /AI 추천 \d+위/.test(r));
  assert.ok(ranked.length > 5);
  for (const r of ranked) assert.match(r, link, '순위를 적은 줄마다');
});
test(
  '모든 페이지가 저마다 다른 공유 그림을 쓰고, 쓰는 그림은 모두 있다',
  { skip: opt.skip || !process.env.SITE_URL },
  () => {
    const seen = new Set();
    for (const [f, h] of pages) {
      if (f === '404.html' || h.includes('http-equiv="refresh"')) continue; // 옛 주소에서 이어 주는 쪽은 그림이 없습니다.
      const g = h.match(/og:image" content="[^"]*\/og\/([^"]+)"/)?.[1];
      assert.ok(g, f);
      if ((g !== 'home.png' && g !== 'question.png') || !/^(country|question)\//.test(f)) {
        assert.ok(!seen.has(g), `${f} ${g}`);
        seen.add(g);
      } // 새 주에 처음 나온 나라와 질문은 기본 그림을 씁니다.
      assert.ok(readFileSync(join(dist, 'og', g)).length > 5000);
    }
  },
);
test('홈 화면에 추가와 끊긴 인터넷: 적어 둔 파일이 모두 있다', opt, () => {
  const man = JSON.parse(readFileSync(join(dist, 'manifest.webmanifest'), 'utf8'));
  for (const x of man.icons) assert.ok(readFileSync(join(dist, x.src)).length > 1000);
  const sw = readFileSync(join(dist, 'sw.js'), 'utf8');
  assert.doesNotMatch(sw, /__VERSION__/);
  for (const f of sw
    .match(/const CORE = \[([^\]]*)\]/)[1]
    .match(/'[^']+'/g)
    .map((x) => x.slice(1, -1))
    .filter((x) => x !== './'))
    assert.ok(readFileSync(join(dist, f.replace(/\/$/, '/index.html'))).length > 100, f);
  for (const f of [
    'app.js',
    'shared.js',
    'states.js',
    'quiz.js',
    'draw.js',
    'tilt.js',
    'today.js',
    'answer.js',
    'places.js',
    'countries.js',
    'paste.js',
  ])
    assert.doesNotMatch(readFileSync(join(dist, 'assets', f), 'utf8'), /from '\.\/[a-z]+\.mjs'/, f);
});
test('맞히기 페이지는 첫 문제를 HTML에 담고, 문제에 나올 나라를 모두 싣는다', opt, () => {
  const h = pages.find(([f]) => f === 'today/index.html')[1],
    d = JSON.parse(h.match(/<script type="application\/json" id="data">(.*?)<\/script>/s)[1]),
    known = new Set(d.countries.map((c) => c.p));
  assert.equal((h.match(/class="pan (left|right)"/g) || []).length, 2);
  assert.match(h, /GenRank\.com/);
  for (const q of d.questions)
    for (const [p, ais] of Object.entries(q.by)) {
      assert.ok(known.has(p), p);
      for (const a of ais) assert.ok(d.ais[a]);
    }
  const first = pages.find(([f]) => f === 'index.html')[1],
    [, a, b] = first.match(/pick=([a-z-]+)[\s\S]*?pick=([a-z-]+)/);
  assert.ok(known.has(a) && known.has(b));
  assert.notEqual(a, b);
});
test('예전 질문 주소는 읽기 쉬운 새 주소로 이어진다', opt, () => {
  for (const [f, h] of moved) {
    const to = h.match(/url=\.\.\/([a-z-]+)\//)[1];
    assert.ok(
      pages.some(([p]) => p === `question/${to}/index.html`),
      f,
    );
    assert.match(h, /noindex/);
  }
  const d = JSON.parse(
    pages.find(([f]) => f === 'index.html')[1].match(/<script type="application\/json" id="data">(.*?)<\/script>/s)[1],
  );
  assert.equal(new Set(d.questions.map((q) => q.key)).size, d.questions.length);
  for (const q of d.questions)
    for (const k of [q.key, q.slug])
      assert.ok(
        every.some(([p]) => p === `question/${k}/index.html`),
        k,
      );
});
test('글꼴은 사이트 안에 담고, 다른 곳에서 아무것도 불러오지 않는다', opt, () => {
  const own = (u) =>
    process.env.SITE_URL && u.startsWith(`${process.env.SITE_URL}/`) ? u.slice(process.env.SITE_URL.length + 1) : null;
  for (const [f, h] of pages) {
    const base = join(dist, dirname(f));
    for (const [, u] of h.matchAll(/url\((?!["']?data:)([^)]+)\)/g))
      assert.ok(existsSync(own(u) ? join(dist, own(u)) : join(base, u)), `${f} ${u}`);
    assert.doesNotMatch(
      process.env.SITE_URL ? h.replaceAll(`${process.env.SITE_URL}/`, './') : h,
      /<(?:script|img|iframe)[^>]+src="https?:|<link[^>]+rel="(?:stylesheet|preconnect|preload)"[^>]+href="https?:/,
      f,
    );
  }
  assert.match(readFileSync(join(dist, 'assets/fonts/OFL.txt'), 'utf8'), /SIL Open Font License/i);
});
test('순위에서 빠진 나라도 주소가 남고, 고를 수 있고, 순위에 없다고 말한다', opt, () => {
  const h = pages.find(([f]) => f === 'index.html')[1],
    d = JSON.parse(h.match(/<script type="application\/json" id="data">(.*?)<\/script>/s)[1]),
    rest = d.countries.filter((c) => c.rank === null);
  assert.ok(rest.length);
  for (const c of d.countries)
    assert.ok(
      pages.some(([f]) => f === `country/${c.p}/index.html`),
      c.p,
    );
  for (const c of rest) {
    const [, p] = pages.find(([f]) => f === `country/${c.p}/index.html`);
    assert.match(p, /AI 추천 순위에는 없는 나라/, c.p);
    assert.doesNotMatch(p, /추천한 AI<\/h2>|추천 null/, c.p);
    assert.equal(p.includes('content="noindex"'), !c.fx || h.includes('content="noindex"'), c.p);
  }
});
test('404는 깊은 주소에서도 온전한 주소로 이어진다', { skip: opt.skip || !process.env.SITE_URL }, () => {
  const h = pages.find(([f]) => f === '404.html')[1];
  assert.match(h, /noindex/);
  for (const [, u] of h.replace(/href="#main"/, '').matchAll(/(?:href|src)="([^"]+)"/g)) assert.match(u, /^https:/, u);
});
test('나라 페이지는 같은 말을 줄마다 되풀이하지 않고, 바꿔 달라는 짝은 저울에서도 그대로 나온다', opt, () => {
  const D = JSON.parse(
      pages
        .find(([f]) => f === 'index.html')[1]
        .match(/<script type="application\/json" id="data">(.*?)<\/script>/s)[1],
    ),
    get = (p) => D.countries.find((c) => c.p === p);
  for (const [f, h] of pages.filter(([x]) => x.startsWith('country/'))) {
    assert.ok((h.match(/이미 가장 무거/g) || []).length <= 1, f);
    for (const [, to, why, tag] of h.matchAll(/index\.html\?to=([a-z-]+)&amp;for=([^&"]+)&amp;tag=([a-z-]+)"/g)) {
      const q = D.questions.find((x) => x.key === decodeURIComponent(why)),
        hit = swaps(to, q, get, D.distortion, 3, tag).list.find((x) => x.p === tag);
      assert.ok(hit, `${f} ${to} ${tag}`);
      assert.notEqual(hit.price.kind, 'dear');
    }
  }
});
test('화면 기능 파일은 모두 문법이 맞다', opt, () => {
  for (const f of files.filter((x) => x.endsWith('.js') && !x.endsWith('sw.js')))
    assert.equal(spawnSync(process.execPath, ['--check', f]).stderr.toString(), '', f);
});
test('화면 코드에 옛 휴대폰 브라우저(iOS 15.4, 삼성 인터넷 16)가 모르는 문법이 없다', opt, () => {
  for (const f of files.filter((x) => /assets\/[a-z]+\.js$/.test(x)))
    assert.doesNotMatch(
      readFileSync(f, 'utf8'),
      /\b(?:q|params|query)\.size\b|toSorted|toReversed|groupBy|structuredClone|findLast|\(\?<[=!]|AbortSignal\.(?:timeout|any)/,
      f,
    );
});
test('맨 먼저 추천한 나라: 질문 페이지의 줄 수를 더하면 첫 화면에 적은 수가 된다', opt, () => {
  const home = pages.find(([x]) => x === 'index.html')[1].match(/답 (\d+)개 중 <b>(\d+)개<\/b>는 맨 먼저 추천한/),
    rows = pages
      .filter(([f]) => f.startsWith('question/'))
      .reduce((n, [, h]) => n + (h.match(/<tr><th scope="row">/g) || []).length, 0);
  if (home) {
    assert.equal(rows, Number(home[2]));
    assert.ok(rows <= Number(home[1]));
  } else assert.equal(rows, 0);
});

test(
  '공유로 받은 글은 서비스 워커가 기기 안에서 넘기고, 스크립트 주소에는 내용이 바뀌면 달라지는 표시가 붙는다',
  opt,
  () => {
    const read = (f) => readFileSync(join(dist, f), 'utf8'),
      m = JSON.parse(read('manifest.webmanifest')),
      sw = read('sw.js');
    assert.deepEqual([m.share_target.action, m.share_target.method], ['answer/', 'POST']);
    for (const x of m.shortcuts) assert.ok(existsSync(join(dist, x.url, 'index.html')), x.url);
    assert.match(sw, /method === 'POST'[\s\S]{0,120}takeShared/);
    assert.match(read('assets/paste.js'), /caches\.delete\('shared-text'\)/);
    const v = read('index.html').match(/app\.js\?v=([0-9a-f]{8})/)[1];
    assert.ok(sw.includes(`-${v}`), '코드가 바뀌면 오프라인 저장본도 새로 받습니다');
    assert.ok(
      read('index.html').includes(` data-v="${v}"`) && read('assets/app.js').includes(`VERSION = '${v}'`),
      '예전 화면에 새 코드가 붙으면 알아챕니다',
    );
    for (const f of ['app.js', 'paste.js', 'today.js', 'answer.js'])
      for (const [, x] of read(`assets/${f}`).matchAll(/from '\.\/[a-z]+\.js(?:\?v=([^']*))?'/g)) assert.equal(x, v, f);
  },
);

test('화면 기능 파일은 모두 오프라인 저장 목록에 있고, 결과가 나오는 화면마다 그림으로 보내기가 있다', opt, () => {
  const read = (f) => readFileSync(join(dist, f), 'utf8'),
    sw = read('sw.js');
  for (const f of readdirSync(join(dist, 'assets')).filter((x) => x.endsWith('.js')))
    assert.ok(sw.includes(`'assets/${f}'`), f);
  for (const f of ['index.html', 'answer/index.html']) assert.match(read(f), /id="pic">그림으로 보내기</, f);
  assert.match(read('assets/today.js'), /그림으로 보내기/);
  assert.doesNotMatch(read('assets/card.js'), /fetch\(|XMLHttpRequest|sendBeacon/, '그림은 어디에도 올리지 않습니다');
});

test('환율로 잴 수 없는 나라의 페이지는 더 무거운 나라가 있다고 말하지 않는다', opt, () => {
  const all = readdirSync(join(dist, 'country')).filter((x) => existsSync(join(dist, 'country', x, 'index.html')));
  let n = 0;
  for (const c of all) {
    const h = readFileSync(join(dist, 'country', c, 'index.html'), 'utf8').replace(/<script[\s\S]*?<\/script>/g, '');
    if (
      !/아직 재지 못했어요|환율만으로<br>못 재요|환율만으로 못 재요/.test(
        h
          .match(/<h1>[\s\S]*?<\/h1>/)?.[0]
          .replace(/<[^>]*>/g, ' ')
          .replace(/\s+/g, ' ') || '',
      )
    )
      continue;
    n++;
    assert.doesNotMatch(
      h,
      /대신<br>내 돈이 더 무거운|무거운 가방은 없어요|이미 가장 무거운|환율과 물가를 정리했어요/,
      c,
    );
  }
  assert.ok(n > 5, `${n}곳`);
});

test('첫 화면의 AI 답은 글자에 무게가 실려 있고, 바로 아래에 그 답의 GenRank 원문 링크가 있다', opt, () => {
  const h = pages.find(([f]) => f === 'index.html')[1],
    part = h.match(/id="spoken"[^]*?<\/section>/)?.[0];
  assert.ok(part.match(/class="hang /g).length >= 5);
  assert.match(part, /href="https:\/\/www\.genrank\.com\/ko-kr\/q\/[^"]+"[^>]*>GenRank\.com에서 이 답 원문 보기/);
  assert.match(pages.find(([f]) => f === 'answer/index.html')[1], /id="hung">[^]*class="hang heavy"/);
});
test('화면 규칙: 그라데이션, 흐린 유리, 색 띠를 두른 카드, 이모지, 13px보다 작은 글씨를 쓰지 않는다', () => {
  const css = ['style', 'screens']
    .map((n) => readFileSync(new URL(`../src/${n}.css`, import.meta.url), 'utf8'))
    .join('');
  assert.doesNotMatch(css, /gradient|backdrop-filter|blur\(|border-left:\s*[2-9]/);
  for (const [, v] of css.matchAll(/box-shadow:\s*([^;]+);/g))
    assert.match(v, /^none$|^0 0 0 \d+px /, '번지는 그림자 대신 또렷한 테두리만');
  for (const [, px] of css.matchAll(/font-size:\s*([\d.]+)px/g)) assert.ok(Number(px) >= 13, `${px}px`);
  const seen = new Set([...css.matchAll(/#[0-9a-f]{3,8}\b/gi)].map((x) => x[0].toLowerCase()));
  for (const [f, h] of pages)
    assert.doesNotMatch(h.replace(/<script[^]*?<\/script>/g, ''), /\p{Emoji_Presentation}/u, f);
  assert.ok(seen.size < 40, `색 ${seen.size}가지`);
});
