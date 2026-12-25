// 오늘의 가방 맞히기. 문제와 채점은 quiz.mjs가 하고, 여기서는 저울을 기울이고 기록을 남깁니다.
import { weigh, bagTone, bagScale, esc } from './shared.mjs';
import { smallBag, labelSize } from './draw.mjs';
import { roll, leaning } from './tilt.mjs';
import { scoreCard, sendCard, sendText } from './card.mjs';
import { onReturn } from './states.mjs';
import { daily, answerHtml, askOf, cheer, kst, shareText, streak } from './quiz.mjs';
const $ = (s) => document.querySelector(s),
  all = (s) => [...document.querySelectorAll(s)];
const D = JSON.parse($('#data').textContent),
  by = new Map((D.countries || []).map((c) => [c.p, c])),
  get = (p) => by.get(p),
  qs = new Map((D.questions || []).map((q) => [q.slug, q]));
const date = kst(Date.now()),
  KEY = 'travel-fx-scale:quiz';
const el = (tag, text, cls) => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  e.textContent = text;
  return e;
};
const day = (iso) => {
    const [y, m, d] = iso.split('-').map(Number);
    return [`${y}년 `, `${m}월 ${d}일`];
  },
  week = D.week && day(D.week).join('');
const load = () => {
  try {
    return JSON.parse(localStorage.getItem(KEY)) || {};
  } catch {
    return {};
  }
};
const save = (v) => {
  try {
    localStorage.setItem(KEY, JSON.stringify(v));
  } catch {
    /* 저장을 막은 브라우저에서는 이번 판만 셉니다 */
  }
};
const make = (seed) => daily(D.questions || [], get, D.distortion, seed);
const power = (p) => weigh(get(p), 1, D.distortion).power,
  kind = (p) => weigh(get(p), 1, D.distortion).kind;
/** 가방에 이름을 달고, 답을 고른 뒤에는 색과 크기를 무게에 맞춥니다. */
function dress(box, p, shown) {
  const n = box.querySelector('.name'),
    name = get(p).name;
  n.textContent = name;
  n.setAttribute('font-size', labelSize(name));
  box.querySelector('svg').setAttribute('aria-label', name);
  for (const [k, v] of Object.entries(bagTone(shown ? kind(p) : 'plain')))
    box.querySelector('svg').style.setProperty(k, v);
  box.querySelector('.size').setAttribute('transform', `scale(${shown ? bagScale(power(p)).toFixed(3) : 0.86})`);
}

// 첫 화면의 맛보기: 오늘 날짜의 첫 문제로 바꾸고, 이미 풀었으면 점수를 보여줍니다.
const tease = $('.tease');
if (tease) {
  const said = ['#tease-p', '#tease-go'].map((q) => [$(q), $(q).textContent]);
  const today = () => {
    const date = kst(Date.now()),
      t = make(date)[0],
      s = load();
    for (const [e, text] of said) e.textContent = text;
    if (t)
      for (const a of tease.querySelectorAll('[data-side]')) {
        const p = t[a.dataset.side];
        dress(a, p);
        a.href = `./today/index.html?pick=${p}`;
      }
    if (s.d === date && s.marks?.length) {
      const over = s.marks.length === s.tasks?.length;
      $('#tease-p').textContent = over
        ? `오늘은 ${s.marks.length}개 중 ${s.marks.filter(Boolean).length}개를 맞혔어요. 내일 0시에 새 문제가 나와요.`
        : `오늘 문제를 ${s.marks.length}개까지 풀었어요. 이어서 풀 수 있어요.`;
      $('#tease-go').textContent = over ? '오늘 결과 다시 보기' : '이어서 풀기';
    }
  };
  today();
  onReturn(today); // 다음 날 돌아왔거나, 문제를 풀고 뒤로 왔을 때
}

const board = $('#board');
if (board) {
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches,
    buzz = (ms) => {
      try {
        navigator.vibrate?.(ms);
      } catch {
        /* 진동을 막은 브라우저 */
      }
    };
  const saved = load(),
    usable = (t) => get(t.left) && get(t.right) && qs.has(t.slug) && D.ais[t.ai];
  let practice = 0,
    last = saved.last || null,
    tasks = make(date),
    marks = [],
    open = false;
  if (saved.d === date && saved.tasks?.length && saved.tasks.every(usable)) {
    // 풀던 문제는 그사이 환율이 바뀌었어도 그대로 이어서 풉니다.
    tasks = saved.tasks.map((t) => {
      const heavy = power(t.left) > power(t.right) ? t.left : t.right;
      return { ...t, heavy, light: heavy === t.left ? t.right : t.left };
    });
    marks = saved.marks || [];
  }
  const keep = () => {
    if (!practice) save({ d: date, tasks, marks, last });
  };
  const dots = () => {
    $('#marks').replaceChildren(
      ...tasks.map((_, i) => {
        const li = el('li', '', i < marks.length ? (marks[i] ? 'hit' : 'miss') : i === marks.length ? 'now' : '');
        li.setAttribute(
          'aria-label',
          `${i + 1}번 ${i < marks.length ? (marks[i] ? '맞음' : '틀림') : i === marks.length ? '지금 문제' : '남은 문제'}`,
        );
        return li;
      }),
    );
  };
  const tilt = (deg) => {
    board.style.setProperty('--r', `${deg}deg`);
    board.style.setProperty('--t', `${(Math.sin((deg * Math.PI) / 180) * board.clientWidth) / 4}px`);
  };
  // 휴대폰을 가로로 눕히면 해설과 버튼이 화면 밖에 나옵니다. 다 보이는 화면에서는 움직이지 않습니다.
  const reveal = (e) => {
    const { top, bottom } = e.getBoundingClientRect();
    if (top < 0 || bottom > innerHeight) e.scrollIntoView({ block: 'nearest', behavior: still ? 'auto' : 'smooth' });
  };
  const button = (text, on, cls = '') => {
    const b = el('button', text, cls);
    b.type = 'button';
    b.addEventListener('click', on);
    return b;
  };
  // 휴대폰을 저울처럼 기울여 고르기. 손가락으로 쓰는 기기에서만, 사람이 켰을 때만 기울기를 읽습니다. 값은 화면 밖으로 나가지 않습니다.
  const lean = leaning(),
    Sensor = window.DeviceOrientationEvent,
    able = Boolean(Sensor) && window.isSecureContext && matchMedia('(pointer: coarse)').matches;
  let tilting = false,
    heard = false;
  const read = (e) => {
    if (e.beta === null || e.gamma === null) return;
    heard = true;
    if (!open) return;
    const deg = roll(e.beta, e.gamma, screen.orientation?.angle ?? window.orientation ?? 0),
      s = lean.feed(deg, performance.now());
    tilt(Math.max(-9, Math.min(9, deg * 0.4)));
    for (const b of all('.pan')) b.classList.toggle('lean', b.dataset.side === s.side);
    if (s.picked) choose(s.picked);
  };
  const guide = (t) => $('#told').replaceChildren(el('p', t, 'say'));
  function tiltOff(why) {
    tilting = false;
    removeEventListener('deviceorientation', read);
    board.classList.remove('live');
    if (open) {
      tilt(0);
      offer();
      guide(why || '더 무거울 것 같은 가방을 눌러보세요.');
    }
  }
  async function tiltOn() {
    try {
      if (Sensor.requestPermission && (await Sensor.requestPermission()) !== 'granted') throw new Error('denied');
    } catch {
      return tiltOff('기울기를 읽도록 허락받지 못했어요. 가방을 눌러 골라주세요.');
    }
    tilting = true;
    heard = false;
    lean.reset();
    board.classList.add('live');
    addEventListener('deviceorientation', read);
    offer();
    guide('휴대폰을 저울처럼 들고, 더 무거울 것 같은 쪽으로 기울인 채 잠깐 멈춰보세요.');
    setTimeout(() => {
      if (tilting && !heard) tiltOff('이 기기에서는 기울기를 읽지 못해요. 가방을 눌러 골라주세요.');
    }, 1500);
  }
  function offer() {
    $('#after').replaceChildren(
      ...(able
        ? [tilting ? button('눌러서 고르기', () => tiltOff(), 'dim') : button('휴대폰을 기울여 고르기', tiltOn, 'dim')]
        : []),
    );
  }
  function ask(keyboard) {
    if (marks.length >= tasks.length) return finish();
    const t = tasks[marks.length];
    open = true;
    lean.reset();
    board.classList.toggle('live', tilting);
    tilt(0);
    dots();
    $('#over').hidden = true;
    $('#play').hidden = false;
    $('#ask').textContent = '어느 가방이 더 무거울까?';
    $('#whose').textContent = '';
    $('#whose').insertAdjacentHTML('afterbegin', askOf(qs.get(t.slug).text, D.ais[t.ai]));
    for (const b of all('.pan')) {
      const p = t[b.dataset.side];
      dress(b, p);
      b.querySelector('.plate').textContent = '?';
      b.querySelector('.plate').setAttribute('aria-hidden', 'true');
      b.removeAttribute('aria-pressed');
      b.disabled = false;
      b.classList.remove('picked', 'heavy', 'lean');
      const g = b.querySelector('.drop');
      g.classList.remove('go');
      g.getBoundingClientRect();
      g.classList.add('go');
    }
    if (marks.length) reveal(board);
    if (keyboard === true) $('.pan.left').focus({ preventScroll: true });
    if (marks.length)
      guide(
        tilting
          ? '이번에는 어느 쪽일까요? 수평으로 들었다가 더 무거울 것 같은 쪽으로 기울여 보세요.'
          : '이번에는 어느 쪽일까요? 더 무거울 것 같은 가방을 눌러보세요.',
      );
    offer();
    $('#done').textContent = '';
    $('#proof').textContent = `${week} 주 측정, 출처: GenRank.com`;
    $('#round').textContent = practice ? `연습 ${practice}` : `${day(date)[1]} 문제`;
  }
  function choose(side, keyboard) {
    if (!open) return;
    open = false;
    board.classList.remove('live');
    const t = tasks[marks.length],
      right = t[side] === t.heavy,
      gap = 100 * Math.abs(power(t.left) - power(t.right)),
      q = qs.get(t.slug);
    marks.push(right);
    if (marks.length === tasks.length && !practice) last = { d: date, run: streak(last, date) };
    keep();
    dots();
    for (const b of all('.pan')) {
      const p = t[b.dataset.side];
      dress(b, p, true);
      b.querySelector('.plate').removeAttribute('aria-hidden');
      b.querySelector('.plate').textContent = `${weigh(get(p), 100, D.distortion).worth}만`;
      b.setAttribute('aria-pressed', String(b.dataset.side === side));
      b.classList.toggle('picked', b.dataset.side === side);
      b.classList.toggle('heavy', p === t.heavy);
      b.classList.remove('lean');
    }
    tilt((t.heavy === t.left ? -1 : 1) * (4 + Math.min(9, gap * 0.3)));
    setTimeout(() => buzz(Math.round(20 + Math.min(110, gap * 3.5))), still ? 0 : 260);
    $('#told').innerHTML = `<p class="say">${answerHtml(t, right, get, D.distortion)}</p>`; // 나라 이름은 quiz.mjs가 이스케이프합니다.
    const more = el('a', 'GenRank에서 이 답 보기', 'ext');
    more.href = q.url;
    more.target = '_blank';
    more.rel = 'noopener';
    $('#proof').replaceChildren(`${week} 주 측정, 출처: GenRank.com. `, more);
    const next = button(marks.length === tasks.length ? '결과 보기' : '다음 문제', (e) => ask(e.detail === 0));
    $('#after').replaceChildren(next);
    reveal($('#after'));
    if (keyboard) next.focus({ preventScroll: true });
  }
  function finish() {
    const hit = marks.filter(Boolean).length,
      past = kst(Date.now()) !== date; // 풀다가 0시를 넘겼을 때
    dots();
    open = false;
    $('#play').hidden = true;
    $('#over').hidden = false;
    $('#ask').textContent = `${practice ? '연습 ' : ''}${tasks.length}개 중 ${hit}개 맞혔어요`;
    $('#whose').textContent =
      `${cheer(hit, tasks.length)}.${!practice && last?.d === date && last.run > 1 ? ` ${last.run}일째 이어서 풀었어요.` : ''}`;
    $('#recap').replaceChildren(
      ...tasks.map((t, i) => {
        const li = el('li', '', marks[i] ? 'hit' : 'miss'),
          a = el('a', ''),
          side = (p) => {
            const s = el('span', '', p === t.heavy ? 'heavy' : '');
            s.innerHTML = `${smallBag(kind(p), bagScale(power(p)))}<span>${esc(get(p).name)}<b>${weigh(get(p), 100, D.distortion).worth}만</b></span>`;
            return s;
          };
        a.href = `../index.html?${new URLSearchParams({ to: t.light, for: qs.get(t.slug).key, tag: t.heavy })}`;
        a.append(side(t.left), side(t.right), el('i', marks[i] ? '맞음' : '틀림'));
        li.append(a);
        return li;
      }),
    );
    $('#told').replaceChildren(
      el(
        'p',
        practice
          ? '연습은 오늘 점수에 들어가지 않아요.'
          : past
            ? '그사이 0시가 지나 새 문제 다섯 개가 나왔어요.'
            : '내일 0시에 새 문제 다섯 개가 나와요. 줄을 누르면 그 나라를 저울에 올려볼 수 있어요.',
        'say',
      ),
    );
    $('#proof').textContent = `${week} 주 측정, 출처: GenRank.com. 환율 ${day(D.fxAsOf).join('')} 기준`;
    const home = el('a', '내 여행지 재보기');
    home.href = '../index.html';
    $('#after').replaceChildren(
      ...(past ? [button('새 문제 풀기', () => location.reload())] : []),
      ...(practice ? [] : [button('점수 보내기', send), button('그림으로 보내기', sendPic)]),
      home,
      button(
        '연습 문제 더 풀기',
        () => {
          practice += 1;
          tasks = make(`${date}#${practice}`);
          marks = [];
          ask();
          $('#ask').scrollIntoView({ block: 'center' });
        },
        'dim',
      ),
    );
  }
  const sendPic = () => {
    const [, m, d] = date.split('-').map(Number);
    return sendCard(
      () =>
        scoreCard(
          {
            title: `${m}월 ${d}일, 오늘의 가방 맞히기`,
            big: '같은 100만 원, 어디서 더 무거울까요?',
            small: '날마다 새 문제 다섯 개',
            fxAsOf: D.fxAsOf,
            name: `quiz-${date}`,
          },
          marks,
        ),
      (t) => {
        $('#done').textContent = t;
      },
    );
  };
  const send = () =>
    sendText(
      '오늘의 가방 맞히기',
      `${shareText(date, marks)}\n${new URL('.', location.href).href}`,
      (t) => ($('#done').textContent = t),
      '점수와 주소를 복사했어요. 답은 들어 있지 않으니 마음 놓고 보내세요.',
    );
  for (const b of all('.pan')) b.addEventListener('click', (e) => choose(b.dataset.side, e.detail === 0));
  addEventListener('resize', () => {
    if (!open && !$('#play').hidden) tilt(parseFloat(board.style.getPropertyValue('--r')) || 0);
  });
  ask();
  // 다음 날 돌아오면 새 문제로 바꿉니다. 풀던 판은 끝까지 풀고 결과까지 볼 수 있게 둡니다.
  onReturn(() => {
    if (kst(Date.now()) !== date && (!marks.length || !$('#over').hidden)) location.reload();
  });
  // 첫 화면에서 가방을 누르고 왔으면 그 답으로 바로 저울을 기울입니다.
  const pick = new URLSearchParams(location.search).get('pick'),
    t = tasks[0],
    side = t && ['left', 'right'].find((s) => t[s] === pick);
  if (pick) {
    try {
      history.replaceState(null, '', location.pathname);
    } catch {
      /* 파일로 열었을 때 */
    }
  }
  if (side && !marks.length) setTimeout(() => choose(side), still ? 0 : 650);
}
