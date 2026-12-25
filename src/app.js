import {
  weigh,
  bagTone,
  clampBudget,
  bagScale,
  one,
  whole,
  gain,
  ro,
  resultHtml,
  display,
  swapHtml,
  swaps,
  rewindText,
  monthLabel,
  askLine,
  weekText,
  heft,
} from './shared.mjs';
import { NOTICE } from './states.mjs';
window.netReady?.(); // 느림 안내를 거둡니다.
const $ = (s) => document.querySelector(s);
const D = JSON.parse($('#data').textContent);
const by = new Map((D.countries || []).map((c) => [c.p, c]));
const params = new URLSearchParams(location.search);
const input = $('#krw');
let budget = clampBudget(params.get('krw')) || 100;
const get = (p) => by.get(p),
  qs = new Map(
    (D.questions || []).flatMap((q) => [
      [q.slug, q],
      [q.key, q],
    ]),
  ); // 예전 주소와 맡긴 기록에는 긴 이름이 남아 있습니다
let from = by.get(params.get('to')) || by.get(D.first); // 가려던 나라
let why = qs.get(params.get('for')) || qs.get(D.why); // 여행 이유
const must = params.get('tag'),
  canWear = (p) => why && swaps(from.p, why, get, D.distortion, 3, p).list.some((x) => x.p === p);
let current = canWear(params.get('tag')) ? by.get(params.get('tag')) : from; // 지금 가방에 달린 꼬리표
const start = !location.search;
let past = null; // 되감은 달의 번호. null이면 지금
const el = (tag, text, cls) => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  e.textContent = text;
  return e;
};

/** 저울 숫자. 글자가 길어도 한 줄에 남도록 줄입니다. */
const read = (t) => {
  const o = $('#readout');
  if (o.textContent === t) return;
  o.textContent = t;
  o.classList.toggle('long', t.length > 9);
};
function draw(drop) {
  if (current && $('#readout')) {
    const r = weigh(current, budget, D.distortion);
    read(display(current, budget, D.distortion));
    // 아래 문구는 모두 빌드 때와 같은 함수가 만들고, 나라 이름과 질문은 그 안에서 이스케이프합니다.
    $('#result').innerHTML = resultHtml(current, budget, D.distortion);
    if (why) {
      const s = swapHtml(from.p, current.p, why, get, budget, D.distortion, must);
      $('#lead').innerHTML = s.lead;
      $('#because').innerHTML = s.why;
      $('#week').innerHTML = weekText(current, budget, D.distortion);
      $('#tags').innerHTML = s.tags;
    }
    $('#bag').setAttribute(
      'transform',
      `translate(180 262) scale(${(r.status === 'ok' ? bagScale(r.power) : 0.86).toFixed(3)})`,
    );
    for (const [k, v] of Object.entries(bagTone(r.kind))) $('svg.bag').style.setProperty(k, v);
    const tag = $('#tag');
    tag.textContent = current.name;
    tag.setAttribute('font-size', current.name.length > 6 ? 13 : current.name.length > 4 ? 16 : 19);
    $('#lift').setAttribute('aria-label', `${current.name} 가방 들어보기`);
    $('#feel').textContent = '가방을 꾹 눌러 들어보세요';
    if (D.src?.[current.p]) $('#src').innerHTML = D.src[current.p]; // 빌드할 때 이스케이프해 둔 문구
    $('#tagday').textContent = '';
    if (why) {
      past = null;
      next();
      rewind();
    }
    if (drop) {
      const g = $('.drop');
      g.classList.remove('go');
      g.getBoundingClientRect();
      g.classList.add('go');
    }
  }
  document.querySelectorAll('[data-worth],[data-list]').forEach((e) => {
    const c = by.get(e.dataset.worth || e.dataset.list),
      r = c && weigh(c, budget, D.distortion);
    if (r?.status === 'ok') e.textContent = e.dataset.worth ? `${r.worth}만` : `${r.worth}만 원어치`;
  });
  document.querySelectorAll('[data-gain]').forEach((e) => {
    const [a, b] = e.dataset.gain.split('|').map(get);
    e.textContent = `${gain(a, b, budget, D.distortion).replace(/^(약 )?/, '$1+')}만`;
  });
  document.querySelectorAll('a[href*="index.html"]').forEach((a) => {
    const [path, hash] = a.getAttribute('href').split('#'),
      [file, query] = path.split('?'),
      q = new URLSearchParams(query);
    if (budget === 100) q.delete('krw');
    else q.set('krw', budget);
    a.setAttribute('href', file + (String(q) && `?${q}`) + (hash ? `#${hash}` : ''));
  });
}
function remember() {
  if (D.page === 'answer') return dispatchEvent(new CustomEvent('budget', { detail: budget })); // 주소는 paste.js가 적습니다
  const q = new URLSearchParams();
  if (budget !== 100) q.set('krw', budget);
  if (why && (from.p !== D.first || why.key !== D.why || current !== from)) {
    q.set('to', from.p);
    q.set('for', why.key);
    if (current !== from) q.set('tag', current.p);
  }
  try {
    history.replaceState(null, '', location.pathname + (String(q) && `?${q}`) + location.hash);
  } catch {
    /* 파일로 열었을 때 */
  }
}
if (input) {
  input.value = budget;
  input.addEventListener('input', () => {
    const v = clampBudget(input.value),
      bad = v === null || Number(input.value) > 9999;
    $('#krw-err').hidden = !bad;
    input.setAttribute('aria-invalid', String(bad));
    if (!bad) {
      budget = v;
      draw();
      remember();
    }
  });
  input.addEventListener('blur', () => {
    input.value = budget;
    $('#krw-err').hidden = true;
    input.removeAttribute('aria-invalid');
  });
}
if (why) {
  const have = new Set([...$('#from').options].map((o) => o.value)),
    group = el('optgroup');
  group.label = '그 밖의 나라';
  group.append(
    ...D.countries
      .filter((c) => !have.has(c.p))
      .sort((a, b) => a.name.localeCompare(b.name, 'ko'))
      .map((c) => {
        const o = el('option', c.name);
        o.value = c.p;
        return o;
      }),
  );
  $('#from').append(group);
  $('#from').value = from.p;
  $('#why').value = why.key;
  $('#from').addEventListener('change', (e) => {
    from = current = by.get(e.target.value);
    draw(true);
    remember();
  });
  $('#why').addEventListener('change', (e) => {
    why = qs.get(e.target.value);
    current = from;
    draw(true);
    remember();
  });
  $('#tags').addEventListener('click', (e) => {
    const b = e.target.closest('[data-tag]');
    if (!b) return;
    current = by.get(b.dataset.tag);
    draw(true);
    remember();
    $(`#tags [data-tag="${current.p}"]`).focus({ preventScroll: true }); // 꼬리표를 다시 그렸으니 초점을 돌려줍니다.
  });
}

/** 받은 주소의 꼬리표가 이번 주에는 조건에 맞지 않으면, 말없이 빼지 않고 알립니다. 다른 꼬리표를 누르면 사라집니다. */
function lost() {
  const t = by.get(must);
  if (why && t && t !== from && current === from)
    $('#lead').append(
      el('p', `주소에 적힌 ${t.name} 꼬리표는 이번 주 답이나 지금 환율로는 조건에 맞지 않아 뺐어요.`, 'local'),
    );
}
// 결과를 본 다음에 할 일
const done = (t) => {
  $('#done').textContent = '';
  setTimeout(() => {
    $('#done').textContent = t;
  }, 60);
};
function next() {
  $('#next-h').textContent = `${ro(current.name)} 정했다면`;
  $('#fly').href = `https://www.google.com/search?q=${encodeURIComponent(`인천 ${current.name} 항공권`)}`;
  $('#ask-line').textContent = askLine(current, why.label, budget, D.distortion);
}
const here = () => {
  const u = new URL(location.pathname, location.href);
  u.search = new URLSearchParams({
    ...(budget === 100 ? {} : { krw: budget }),
    to: from.p,
    for: why.key,
    ...(current === from ? {} : { tag: current.p }),
  });
  return u.href;
};
const copy = (t) =>
  navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject(new Error('복사할 수 없는 브라우저'));

// 가방 맡겨두기: 이 브라우저에만 저장하고, 다시 오면 그사이 달라진 무게를 맨 위에 보여줍니다.
const KEY = 'travel-fx-scale:kept';
const kept = () => {
  try {
    return JSON.parse(localStorage.getItem(KEY)) || [];
  } catch {
    return [];
  }
};
const store = (v) => {
  try {
    localStorage.setItem(KEY, JSON.stringify(v));
    return true;
  } catch {
    return false;
  }
};
const answers = () => {
  try {
    return JSON.parse(localStorage.getItem('travel-fx-scale:answers')).length || 0;
  } catch {
    return 0;
  }
};
function showKept() {
  $('.kept')?.remove();
  const list = kept().filter((k) => by.get(k.c) && by.get(k.f)),
    n = answers();
  if (!list.length && !n) return;
  const box = el('section', '', 'kept'),
    wrap = el('div', '', 'wrap'),
    ul = el('ul');
  wrap.append(el('h2', '맡겨둔 가방'), ul);
  box.append(wrap);
  for (const k of list) {
    const c = by.get(k.c),
      r = weigh(c, k.b, D.distortion),
      li = el('li'),
      a = el('a', c.name),
      was = Math.round(k.b * k.w * 10) / 10,
      now = r.status === 'ok' ? Math.round(k.b * r.power * 10) / 10 : null,
      diff = now === null ? null : Math.round((now - was) * 10) / 10;
    a.href = `?${new URLSearchParams({ ...(k.b === 100 ? {} : { krw: k.b }), ...(qs.get(k.q) ? { to: k.f, for: k.q, ...(k.c === k.f ? {} : { tag: k.c }) } : { to: k.c }) })}`; // 이번 주에 빠진 질문이면 그 나라만 답니다.
    const [, m, d] = k.d.split('-').map(Number),
      p = el('p', `${whole(k.b)}만 원이 ${m}월 ${d}일에는 ${one(was)}만 원어치, `);
    p.append(
      el(
        'b',
        now === null
          ? '지금은 환율로 못 재요.'
          : diff === 0
            ? '지금도 그대로예요.'
            : `지금은 ${one(now)}만 원어치(${diff > 0 ? '+' : '−'}${one(Math.abs(diff))}만)예요.`,
      ),
    );
    const x = el('button', '찾아가기');
    x.type = 'button';
    x.setAttribute('aria-label', `${c.name} 가방 찾아가기(목록에서 지우기)`);
    x.addEventListener('click', () => {
      store(kept().filter((o) => !(o.c === k.c && o.f === k.f && o.q === k.q)));
      showKept();
    });
    li.append(a, p, x);
    ul.append(li);
  }
  if (n) {
    const p = el('p', '', 'kept-answers'),
      a = el('a', `맡겨둔 AI 답 ${n}개 다시 재기`);
    a.href = 'answer/index.html';
    p.append(a);
    wrap.append(p);
  }
  $('main').prepend(box);
}

// 되감기: 10년 기록은 첫 화면을 그린 뒤에 따로 불러옵니다. 느리거나 실패하면 그렇다고 알리고 다시 시도할 수 있게 합니다.
let H = null,
  busy = false;
const say = (t, retry) => {
  const p = $('#then');
  p.replaceChildren(t);
  if (retry) {
    const b = el('button', '다시 시도');
    b.type = 'button';
    b.addEventListener('click', load);
    p.append(' ', b);
  }
};
async function load() {
  if (H || busy) return;
  busy = true;
  say(NOTICE.loading);
  const slow = setTimeout(() => say(NOTICE.slow), 3000),
    stop = new AbortController(),
    limit = setTimeout(() => stop.abort(), 15000);
  try {
    const r = await fetch(new URL(`${document.body.dataset.root}assets/history.json`, location.href), {
      signal: stop.signal,
      cache: 'no-cache',
    });
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    const j = await r.json();
    if (!j.months?.length || !j.k) throw new Error('빈 기록');
    H = j;
    $('#when').max = H.months.length;
    $('#when').value = H.months.length;
    $('#when-from').textContent = monthLabel(H.months[0]);
    rewind();
    // 화면을 열어 둔 사이 새 자료가 배포됐으면 알립니다.
    if (H.fxAsOf > D.fxAsOf || H.week > D.week) {
      const p = el('p', `${NOTICE.newer} `, 'src warn'),
        b = el('button', '새로 보기');
      b.type = 'button';
      b.addEventListener('click', () => location.reload());
      p.append(b);
      $('#src').after(p);
    }
  } catch {
    say(navigator.onLine === false ? NOTICE.offline : NOTICE.failed, true);
  } finally {
    clearTimeout(slow);
    clearTimeout(limit);
    busy = false;
  }
}
function rewind() {
  if (!H) return;
  const s = $('#when'),
    r = weigh(current, budget, D.distortion),
    k = H.k[current.cur],
    ok = r.status === 'ok' && k;
  s.disabled = !ok;
  if (!ok) {
    s.value = s.max;
    return say(NOTICE.norecord);
  }
  if (past === null || k[past] == null) {
    s.value = s.max;
    s.setAttribute('aria-valuetext', '지금');
    // 지금이 가장 무거운 때와 1% 안이면, 거꾸로 가장 가벼웠던 달을 보여줍니다.
    const best = k.indexOf(Math.max(...k.filter(Boolean))),
      now = k[best] <= 1010 * r.power,
      top = now ? k.indexOf(Math.min(...k.filter(Boolean))) : best;
    const b = el('button', `가장 ${now ? '가벼웠던' : '무거웠던'} ${monthLabel(H.months[top])}`);
    b.type = 'button';
    b.addEventListener('click', () => {
      past = top;
      s.value = top;
      scene();
      s.focus({ preventScroll: true });
    });
    return $('#then').replaceChildren(
      now
        ? '지금이 10년 중 거의 가장 무거워요. 손잡이를 밀어 견줘 보세요. '
        : '손잡이를 왼쪽으로 밀면 그때의 무게로 돌아가요. ',
      b,
    );
  }
  scene();
}
function scene() {
  const s = $('#when'),
    power = weigh(current, 1, D.distortion).power,
    then = past === null ? power : H.k[current.cur][past] / 1000;
  read(past === null ? display(current, budget, D.distortion) : `${one(budget * then)}만 원어치`);
  $('#bag').setAttribute('transform', `translate(180 262) scale(${bagScale(then).toFixed(3)})`);
  for (const [k, v] of Object.entries(bagTone(then > 1.03 ? 'heavy' : then < 0.97 ? 'light' : 'even')))
    $('svg.bag').style.setProperty(k, v);
  $('#tagday').textContent = past === null ? '' : H.months[past].replace('-', '. ').replace(' 0', ' ');
  if (past === null) return rewind();
  s.setAttribute('aria-valuetext', monthLabel(H.months[past]));
  $('#then').innerHTML = rewindText(current.name, H.months[past], then, power, budget);
}
/** 결과를 꼬리표 그림(1080×1350)으로 그립니다. 메신저에 주소와 함께 보냅니다. */
async function picture(g) {
  const power = past === null ? weigh(current, 1, D.distortion).power : null,
    W = 1080,
    c = el('canvas'),
    x = c.getContext('2d'),
    svg = $('svg.bag').cloneNode(true);
  c.width = W;
  c.height = 1350;
  svg.querySelectorAll('text').forEach((t) => t.remove());
  svg.setAttribute('width', 390);
  svg.setAttribute('height', 296);
  svg.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  svg.querySelector('.drop').removeAttribute('style');
  const img = new Image();
  img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(new XMLSerializer().serializeToString(svg))}`;
  await img.decode();
  const k = 2.4,
    ox = (W - 390 * k) / 2,
    oy = 905 - 296 * k,
    put = (t, size, y, color, weight = 900) => {
      x.fillStyle = color;
      for (let z = size; z > 20; z -= 2) {
        x.font = `${weight} ${z}px 'Gothic A1', 'Gothic A1 Rest', sans-serif`;
        if (x.measureText(t).width < W - 120) break;
      }
      x.fillText(t, W / 2, y);
    };
  x.textAlign = 'center';
  x.fillStyle = '#57B6E0';
  x.fillRect(0, 0, W, 905);
  x.fillStyle = '#10222E';
  x.fillRect(0, 905, W, 445);
  put(current === from ? `${why.label}, ${current.name}` : `${from.name} 대신 ${current.name}`, 84, 142, '#10222E');
  x.drawImage(img, ox, oy, 390 * k, 296 * k);
  x.save();
  x.translate(ox, oy);
  x.scale(k, k);
  x.translate(180, 262);
  const s = bagScale(power ?? H.k[current.cur][past] / 1000);
  x.scale(s, s);
  x.translate(64, -150);
  x.rotate((8 * Math.PI) / 180);
  x.translate(-64, 150);
  x.fillStyle = '#10222E';
  x.font = `900 ${current.name.length > 6 ? 13 : current.name.length > 4 ? 16 : 19}px 'Gothic A1', 'Gothic A1 Rest', sans-serif`;
  x.fillText(current.name, 86, -126);
  x.restore();
  put(`${whole(budget)}만 원은 ${$('#readout').textContent}`, 74, 1035, '#fff');
  put(
    g
      ? `${g}만 원어치 더 무거워요`
      : past === null
        ? $('#week').textContent || '지금 환율로 달았어요'
        : `${monthLabel(H.months[past])} 환율`,
    50,
    1120,
    '#8FE0FF',
  );
  put('여행 환율 저울  aroo12358.github.io/travel-fx-scale', 34, 1235, '#D5E0E6', 700);
  put(`환율 ${D.fxAsOf} 기준. AI 추천 출처: GenRank.com`, 28, 1285, '#B4C4CD', 500);
  const blob = await new Promise((r) => {
    c.toBlob(r, 'image/png');
  });
  return new File([blob], `${current.p}-travel-fx-scale.png`, { type: 'image/png' });
}
if (why) {
  $('#when').addEventListener('input', (e) => {
    const i = Number(e.target.value),
      k = H.k[current.cur];
    past = i >= H.months.length ? null : i;
    if (past !== null && k[past] == null) past = null;
    scene();
  });
  $('#ask').addEventListener('click', () =>
    copy($('#ask-line').textContent).then(
      () => done('복사했어요. 쓰시는 AI에 붙여 넣으면 환율까지 따져서 일정을 짜줘요.'),
      () => {
        $('.peek').open = true;
        getSelection().selectAllChildren($('#ask-line'));
        done('글을 골라 뒀어요. 길게 눌러 복사해 주세요.');
      },
    ),
  );
  $('#share').addEventListener('click', async () => {
    const g = current === from ? null : gain(from, current, budget, D.distortion),
      text = g
        ? `${why.label}, ${from.name} 대신 ${current.name}: ${whole(budget)}만 원이 ${g}만 원어치 더 무거워요`
        : `${why.label}, ${current.name}: ${whole(budget)}만 원이 ${display(current, budget, D.distortion)}`;
    const file = await picture(g).catch(() => null),
      pic = file && navigator.canShare?.({ files: [file] }) ? { files: [file] } : {};
    if (navigator.share) {
      try {
        await navigator.share({ title: '여행 환율 저울', text: `${text}\n${here()}`, ...pic });
        done('보냈어요.');
      } catch (e) {
        if (e.name !== 'AbortError') done('보내지 못했어요. 주소창의 주소를 복사해 주세요.');
      }
      return;
    }
    await copy(`${text}\n${here()}`).then(
      () => done('결과와 주소를 복사했어요. '),
      () => done('복사하지 못했어요. 주소창의 주소를 복사해 주세요. '),
    );
    if (file)
      setTimeout(() => {
        const a = el('a', '그림으로도 받기');
        a.href = URL.createObjectURL(file);
        a.download = file.name;
        $('#done').append(a);
      }, 80);
  });
  $('#keep').addEventListener('click', () => {
    const r = weigh(current, 1, D.distortion);
    if (r.status !== 'ok') return done(`${current.name} 가방은 무게를 잴 수 없어서 맡아두지 못해요.`);
    const now = new Date(Date.now() + 9 * 36e5).toISOString().slice(0, 10),
      rest = kept().filter((o) => !(o.c === current.p && o.f === from.p && qs.get(o.q) === why));
    done(
      store([{ c: current.p, f: from.p, q: why.key, b: budget, w: r.power, d: now }, ...rest].slice(0, 5))
        ? `${current.name} 가방을 맡아둘게요. 이 브라우저로 다시 오면 그사이 달라진 무게를 맨 위에 적어둘게요.`
        : '이 브라우저는 저장을 막아 둬서 맡길 수 없어요. 결과 보내기로 주소를 남겨 주세요.',
    );
  });
  $('#cal').addEventListener('click', () => {
    const t = new Date();
    t.setDate(t.getDate() + ((8 - t.getDay()) % 7 || 7));
    const day = `${t.getFullYear()}${String(t.getMonth() + 1).padStart(2, '0')}${String(t.getDate()).padStart(2, '0')}`,
      stamp = new Date().toISOString().replace(/[-:]|\.\d+/g, '');
    const ics = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//travel-fx-scale//KO',
      'BEGIN:VEVENT',
      `UID:${stamp}-${current.p}@travel-fx-scale`,
      `DTSTAMP:${stamp}`,
      `DTSTART;TZID=Asia/Seoul:${day}T090000`,
      `DTEND;TZID=Asia/Seoul:${day}T091000`,
      'RRULE:FREQ=WEEKLY;COUNT=4',
      `SUMMARY:${current.name} 환전하기 전에 다시 재보기`,
      `URL:${here()}`,
      `DESCRIPTION:${here()}`,
      'END:VEVENT',
      'END:VCALENDAR',
    ].join('\r\n');
    const a = el('a');
    a.href = URL.createObjectURL(new Blob([ics], { type: 'text/calendar;charset=utf-8' }));
    a.download = `${current.p}.ics`;
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    done('달력 파일을 받았어요. 열면 월요일 아침 9시 알림이 네 번 들어가요.');
  });
  showKept();
  addEventListener('online', load);
  if (document.readyState === 'complete') load();
  else addEventListener('load', load);
}

// 자료가 오래됐으면 숨기지 않고 알립니다.
if (D.fxAsOf && $('#src')) {
  const old = Math.floor((Date.now() - Date.parse(D.fxAsOf)) / 864e5);
  if (old > 10) $('#src').after(el('p', `환율 갱신이 멈춰 ${old}일 전 값을 보여드리고 있어요.`, 'src'));
}

const plot = $('#plot');
if (plot) {
  const S = JSON.parse($('#series').textContent),
    n = S.pts.length,
    t0 = Date.parse(S.pts[0][0]),
    t1 = Date.parse(S.pts[n - 1][0]);
  const X = (i) => S.L + ((Date.parse(S.pts[i][0]) - t0) / (t1 - t0)) * (S.W - S.L - S.R),
    Y = (v) => S.T + ((S.hi - v) / (S.hi - S.lo)) * (S.H - S.T - S.Bm);
  const cross = $('#cross'),
    dot = $('#dot'),
    tip = $('#tip');
  let at = n - 1;
  const show = (i) => {
    at = Math.max(0, Math.min(n - 1, i));
    const [d, v] = S.pts[at],
      x = X(at),
      [y, m, dd] = d.split('-').map(Number);
    cross.setAttribute('x1', x);
    cross.setAttribute('x2', x);
    cross.setAttribute('visibility', 'visible');
    dot.style.left = `${(x / S.W) * 100}%`;
    dot.style.top = `${(Y(v) / S.H) * 100}%`;
    tip.replaceChildren(`${y}년 ${m}월 ${dd}일`, el('b', `${one(v)}만 원어치`));
    tip.hidden = false;
    const px = (x / S.W) * plot.clientWidth;
    tip.style.left = `${Math.max(0, Math.min(plot.clientWidth - tip.offsetWidth, px + (px > plot.clientWidth / 2 ? -tip.offsetWidth - 12 : 12)))}px`;
  };
  const hide = () => {
    tip.hidden = true;
    cross.setAttribute('visibility', 'hidden');
    const v = S.pts[n - 1][1];
    dot.style.left = `${(X(n - 1) / S.W) * 100}%`;
    dot.style.top = `${(Y(v) / S.H) * 100}%`;
    at = n - 1;
  };
  const move = (e) => {
    const r = plot.getBoundingClientRect(),
      x = ((e.clientX - r.left) / r.width) * S.W,
      t = t0 + ((x - S.L) / (S.W - S.L - S.R)) * (t1 - t0);
    let lo = 0,
      hi = n - 1;
    while (lo < hi) {
      const k = (lo + hi) >> 1;
      if (Date.parse(S.pts[k][0]) < t) lo = k + 1;
      else hi = k;
    }
    show(lo);
  };
  plot.addEventListener('pointermove', move);
  plot.addEventListener('pointerdown', move);
  plot.addEventListener('pointerleave', hide);
  plot.addEventListener('blur', hide);
  plot.addEventListener('keydown', (e) => {
    const s = { ArrowLeft: -4, ArrowRight: 4, Home: -n, End: n }[e.key];
    if (s) {
      e.preventDefault();
      show(at + s);
    }
  });
}

// 들어보기: 가방을 누르고 있으면 들립니다. 무거울수록 천천히 조금만 들리고, 놓으면 저울에 떨어져 숫자가 다시 찍힙니다.
const lift = $('#lift');
if (lift) {
  const bag = $('.drop'),
    plate = $('.plate'),
    still = matchMedia('(prefers-reduced-motion: reduce)').matches,
    buzz = (ms) => {
      try {
        navigator.vibrate?.(ms);
      } catch {
        /* 진동을 막은 브라우저 */
      }
    };
  let on = false,
    t0 = 0,
    y = 0,
    raf = 0,
    wait = 0;
  const now = () => {
    const r = weigh(current, 1, D.distortion);
    return r.status !== 'ok' ? null : past === null || !H ? r.power : H.k[current.cur][past] / 1000;
  };
  const shown = () =>
    past === null || !H ? display(current, budget, D.distortion) : `${one(budget * now())}만 원어치`;
  const tick = (t) => {
    const { h } = heft(now()),
      s = Math.max(0, t - t0) / 1000,
      top = 92 - 66 * h;
    y = top * (1 - Math.exp(-s / (0.14 + 0.75 * h)));
    bag.style.transform = still
      ? `translateY(${-top}px)`
      : `translateY(${-y}px) rotate(${(h > 0.5 ? Math.sin(t / 24) * h * 0.9 : Math.sin(t / 260) * 2.4 * (1 - h)).toFixed(2)}deg)`;
    if (y > 2) read('0만 원어치');
    raf = requestAnimationFrame(tick);
  };
  const up = () => {
    clearTimeout(wait);
    if (on) return;
    on = true;
    bag.getAnimations().forEach((a) => a.cancel());
    bag.classList.remove('go');
    t0 = performance.now();
    lift.classList.add('held');
    buzz(Math.round(10 + 30 * heft(now()).h));
    raf = requestAnimationFrame(tick);
  };
  const land = () => {
    const f = heft(now());
    read(shown());
    $('#feel').textContent = f.text;
    buzz(Math.round(15 + 130 * f.h));
    if (!still)
      plate.animate(
        [{ transform: 'none' }, { transform: `translateY(${(2 + 7 * f.h).toFixed(1)}px)` }, { transform: 'none' }],
        { duration: 160 + 160 * f.h, easing: 'ease-out' },
      );
  };
  const down = () => {
    if (!on) return;
    clearTimeout(wait);
    wait = setTimeout(
      () => {
        // 톡 치기만 해도 조금은 들립니다.
        on = false;
        cancelAnimationFrame(raf);
        lift.classList.remove('held');
        const from = bag.style.transform;
        bag.style.transform = '';
        if (still) return land();
        const a = bag.animate([{ transform: from }, { transform: 'translateY(0) rotate(0deg)' }], {
          duration: 90 + 2.4 * y,
          easing: 'cubic-bezier(.55,0,1,.45)',
        });
        a.onfinish = land;
      },
      Math.max(0, 320 - (performance.now() - t0)),
    );
  };
  lift.addEventListener('pointerdown', (e) => {
    if (e.button === 0) up();
  });
  for (const n of ['pointerup', 'pointercancel', 'pointerleave', 'blur']) lift.addEventListener(n, down);
  lift.addEventListener('contextmenu', (e) => e.preventDefault());
  lift.addEventListener('keydown', (e) => {
    if (e.key === ' ' || e.key === 'Enter') {
      e.preventDefault();
      if (!e.repeat) up();
    }
  });
  lift.addEventListener('keyup', (e) => {
    if (e.key === ' ' || e.key === 'Enter') {
      e.preventDefault();
      down();
    }
  });
  lift.addEventListener('click', (e) => {
    if (e.detail === 0 && !on) {
      up();
      setTimeout(down, 900);
    }
  }); // 화면 읽기 프로그램의 누르기
}

if (!start) {
  draw();
  lost();
}
// 한 번 연 저울은 인터넷이 끊겨도 열리게 해 둡니다.
if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol))
  addEventListener('load', () =>
    navigator.serviceWorker.register(new URL(`${document.body.dataset.root}sw.js`, location.href)).catch(() => {}),
  );
