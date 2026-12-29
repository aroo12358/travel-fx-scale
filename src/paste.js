// 받은 AI 답 달아보기. 글은 이 화면 안에서만 읽고, 주소와 저장소에는 나라 이름만 남깁니다.
import {
  findPlaces,
  findAbsent,
  judge,
  basis,
  verdict,
  boardHtml,
  rowsHtml,
  moreHtml,
  askBack,
  opening,
  RATE,
} from './answer.mjs';
import { clampBudget, display, gain, hang, josa, one, whole, keptAnswers } from './shared.mjs';
import { hungNames, hungText } from './words.mjs';
import { copyText, sendCard, sendText, wordsCard } from './card.mjs';
const $ = (s) => document.querySelector(s);
const D = JSON.parse($('#data').textContent),
  by = new Map(D.countries.map((c) => [c.p, c])),
  get = (p) => by.get(p);
const KEY = 'travel-fx-scale:answers',
  box = $('#answer'),
  root = document.body.dataset.root;
const store = (v) => {
  try {
    localStorage.setItem(KEY, JSON.stringify(v));
    return true;
  } catch {
    return false;
  }
};
const done = (t) => {
  $('#done').textContent = '';
  setTimeout(() => {
    $('#done').textContent = t;
  }, 60);
};
const ids = (j) => j.rows.map((x) => x.p);
const dayOf = (iso) => {
  const [, m, d] = iso.split('-').map(Number);
  return `${m}월 ${d}일`;
};
const example = findPlaces(box.placeholder);
let budget = clampBudget(new URLSearchParams(location.search).get('krw')) || 100,
  list = example,
  now = null; // null이면 붙여 넣은 글에서 나라를 찾지 못한 상태
const promise = $('#private').textContent;

/** 주소에 적힌 나라들. 답에 나온 순서대로 적혀 있습니다. */
const fromUrl = () =>
  (new URLSearchParams(location.search).get('c') || '')
    .split(',')
    .filter((p) => by.has(p))
    .slice(0, 40)
    .map((p) => ({ p, by: '', city: false }));
const address = () => {
  const q = [list === example ? '' : `c=${ids(now).join(',')}`, budget === 100 ? '' : `krw=${budget}`]
    .filter(Boolean)
    .join('&');
  return location.pathname + (q && `?${q}`);
};

/** 붙여 넣은 글이 있으면 그 글에, 주소로 열었으면 나라 이름에 무게를 싣습니다. */
const hungHtml = () =>
  box.value.trim() || list === example
    ? hungText(box.value.trim() || box.placeholder, get, budget, D.distortion)
    : hungNames(
        now.rows.map((x) => x.c),
        budget,
        D.distortion,
      );
// 아래 문구는 모두 answer.mjs가 만들고, 나라 이름은 이 사이트의 표에 있는 것만 씁니다. 붙여 넣은 글에서 가져오는 도시 이름은 그 안에서 이스케이프합니다.
function draw(head) {
  $('#done').textContent = ''; // 앞의 답이나 예산으로 한 일의 알림
  now = judge(list, get, D.distortion);
  const sum = keptAnswers().find((k) => k.c.join() === ids(now).join());
  if (head) $('#head').textContent = head;
  $('#hung').innerHTML = hungHtml();
  if (head) hang($('#hung')); // 예산만 바꿀 때는 다시 떨어뜨리지 않습니다
  $('#board').innerHTML = boardHtml(now, budget, D.distortion);
  $('#told').innerHTML =
    `<p class="say">${verdict(now, budget, D.distortion)}</p>${box.value.trim() && now.first ? `<p class="src">${RATE.test(box.value) ? '이 답은 환율도 말했어요.' : '이 답에는 환율 이야기가 없어요.'}${skipped()}</p>` : ''}`;
  $('#basis').textContent = basis(now);
  $('#rows').innerHTML = rowsHtml(now, budget, D.distortion, root, sum?.w);
  $('#more').innerHTML = moreHtml(now, D.countries, budget, D.distortion, root);
  $('#listed').hidden = $('#how').hidden = false;
  dispatchEvent(new CustomEvent('weighed', { detail: ids(now) })); // play.js가 이 나라들로 10년을 돌립니다
  $('#after').hidden = !now.first;
  $('#clear').hidden = !box.value.trim();
  try {
    history.replaceState(null, '', address());
  } catch {
    /* 파일로 열었을 때 */
  }
}
const skipped = () => {
  const x = findAbsent(box.value);
  return x.length ? ` 이 저울에 없는 곳은 뺐어요: ${x.slice(0, 5).join(', ')}` : '';
};
function read(move) {
  const t = box.value.trim(),
    found = findPlaces(t).filter((x) => by.has(x.p));
  $('#done').textContent = '';
  if (!t) {
    list = example;
    draw('예시 답을 달아본 결과');
    return;
  }
  $('#private').textContent = promise;
  if (!found.length) {
    now = null;
    $('#head').textContent = '나라를 찾지 못했어요';
    $('#clear').hidden = false;
    $('#board').innerHTML = $('#hung').innerHTML = '';
    $('#how').hidden = true;
    $('#after').hidden = $('#listed').hidden = true;
    dispatchEvent(new CustomEvent('weighed', { detail: [] }));
    $('#told').innerHTML = /^https?:\/\/\S+$/.test(t)
      ? '<p class="say">대화 링크만으로는 답을 읽을 수 없어요. 답의 글을 복사해서 붙여 넣어 주세요.</p>'
      : '<p class="say">나라나 도시 이름이 든 답을 붙여 넣어 주세요. 이름이 있는데도 못 찾았다면 나라 이름으로 바꿔 적어 주세요.</p>';
    const s = skipped();
    if (s) $('#told').append(el('p', s.trim(), 'src'));
    return;
  }
  list = found;
  draw(`답에서 나라 ${found.length}곳을 찾았어요`);
  if (move) {
    $('#weighed').scrollIntoView({ block: 'start' });
    $('#head').focus({ preventScroll: true });
  }
}
let wait;
box.addEventListener('input', (e) => {
  clearTimeout(wait);
  wait = setTimeout(() => read(e.inputType === 'insertFromPaste'), 250);
});
$('#paste').addEventListener('click', async () => {
  try {
    const t = await navigator.clipboard.readText();
    if (!t.trim()) throw new Error('빈 클립보드');
    box.value = t.slice(0, 30000);
    read(true);
  } catch {
    box.focus();
    $('#private').textContent =
      '이 버튼으로는 복사한 글을 가져오지 못했어요. 칸을 길게 누르거나 Ctrl+V로 붙여 넣어 주세요.';
  }
});
$('#clear').addEventListener('click', () => {
  box.value = '';
  read();
  box.focus();
});
addEventListener('budget', (e) => {
  budget = e.detail;
  if (now) draw();
});

$('#back').addEventListener('click', () => {
  const line = askBack(now, budget, D.distortion, D.fxAsOf);
  copyText(line).then(
    () => done('질문을 복사했어요. 답을 준 AI에 이어서 붙여 넣으면 환율까지 따져서 다시 알려줘요.'),
    () => {
      const quote = document.createElement('blockquote');
      quote.textContent = line;
      $('#done').replaceChildren('글을 골라 뒀어요. 길게 눌러 복사해 주세요.', quote);
      getSelection().selectAllChildren(quote);
    },
  );
});
$('#share').addEventListener('click', () => {
  const url = new URL(address(), location.href).href,
    f = now.first.c,
    text = now.top
      ? `${opening(now)}, 지금은 ${now.top.c.name}에서 ${whole(budget)}만 원이 ${gain(f, now.top.c, budget, D.distortion)}만 원어치 더 무거워요`
      : `${opening(now)}, ${whole(budget)}만 원이 지금 ${display(f, budget, D.distortion)}`;
  sendText('여행 환율 저울', `${text}\n${url}`, done, '결과와 주소를 복사했어요. 주소에는 나라 이름만 들어 있어요.');
});

$('#pic').addEventListener('click', () =>
  sendCard(
    () =>
      wordsCard(
        {
          title: now.rows[0] === now.first ? 'AI가 준 답을 저울에 달면' : opening(now),
          big: now.top
            ? `${now.top.c.name}에서 ${gain(now.first.c, now.top.c, budget, D.distortion)}만 원어치 더 무거워요`
            : `${now.first.c.name}에서는 ${display(now.first.c, budget, D.distortion)}`,
          small: `${now.top ? `맨 먼저 말한 ${josa(now.first.c.name, '과', '와')} 견준 값, ` : ''}${whole(budget)}만 원 기준`,
          fxAsOf: D.fxAsOf,
          name: now.first.p,
          credit: '나라 이름은 받은 AI 답에서 찾았어요',
        },
        now.ok.slice(0, 8).map((x) => ({
          name: x.c.name,
          kind: x.r.kind,
          power: x.r.power,
          text: display(x.c, budget, D.distortion).replace(' 원어치', ''),
        })),
      ),
    done,
  ),
);

// 맡겨두기: 나라 이름과 그날의 무게만 이 브라우저에 남깁니다.
$('#keep').addEventListener('click', () => {
  const c = ids(now),
    w = Object.fromEntries(now.ok.map((x) => [x.p, Math.round(1e4 * x.r.power) / 1e4])),
    d = new Date(Date.now() + 9 * 36e5).toISOString().slice(0, 10);
  done(
    store([{ c, w, d, b: budget }, ...keptAnswers().filter((k) => k.c.join() !== c.join())].slice(0, 5))
      ? '맡아둘게요. 이 브라우저로 다시 오면 그사이 어느 나라가 무거워졌는지 알려드려요.'
      : '이 브라우저는 저장을 막아 둬서 맡길 수 없어요. 결과 보내기로 주소를 남겨 주세요.',
  );
});
const el = (tag, text, cls) => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  e.textContent = text;
  return e;
};
function showKept() {
  $('.kept')?.remove();
  const all = keptAnswers().filter((k) => k.c?.some((p) => by.has(p)));
  if (!all.length) return;
  const sec = el('section', '', 'kept'),
    wrap = el('div', '', 'wrap'),
    ul = el('ul');
  wrap.append(el('h2', '맡겨둔 답'), ul);
  sec.append(wrap);
  for (const k of all) {
    const j = judge(
        k.c.map((p) => ({ p })),
        get,
        D.distortion,
      ),
      li = el('li'),
      a = el('a', `${j.rows[0].c.name}${j.rows.length > 1 ? ` 외 ${j.rows.length - 1}곳` : ''}`),
      p = el('p', `${dayOf(k.d)}에 맡겼어요. `);
    a.href = `?c=${k.c.join(',')}${k.b === 100 ? '' : `&krw=${k.b}`}`;
    const moved = j.ok
      .filter((x) => k.w[x.p])
      .map((x) => ({ x, d: Math.round(10 * k.b * (x.r.power - k.w[x.p])) / 10 }))
      .sort((m, n) => Math.abs(n.d) - Math.abs(m.d))[0];
    p.append(
      el(
        'b',
        !moved || Math.abs(moved.d) < 0.1
          ? '아직 모두 그대로예요.'
          : `${josa(moved.x.c.name, '이', '가')} 그사이 ${one(Math.abs(moved.d))}만 원어치 ${moved.d > 0 ? '무거워졌어요.' : '가벼워졌어요.'}`,
      ),
    );
    const x = el('button', '찾아가기');
    x.type = 'button';
    x.setAttribute('aria-label', `${a.textContent} 찾아가기(목록에서 지우기)`);
    x.addEventListener('click', () => {
      store(keptAnswers().filter((o) => o.c.join() !== k.c.join()));
      showKept();
      $('.kept button')?.focus({ preventScroll: true });
    });
    li.append(a, p, x);
    ul.append(li);
  }
  $('main').prepend(sec);
}
showKept();
/** 다른 앱에서 공유로 보낸 글. 서비스 워커가 잠깐 맡아 둔 것을 꺼내고 바로 지웁니다. */
async function takeShared() {
  if (new URLSearchParams(location.search).get('from') !== 'share' || !window.caches) return;
  const store = await caches.open('shared-text'),
    r = (await store.keys())[0],
    text = r && (await (await store.match(r)).text()).trim();
  await caches.delete('shared-text');
  if (!text) return;
  box.value = text.slice(0, 30000);
  read(true);
}
takeShared().catch(() => {});
const given = fromUrl();
if (box.value.trim())
  read(); // 새로 불러와도 브라우저가 칸에 글을 남겨 두면 그대로 잽니다
else if (given.length) {
  list = given;
  draw(`주소에 적힌 나라 ${given.length}곳을 달아본 결과`);
} else draw();
