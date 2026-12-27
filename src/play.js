// 10년 돌려보기: 달마다 가방의 크기와 가장 무거운 나라를 바꿔 보여줍니다. 숫자는 HTML에 적힌 것만 씁니다(decade.mjs).
import { askedDecade, atLine, laneBag, laneWorth, leaders, pastedDecade } from './decade.mjs';
import { loadRecord } from './states.mjs';
import { sendText } from './card.mjs';
const $ = (s) => document.querySelector(s);
const box = $('#decade'),
  still = matchMedia('(prefers-reduced-motion: reduce)');
let lanes = [],
  top = [],
  shown = 0,
  timer = 0,
  played = false;
const stop = () => {
  cancelAnimationFrame(timer);
  timer = 0;
  if ($('#play')) $('#play').textContent = '10년 돌려보기';
};
const month = (i) => {
  const [y, m] = $('#lanes').dataset.from.split('-').map(Number),
    n = y * 12 + m - 1 + i;
  return `${Math.floor(n / 12)}-${String((n % 12) + 1).padStart(2, '0')}`;
};
function show(i) {
  shown = i;
  lanes.forEach((x, n) => {
    const k = x.k[i];
    x.li.classList.toggle('ahead', n === top[i]);
    if (!k) return;
    x.li.querySelector('.mini').innerHTML = laneBag(k);
    x.li.querySelector('span small').textContent = laneWorth(k);
  });
  $('#lanes').style.setProperty('--t', i / (top.length - 1));
  $('#month').value = i;
  const x = lanes[top[i]];
  $('#at').innerHTML = atLine(
    month(i),
    { name: x.name, k: x.k[i] },
    top.slice(0, i + 1).filter((t, n) => n && t !== top[n - 1]).length,
  );
  $('#month').setAttribute('aria-valuetext', $('#at').textContent);
}
function run() {
  const from = shown >= top.length - 1 ? 0 : shown,
    begun = performance.now();
  $('#play').textContent = '멈추기';
  const step = (now) => {
    const i = Math.min(top.length - 1, from + Math.floor((now - begun) / 75));
    if (i !== shown || i === from) show(i);
    if (i === top.length - 1) return stop();
    timer = requestAnimationFrame(step);
  };
  timer = requestAnimationFrame(step);
}
/** HTML에 적힌 줄을 읽고 손잡이와 단추를 켭니다. */
function wire() {
  stop();
  if (!$('#lanes')) return;
  lanes = [...$('#lanes').children].map((li) => ({
    li,
    name: li.querySelector('b').textContent,
    k: li.dataset.k.split(' ').map((v) => Number(v) || null),
  }));
  top = leaders(lanes.map((x) => x.k));
  shown = top.length - 1;
  $('#month').disabled = false;
  $('#month').addEventListener('input', (e) => {
    stop();
    played = true;
    show(Number(e.target.value));
  });
  $('#play').hidden = still.matches; // 움직임을 줄인 화면에서는 손잡이로만 봅니다
  $('#tell').hidden = false;
  $('#tell').addEventListener('click', () => {
    const u = new URL(location.href);
    if (D.page === 'home') u.pathname = u.pathname.replace(/(index\.html)?$/, `question/${$('#why').value}/`); // 첫 화면의 10년은 질문 페이지에 그대로 있습니다
    if (D.page !== 'answer') u.search = '';
    u.hash = 'decade';
    sendText(
      '10년 돌려보기',
      `${$('#lanes').dataset.say}\n${u.href}`,
      (t) => {
        $('#told10').textContent = t;
      },
      '글을 복사했어요. 메신저에 붙여 넣으세요.',
    );
  });
  $('#play').addEventListener('click', () => {
    played = true;
    if (timer) stop();
    else run();
  });
}
wire();
// 화면에 다 들어오면 한 번 저절로 돌고, 벗어나면 멈춥니다.
if (box)
  new IntersectionObserver(
    ([e]) => {
      if (!e.isIntersecting) stop();
      else if (e.intersectionRatio > 0.7 && !played && !still.matches && $('#lanes')) {
        played = true;
        run();
      }
    },
    { threshold: [0, 0.75] },
  ).observe(box);

const D = JSON.parse($('#data').textContent),
  by = new Map(D.countries.map((c) => [c.p, c])),
  get = (p) => by.get(p);
let h = null; // 10년 기록
const put = (html) => {
  box.hidden = !html; // 다시 그릴 수 없으면 앞의 답이나 질문을 남겨 두지 않습니다
  if (!html) return stop();
  box.firstElementChild.innerHTML = html;
  wire();
};
// 첫 화면: 여행 이유를 바꾸면 그 질문으로 다시 그립니다. 10년 기록은 app.js가 받아서 알려 줍니다.
const why = $('#why');
if (box && why) {
  let drawn = D.why;
  const redraw = () => {
    if (why.value === drawn) return;
    if (!h) return put('');
    drawn = why.value;
    put(
      askedDecade(
        D.questions.find((x) => x.key === drawn),
        get,
        h,
        D.distortion,
      ),
    );
  };
  why.addEventListener('change', () => {
    if (why.value === drawn) box.hidden = !$('#lanes');
    redraw();
  });
  addEventListener('record', (e) => {
    h = e.detail;
    redraw();
  });
  redraw();
}
// 받은 AI 답: 붙여 넣은 답에 나온 나라로 다시 그립니다. 기록은 처음 필요할 때 한 번만 받습니다.
if (box && D.page === 'answer') {
  let ids = '',
    asking = null;
  const drawn = [...box.querySelectorAll('[data-k]')].length ? box.dataset.of : '';
  const say = (text, retry) => {
    if (h) return;
    put(`<p class="intro">${text}</p>`);
    if (!retry) return;
    const b = document.createElement('button');
    b.id = 'retry';
    b.type = 'button';
    b.textContent = '다시 시도';
    b.addEventListener('click', () => paint());
    box.firstElementChild.append(b);
  };
  const paint = async () => {
    if (!ids) return put('');
    asking ||= loadRecord(new URL(`${document.body.dataset.root}assets/history.json`, location.href), say);
    const got = await asking;
    if (!got) return void (asking = null);
    h = got;
    if (!ids) return put(''); // 받는 사이 글을 지웠습니다
    put(pastedDecade(ids.split(',').map(get), h, D.distortion));
  };
  addEventListener('weighed', (e) => {
    const next = e.detail.join();
    if (next === ids || (!ids && next === drawn)) return void (ids = next);
    ids = next;
    paint();
  });
}
