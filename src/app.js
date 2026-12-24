import { weigh, bagTone, clampBudget, bagScale, estimateNote, whole, one, josa } from './shared.mjs';
const $ = (s) => document.querySelector(s);
const D = JSON.parse($('#data').textContent);
const by = new Map((D.countries || []).map((c) => [c.p, c]));
const params = new URLSearchParams(location.search);
const input = $('#krw');
let budget = clampBudget(params.get('krw')) || 100;
let current = by.get(params.get('to')) || by.get(D.first);
const el = (tag, text, cls) => { const e = document.createElement(tag); if (cls) e.className = cls; e.textContent = text; return e; };

function result(c, r) {
  const say = el('p', '', 'say'), out = [say];
  if (r.status === 'nofx') { say.textContent = `${c.name} 돈은 믿고 쓸 만큼 최근 환율을 찾지 못해 저울에 올리지 않았어요.`; return out; }
  say.append(`${whole(budget)}만 원이면 `, el('b', r.money), '.');
  if (r.status === 'ok') say.append(' 평소보다 ', el('b', r.pct, r.heavy ? 'up' : 'down'), document.createElement('br'), r.days);
  else say.append(document.createElement('br'), `${josa(c.name, '은', '는')} 10년 사이 현지 물가가 많이 올라서, 환율만 보면 내 돈이 실제보다 무거워 보여요.`);
  if (r.local) { const p = el('p', '현지 물가까지 따지면 한국에서 ', 'local'); p.append(el('b', `${r.local}만 원`), ' 쓰는 것과 비슷해요. ', el('small', `${c.priceYear}년 가계 물가`)); out.push(p); }
  if (r.status === 'ok' && c.est) out.push(el('p', estimateNote(c), 'local'));
  return out;
}
function draw(drop) {
  if (current && $('#readout')) {
    const r = weigh(current, budget, D.distortion);
    $('#readout').textContent = r.status === 'ok' ? `${r.worth}만 원어치` : r.status === 'nofx' ? '환율 없음' : '환율로 못 잼';
    $('#result').replaceChildren(...result(current, r));
    $('#bag').setAttribute('transform', `translate(180 262) scale(${(r.status === 'ok' ? bagScale(r.power) : 0.86).toFixed(3)})`);
    for (const [k, v] of Object.entries(bagTone(r.kind))) $('svg.bag').style.setProperty(k, v);
    const tag = $('#tag'); tag.textContent = current.name; tag.setAttribute('font-size', current.name.length > 6 ? 13 : current.name.length > 4 ? 16 : 19);
    $('svg.bag').setAttribute('aria-label', `${current.name} 꼬리표를 달고 저울에 올라간 여행 가방`);
    if (D.src?.[current.p]) $('#src').innerHTML = D.src[current.p]; // 빌드할 때 이스케이프해 둔 문구
    document.querySelectorAll('.chips button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.to === current.p)));
    if (drop) { const g = $('.drop'); g.classList.remove('go'); g.getBoundingClientRect(); g.classList.add('go'); }
  }
  document.querySelectorAll('[data-worth],[data-list]').forEach((e) => {
    const c = by.get(e.dataset.worth || e.dataset.list), r = c && weigh(c, budget, D.distortion);
    if (r?.status === 'ok') e.textContent = e.dataset.worth ? `${r.worth}만` : `${r.worth}만 원어치`;
  });
  document.querySelectorAll('[data-mean]').forEach((e) => { e.textContent = `${one(budget * Number(e.dataset.mean))}만 원어치`; });
  document.querySelectorAll('a[href*="index.html"]').forEach((a) => {
    const [path, hash] = a.getAttribute('href').split('#');
    a.setAttribute('href', path.split('?')[0] + (budget === 100 ? '' : `?krw=${budget}`) + (hash ? `#${hash}` : ''));
  });
}
function remember() {
  const q = new URLSearchParams();
  if (budget !== 100) q.set('krw', budget);
  if (D.page === 'home' && current && current.p !== D.first) q.set('to', current.p);
  try { history.replaceState(null, '', location.pathname + (q.size ? `?${q}` : '') + location.hash); } catch { /* 파일로 열었을 때 */ }
}
if (input) {
  input.value = budget;
  input.addEventListener('input', () => {
    const v = clampBudget(input.value), bad = v === null || Number(input.value) > 9999;
    $('#krw-err').hidden = !bad; input.setAttribute('aria-invalid', String(bad));
    if (!bad) { budget = v; draw(); remember(); }
  });
  input.addEventListener('blur', () => { input.value = budget; $('#krw-err').hidden = true; input.removeAttribute('aria-invalid'); });
}
document.querySelectorAll('.chips button').forEach((b) => b.addEventListener('click', () => { current = by.get(b.dataset.to); draw(true); remember(); }));
if (budget !== 100 || current?.p !== D.first) draw();

// 자료가 오래됐으면 숨기지 않고 알립니다.
if (D.fxAsOf && $('#src')) {
  const old = Math.floor((Date.now() - Date.parse(D.fxAsOf)) / 864e5);
  if (old > 10) $('#src').after(el('p', `환율 갱신이 멈춰 ${old}일 전 값을 보여드리고 있어요.`, 'src'));
}

const plot = $('#plot');
if (plot) {
  const S = JSON.parse($('#series').textContent), n = S.pts.length, t0 = Date.parse(S.pts[0][0]), t1 = Date.parse(S.pts[n - 1][0]);
  const X = (i) => S.L + ((Date.parse(S.pts[i][0]) - t0) / (t1 - t0)) * (S.W - S.L - S.R), Y = (v) => S.T + ((S.hi - v) / (S.hi - S.lo)) * (S.H - S.T - S.Bm);
  const cross = $('#cross'), dot = $('#dot'), tip = $('#tip');
  let at = n - 1;
  const show = (i) => {
    at = Math.max(0, Math.min(n - 1, i));
    const [d, v] = S.pts[at], x = X(at), [y, m, dd] = d.split('-').map(Number);
    cross.setAttribute('x1', x); cross.setAttribute('x2', x); cross.setAttribute('visibility', 'visible');
    dot.style.left = `${(x / S.W) * 100}%`; dot.style.top = `${(Y(v) / S.H) * 100}%`;
    tip.replaceChildren(`${y}년 ${m}월 ${dd}일`, el('b', `${one(v)}만 원어치`)); tip.hidden = false;
    const px = (x / S.W) * plot.clientWidth; tip.style.left = `${Math.max(0, Math.min(plot.clientWidth - tip.offsetWidth, px + (px > plot.clientWidth / 2 ? -tip.offsetWidth - 12 : 12)))}px`;
  };
  const hide = () => { tip.hidden = true; cross.setAttribute('visibility', 'hidden'); const v = S.pts[n - 1][1]; dot.style.left = `${(X(n - 1) / S.W) * 100}%`; dot.style.top = `${(Y(v) / S.H) * 100}%`; at = n - 1; };
  const move = (e) => { const r = plot.getBoundingClientRect(), x = ((e.clientX - r.left) / r.width) * S.W, t = t0 + ((x - S.L) / (S.W - S.L - S.R)) * (t1 - t0); let lo = 0, hi = n - 1; while (lo < hi) { const k = (lo + hi) >> 1; if (Date.parse(S.pts[k][0]) < t) lo = k + 1; else hi = k; } show(lo); };
  plot.addEventListener('pointermove', move); plot.addEventListener('pointerdown', move); plot.addEventListener('pointerleave', hide); plot.addEventListener('blur', hide);
  plot.addEventListener('keydown', (e) => { const s = { ArrowLeft: -4, ArrowRight: 4, Home: -n, End: n }[e.key]; if (s) { e.preventDefault(); show(at + s); } });
}
