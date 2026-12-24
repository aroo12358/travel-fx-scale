import { config } from '../config.mjs';
import { genrankUrl } from './genrank.mjs';
import { weigh, bagScale, estimateNote, josa, one, whole } from './shared.mjs';
import { esc, heroBag, smallBag } from './draw.mjs';

const SOURCES = { ECB: '유럽중앙은행', BIS: '국제결제은행' };
const B = 100; // 첫 화면 기본 예산(만 원)
const day = (iso) => { const [y, m, d] = iso.split('-').map(Number); return `${y}년 ${m}월 ${d}일`; };
const ext = (href, text) => `<a class="ext" href="${esc(href)}" target="_blank" rel="noopener">${text}</a>`;
const w = (c, b = B) => weigh(c, b, config.distortion);
const kind = (c) => { const r = w(c); return r.status === 'ok' ? r.kind : 'none'; };
const worthText = (c, b = B) => { const r = w(c, b); return r.status === 'ok' ? `${r.worth}만 원어치` : r.status === 'nofx' ? '환율 자료 없음' : '환율로 못 잼'; };
export const clientCountry = (c) => ({ p: c.path, name: c.name, rank: c.rank, unit: c.unit, fx: c.fx, est: c.est, real: c.real, price: c.price, priceYear: c.priceYear });

export function change(c) {
  if (c.previousRank == null) return '이번 주 새로 들어옴';
  const d = c.previousRank - c.rank;
  return d === 0 ? '지난주와 같은 순위' : `지난주보다 ${Math.abs(d)}계단 ${d > 0 ? '위' : '아래'}`;
}

export function resultHtml(c, budget) {
  const r = w(c, budget);
  if (r.status === 'nofx') return `<p class="say">${esc(c.name)} 돈은 믿고 쓸 만큼 최근 환율을 찾지 못해 저울에 올리지 않았어요.</p>`;
  const local = r.local ? `<p class="local">현지 물가까지 따지면 한국에서 <b>${r.local}만 원</b> 쓰는 것과 비슷해요. <small>${c.priceYear}년 가계 물가</small></p>` : '';
  if (r.status === 'distorted') return `<p class="say">${whole(budget)}만 원이면 <b>${r.money}</b>.<br>${esc(josa(c.name, '은', '는'))} 10년 사이 현지 물가가 많이 올라서, 환율만 보면 내 돈이 실제보다 무거워 보여요.</p>${local}`;
  return `<p class="say">${whole(budget)}만 원이면 <b>${r.money}</b>. 평소보다 <b class="${r.heavy ? 'up' : 'down'}">${r.pct}</b><br>${r.days}</p>${local}${c.est ? `<p class="local">${estimateNote(c)}</p>` : ''}`;
}
const display = (c) => { const r = w(c); return r.status === 'ok' ? `${r.worth}만 원어치` : r.status === 'nofx' ? '환율 없음' : '환율로 못 잼'; };

function layout(m, { path, title, desc, og, body, data, h = '' }) {
  const depth = path ? path.split('/').filter(Boolean).length : 0;
  const root = '../'.repeat(depth) || './';
  const canon = config.siteUrl ? `${config.siteUrl}/${path}` : '';
  const T = title === config.name ? title : `${title} | ${config.name}`;
  return `<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(T)}</title>
<meta name="description" content="${esc(desc)}">
${m.sample ? '<meta name="robots" content="noindex">' : ''}
${canon ? `<link rel="canonical" href="${esc(encodeURI(canon))}">\n<meta property="og:url" content="${esc(encodeURI(canon))}">\n<meta property="og:image" content="${esc(config.siteUrl)}/og/${og}.png">\n<meta property="og:image:width" content="1200">\n<meta property="og:image:height" content="630">\n<meta name="twitter:card" content="summary_large_image">` : ''}
<meta property="og:type" content="website">
<meta property="og:locale" content="ko_KR">
<meta property="og:site_name" content="${config.name}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta name="theme-color" content="#57B6E0">
<link rel="icon" href="${root}assets/icon.svg" type="image/svg+xml">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Gothic+A1:wght@500;700;900&amp;display=swap">
<link rel="stylesheet" href="${root}assets/style.css">
${h}</head>
<body data-root="${root}">
<a class="skip" href="#main">본문으로 건너뛰기</a>
${m.sample ? '<p class="sample">견본 화면이에요. AI 추천 순위와 답은 지어낸 예시이고, 환율과 물가만 실제 값입니다.</p>' : ''}
<header class="top"><a class="brand" href="${root}index.html">${config.name}</a><nav aria-label="메뉴"><a href="${root}index.html#countries">나라</a><a href="${root}index.html#questions">질문</a><a href="${root}about/index.html">재는 법</a></nav></header>
<main id="main">
${body}
</main>
<footer class="foot"><div class="wrap">
<p>AI 추천 순위와 답 <b>출처: GenRank.com</b>, ${day(m.week)}에 시작한 주 측정. ${ext(genrankUrl.category(m.category.key), 'GenRank에서 이 분야 보기')}</p>
<p>환율 출처: 유럽중앙은행, ${day(m.fxAsOf)} 고시. 유럽중앙은행이 고시하지 않는 통화는 국제결제은행(BIS). 물가 출처: 세계은행 국제비교프로그램 ${m.pppYear || ''}년(CC BY 4.0). 비율과 평균은 이 사이트가 계산했어요.</p>
<p>추천 순위는 AI가 답에서 꺼낸 횟수로 매긴 것이고, 나라의 좋고 나쁨이 아니에요. 은행 환전 수수료는 들어 있지 않아요.</p>
<p><a href="${root}about/index.html">재는 법과 만든 방법</a>${config.repoUrl ? ` ${ext(config.repoUrl, '소스 코드')}` : ''}</p>
</div></footer>
<script type="application/json" id="data">${JSON.stringify(data || {}).replace(/</g, '\\u003c')}</script>
<script type="module" src="${root}assets/app.js"></script>
</body>
</html>
`;
}

const budgetInput = () => `<form class="budget" onsubmit="return false"><label for="krw">여행 예산</label><input id="krw" name="krw" type="number" inputmode="numeric" min="1" max="9999" step="1" value="${B}" aria-describedby="krw-err"><span>만 원</span></form><p id="krw-err" class="err" role="alert" hidden>1만 원부터 9,999만 원까지 적어주세요.</p>`;

function scale(m, c, h1, chips) {
  return `<section class="sky"><div class="wrap two"><div class="lead"><h1>${h1}</h1>${budgetInput()}</div>${heroBag(c.name, w(c).status === 'ok' ? bagScale(w(c).power) : 0.86, kind(c))}</div></section>
<section class="counter"><div class="wrap two"><div class="readout"><output id="readout" for="krw">${display(c)}</output></div><div class="result"><div id="result" aria-live="polite">${resultHtml(c, B)}</div>${chips}
<p class="src" id="src">${srcLine(m, c)}</p></div></div></section>`;
}
export const srcLine = (m, c) => `AI 추천 ${c.rank}위, ${change(c)}. ${day(m.week)} 주 측정, 출처: GenRank.com. ${ext(genrankUrl.entity(c.slug), `GenRank에서 ${esc(c.name)} 보기`)}`;

function belt(root, title, side, items) {
  return `<article class="ai"><h3>${title}</h3><p class="mean">${side}</p><ol class="belt">${items.map(({ c, note }) => `<li><a href="${root}country/${c.path}/index.html">${smallBag(kind(c), w(c).status === 'ok' ? bagScale(w(c).power) : 0.86)}<b${c.name.length > 4 ? ' class="long"' : ''}>${esc(c.name)}</b><span data-worth="${c.path}">${w(c).status === 'ok' ? w(c).worth + '만' : '못 잼'}</span>${note ? `<small>${note}</small>` : ''}</a></li>`).join('')}</ol></article>`;
}
const meanText = (p, cs) => (p ? `저울에 올린 ${cs.filter((c) => w(c).status === 'ok').length}개 나라 평균 <b data-mean="${p}">${one(B * p)}만 원어치</b>` : '평균을 낼 만큼 잰 나라가 없어요');

const byWeight = (cs) => [...cs].sort((a, b) => { const x = w(a), y = w(b); return (y.status === 'ok') - (x.status === 'ok') || (x.status === 'ok' ? y.power - x.power : a.rank - b.rank); });
/** 유로를 쓰는 나라는 환율이 모두 같아 한 줄로 묶고, 못 잰 나라는 목록 아래에 이름만 적습니다. */
function countryList(m) {
  const link = (c) => `<a href="./country/${c.path}/index.html">${esc(c.name)}</a>`;
  const ok = byWeight(m.countries.filter((c) => w(c).status === 'ok')), euro = ok.filter((c) => c.currency === 'EUR'), off = m.countries.filter((c) => w(c).status !== 'ok');
  const rows = ok.filter((c) => c.currency !== 'EUR' || c === euro[0]).map((c) => (c === euro[0] && euro.length > 1
    ? `<li class="euro"><div><b>유로를 쓰는 나라 ${euro.length}곳</b><p>${[...euro].sort((a, b) => a.rank - b.rank).map(link).join(', ')}</p></div><span data-list="${c.path}">${worthText(c)}</span></li>`
    : `<li><a href="./country/${c.path}/index.html"><b>${esc(c.name)}</b><small>AI 추천 ${c.rank}위</small><span data-list="${c.path}">${worthText(c)}</span></a></li>`));
  return `<ul class="clist">${rows.join('')}</ul>${off.length ? `<p class="off">아직 못 잰 나라: ${off.map(link).join(', ')}</p>` : ''}`;
}
/** 여행자 조사(만든 사람의 경험이 아님). 숫자는 보도자료 원문에서 옮겼습니다. 맞힌 일본도 함께 보여줍니다. */
const SURVEY = { url: 'https://www.consumerinsight.co.kr/leisure-travel/r_Newsview?no=3557&PageNo=1', rows: [['제주도', 86, 52.8], ['일본', 110.2, 113.6]] };
function guess() {
  // 가방의 넓이가 금액에 비례합니다.
  const bag = (v, kind, label) => `<div>${smallBag(kind, Math.sqrt(v / 113.6) * 1.05)}<b>${v}만</b><small>${label}</small></div>`;
  return `<section class="guess"><div class="wrap"><h2>느낌으로 잰 여행비는<br>빗나가기도 해요</h2>
<p class="intro">여행자들에게 3박 4일 여행비를 짐작해 보게 했더니, 일본은 거의 맞혔지만 제주도는 실제보다 33만 원쯤 비싸게 봤어요. 이 저울은 짐작 대신 실제 환율로 재요.</p>
<div class="pairs">${SURVEY.rows.map(([n, g, r]) => `<article><h3>${n}</h3><div class="pair">${bag(g, 'none', '짐작')}${bag(r, 'plain', '실제')}</div></article>`).join('')}</div>
<p class="src">짐작은 2024년 7월 조사, 실제는 2023년 1~10월 여행자의 평균 지출이에요. 출처: 컨슈머인사이트. ${ext(SURVEY.url, '조사 원문 보기')}</p></div></section>`;
}
/** 실제 답을 센 결과에 맞는 문장만 씁니다. */
export function talkLine(t) {
  if (t.rate * 3 <= t.price) return '돈 이야기는 해도, 지금 환전하기 좋은 때인지까지 짚어준 답은 드물었어요.';
  if (t.rate >= t.answers / 2) return '환율까지 짚어준 답이 절반을 넘었어요. 말한 내용이 지금 환율과 맞는지는 저울로 확인해 보세요.';
  return '환율을 말했더라도 그 말이 지금도 맞는지는 저울로 확인해 보세요.';
}
/** AI들이 서로 얼마나 다른지, 실제 결과에 맞춰 제목과 설명을 씁니다. */
export function beltText(m) {
  const n = m.ais.length, same = m.common.map((c) => c.name), firsts = new Map();
  for (const a of m.ais) { const k = a.top[0].country.name; firsts.set(k, [...(firsts.get(k) || []), a.name]); }
  const groups = [...firsts].sort((x, y) => y[1].length - x[1].length);
  const [big, small] = groups;
  const first = groups.length === 1 ? `가장 자주 추천한 나라도 모두 ${big[0]}이에요.`.replace(`${big[0]}이에요`, josa(big[0], '이에요', '예요'))
    : groups.length === 2 && small[1].length === 1 ? `1순위는 달라요. <b>${esc(small[1][0])}</b>만 ${josa(small[0], '을', '를')}, 나머지 ${big[1].length}곳은 ${josa(big[0], '을', '를')} 가장 자주 추천했어요.`
    : `1순위는 ${groups.map(([k, v]) => `${k} ${v.length}곳`).join(', ')}으로 갈렸어요.`;
  const w = m.ais.filter((a) => a.power).sort((a, b) => b.power - a.power), gap = w.length > 1 ? 100 * (w[0].power - w.at(-1).power) : 0;
  const weight = gap >= 3 ? ` 추천한 횟수만큼 평균을 내면 내 돈은 <b>${esc(w[0].name)}</b> 쪽이 가장 무겁고(${one(100 * w[0].power)}만 원어치) <b>${esc(w.at(-1).name)}</b> 쪽이 가장 가벼워요(${one(100 * w.at(-1).power)}만 원어치).` : w.length > 1 ? ` 추천한 횟수만큼 평균을 낸 내 돈의 무게는 어느 AI든 ${B}만 원당 ${one(100 * w.at(-1).power)}만~${one(100 * w[0].power)}만 원어치로 비슷해요.` : '';
  return { title: same.length >= 3 ? `AI ${n}곳이 똑같이 부친 가방,<br>${same.join(', ')}` : 'AI마다 부치는 가방이 달라요', first, weight };
}
export function home(m) {
  const chipList = m.countries.filter((c) => c.fx && w(c).status === 'ok').slice(0, 12);
  const first = chipList[0] || m.countries[0];
  const chips = `<div class="chips" role="group" aria-label="나라 고르기">${chipList.map((c) => `<button type="button" data-to="${c.path}" aria-pressed="${c === first}">${esc(c.name)} <i>AI ${c.rank}위</i></button>`).join('')}</div>`;
  const t = m.talk, bt = beltText(m);
  const rateLine = t.rate === 0 ? `AI 답 ${t.answers}개 중 환율을 말한 답은 없었어요` : `AI 답 ${t.answers}개 중 환율을 말한 답은 ${t.rate}개예요`;
  return layout(m, {
    path: '', title: config.name, og: 'home',
    desc: `AI ${m.models.length}곳이 추천한 나라 ${m.countries.length}곳에서 내 여행 예산이 최근 10년 평균 환율보다 무거운지 가벼운지 재요. ${esc(first.name)}은 지금 100만 원이 ${worthText(first)}.`.replace(`${first.name}은`, josa(first.name, '은', '는')),
    data: { page: 'home', first: first.path, week: m.week, fxAsOf: m.fxAsOf, distortion: config.distortion, countries: m.countries.map(clientCountry), src: Object.fromEntries(chipList.map((c) => [c.path, srcLine(m, c)])) },
    body: `${scale(m, first, 'AI가 추천한 나라에서<br>내 돈은 얼마나 무거울까', chips)}
<section class="belts"><div class="wrap"><h2>${bt.title}</h2>
<p class="intro">최근 4주 동안 각 AI가 가장 자주 추천한 다섯 나라예요. <span class="key heavy"></span>빨간 가방은 내 돈이 평소보다 무거운 나라, <span class="key even"></span>노란 가방은 비슷한 나라, <span class="key light"></span>회색 가방은 가벼운 나라예요.</p><p class="intro">${bt.first}${bt.weight}</p>
<div class="ais">${m.ais.map((a) => belt('./', esc(a.name), a.only ? `다른 AI보다 유독 자주 추천한 나라: <b>${esc(a.only.country.name)}</b> (${a.only.mentions}번, 다른 AI 평균 ${one(a.only.others)}번)` : '유독 자주 추천한 나라는 없어요', a.top.map((x) => ({ c: x.country, note: `${x.trials}번 중 ${x.mentions}번` })))).join('')}</div>
<p class="src">측정: ${m.window ? `${day(m.window.from_week)}부터 ${day(m.window.to_week)} 주까지` : day(m.week)}. 출처: GenRank.com. ${ext(genrankUrl.category(m.category.key), 'GenRank에서 원본 보기')}</p></div></section>
<section class="talk"><div class="wrap"><h2>${rateLine}</h2>
<p class="intro">물가나 가성비를 말한 답은 ${t.price}개였어요. ${talkLine(t)}</p>
${t.quotes.length ? `<ul class="quotes">${t.quotes.slice(0, 4).map((q) => `<li><blockquote>${esc(q.quote)}</blockquote><p>${esc(q.name)}, ${ext(genrankUrl.question(q.question.slug), 'GenRank에서 답 전체 보기')}</p></li>`).join('')}</ul>` : ''}</div></section>
${guess()}
<section class="qs" id="questions"><div class="wrap"><h2>AI에게 던진 질문 ${m.questions.length}개</h2><ul class="qlist">${m.questions.map((q) => `<li><a href="./question/${q.slug}/index.html">${esc(q.text)}</a></li>`).join('')}</ul></div></section>
<section class="all" id="countries"><div class="wrap"><h2>추천받은 나라 ${m.countries.length}곳 모두 재기</h2><p class="intro">내 돈이 무거운 나라부터 적었어요. 위에서 바꾼 예산이 여기에도 적용돼요.</p>
${countryList(m)}
<p class="src">${day(m.week)} 주 측정, 출처: GenRank.com. 환율 ${day(m.fxAsOf)} 기준.</p></div></section>`,
  });
}

export function verdict(c) {
  const r = w(c);
  if (r.status !== 'ok') return `${esc(c.name)}에서는<br>${r.status === 'nofx' ? '아직 재지 못했어요' : '환율만으로 못 재요'}`;
  return `${esc(c.name)}에서는 지금<br>${r.power >= 1.03 ? '내 돈이 무거워요' : r.power <= 0.97 ? '내 돈이 가벼워요' : '평소와 비슷해요'}`;
}

function chart(c) {
  const W = 680, H = 280, L = 74, R = 12, T = 16, Bm = 30;
  const pts = c.weekly.map(([d, v]) => [Date.parse(d), (100 * c.fx.avg) / v, d]);
  const x0 = pts[0][0], x1 = pts.at(-1)[0];
  const vs = pts.map((p) => p[1]);
  const lo = Math.floor(Math.min(...vs, 95) / 10) * 10, hi = Math.ceil(Math.max(...vs, 105) / 10) * 10;
  const X = (t) => L + ((t - x0) / (x1 - x0)) * (W - L - R), Y = (v) => T + ((hi - v) / (hi - lo)) * (H - T - Bm);
  const step = hi - lo > 60 ? 20 : 10;
  const ticks = []; for (let v = lo; v <= hi; v += step) ticks.push(v);
  const years = []; for (let y = new Date(x0).getUTCFullYear() + 1; Date.UTC(y, 0, 1) < x1; y++) if (y % 2 === new Date(x1).getUTCFullYear() % 2) years.push(y);
  const line = pts.map((p, i) => `${i ? 'L' : 'M'}${X(p[0]).toFixed(1)} ${Y(p[1]).toFixed(1)}`).join('');
  const last = pts.at(-1);
  const byYear = new Map();
  for (const [t, v] of pts) { const y = new Date(t).getUTCFullYear(); byYear.set(y, [...(byYear.get(y) || []), v]); }
  return `<figure class="chart"><figcaption>100만 원의 무게, 최근 10년 (만 원어치)</figcaption>
<div class="plot" id="plot" tabindex="0" role="img" aria-label="${esc(c.name)}에서 100만 원의 무게. 가장 가벼울 때 ${one(Math.min(...vs))}만 원어치, 가장 무거울 때 ${one(Math.max(...vs))}만 원어치, 지금 ${one(last[1])}만 원어치. 좌우 화살표로 날짜를 옮길 수 있어요.">
<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true">${ticks.map((v) => `<line x1="${L}" x2="${W - R}" y1="${Y(v).toFixed(1)}" y2="${Y(v).toFixed(1)}" stroke="${v === 100 ? '#8FA6B3' : '#2C4452'}" stroke-width="1" vector-effect="non-scaling-stroke"/>`).join('')}
<path d="${line}" fill="none" stroke="#8FE0FF" stroke-width="2" stroke-linejoin="round" vector-effect="non-scaling-stroke"/><line id="cross" y1="${T}" y2="${H - Bm}" stroke="#fff" stroke-width="1" vector-effect="non-scaling-stroke" visibility="hidden"/></svg>
${ticks.map((v) => `<span class="y" style="top:${((Y(v) / H) * 100).toFixed(2)}%">${v === 100 ? '<b>평소 100</b>' : v}</span>`).join('')}${years.map((y) => `<span class="x" style="left:${((X(Date.UTC(y, 0, 1)) / W) * 100).toFixed(2)}%">${y}</span>`).join('')}
<span class="dot" id="dot" style="left:${((X(last[0]) / W) * 100).toFixed(2)}%;top:${((Y(last[1]) / H) * 100).toFixed(2)}%"></span><div class="tip" id="tip" hidden></div></div>
<details><summary>해마다 평균을 표로 보기</summary><table><thead><tr><th scope="col">연도</th><th scope="col">100만 원의 무게</th></tr></thead><tbody>${[...byYear].map(([y, a]) => `<tr><td>${y}</td><td>${one(a.reduce((s, v) => s + v, 0) / a.length)}만 원어치</td></tr>`).join('')}</tbody></table></details></figure>
<script type="application/json" id="series">${JSON.stringify({ W, H, L, R, T, Bm, lo, hi, pts: pts.map((p) => [p[2], Number(p[1].toFixed(1))]) })}</script>`;
}

export function country(m, c) {
  const i = m.countries.indexOf(c), r = w(c), root = '../../';
  const asked = m.questions.map((q) => ({ q, by: q.answers.filter((a) => a.picks.includes(c)) })).filter((x) => x.by.length);
  const near = [m.countries[i - 1], m.countries[i + 1]].filter(Boolean);
  const cells = c.cells.filter((x) => x.trials).map((x) => ({ ...x, name: m.models.find((k) => k.id === x.model)?.name || x.model })).sort((a, b) => b.mentions - a.mentions);
  const now = r.status === 'ok' ? `지금 100만 원은 ${r.money}, 평소 환율로 치면 ${r.worth}만 원어치예요(${r.pct}).` : `AI 추천 ${c.rank}위 나라의 환율과 물가를 정리했어요.`;
  return layout(m, {
    path: `country/${c.path}/`, og: c.path, title: `${c.name} 여행 환율, 지금 환전하면 유리할까`,
    desc: `${now} AI 추천 ${c.rank}위, ${change(c)}. ${day(m.fxAsOf)} 환율 기준.`,
    data: { page: 'country', first: c.path, week: m.week, fxAsOf: m.fxAsOf, distortion: config.distortion, countries: [clientCountry(c)] },
    body: `${scale(m, c, verdict(c), '')}
${c.weekly && r.status === 'ok' ? `<section class="dark"><div class="wrap"><h2>10년을 저울에 올려보면</h2><p class="intro">선이 위에 있을수록 원화로 더 많이 바꿀 수 있던 때예요. 1년 전 같은 날에는 100만 원이 ${one((100 * c.fx.avg) / c.yearAgo)}만 원어치였어요.${c.real ? ` 그동안 한국과 ${esc(c.name)}의 물가가 다르게 오른 것까지 빼고 재면 지금 무게는 <b>${r.real}만 원어치</b>예요.` : ''}</p>${chart(c)}<p class="src">환율 출처: ${SOURCES[c.source]}, ${day(c.asOf)}까지. 주마다 마지막 고시일 값.</p></div></section>` : ''}
<section class="who"><div class="wrap"><h2>${esc(josa(c.name, '을', '를'))} 추천한 AI</h2>${cells.length ? `<p class="intro">최근 4주 동안 같은 질문 ${m.questions.length}개를 반복해 물었을 때 답에 나온 횟수예요.</p><ul class="cells">${cells.map((x) => `<li><span>${esc(x.name)}</span><b>${x.trials}번 중 ${x.mentions}번</b></li>`).join('')}</ul>` : '<p class="intro">AI별 횟수는 상위 50개 나라까지만 나와요.</p>'}
<p class="src">${day(m.week)} 주까지 측정, 출처: GenRank.com. ${ext(genrankUrl.entity(c.slug), `GenRank에서 ${esc(c.name)} 보기`)}</p></div></section>
${asked.length ? `<section class="qs"><div class="wrap"><h2>이번 주 ${esc(josa(c.name, '이', '가'))} 나온 질문</h2><ul class="qlist">${asked.map((x) => `<li><a href="${root}question/${x.q.slug}/index.html">${esc(x.q.text)}</a><small>AI ${x.by.length}곳이 추천</small></li>`).join('')}</ul></div></section>` : ''}
<section class="near"><div class="wrap">${near.map((n) => `<a href="${root}country/${n.path}/index.html">AI 추천 ${n.rank}위 <b>${esc(n.name)}</b></a>`).join('')}<a href="${root}index.html#countries">모든 나라 보기</a></div></section>`,
  });
}

export function question(m, q) {
  const root = '../../';
  const used = [...new Set(q.answers.flatMap((a) => a.picks))];
  const best = used.filter((c) => w(c).status === 'ok').sort((a, b) => w(b).power - w(a).power)[0];
  return layout(m, {
    path: `question/${q.slug}/`, og: 'question', title: q.text,
    desc: `${q.text} AI ${q.answers.length}곳이 추천한 나라 ${used.length}곳을 지금 환율로 쟀어요.${best ? ` 내 돈이 가장 무거운 곳은 ${best.name}, 100만 원이 ${w(best).worth}만 원어치예요.` : ''}`,
    data: { page: 'question', week: m.week, fxAsOf: m.fxAsOf, distortion: config.distortion, countries: used.map(clientCountry) },
    body: `<section class="sky plain"><div class="wrap"><h1>${esc(q.text)}</h1><p class="sub">AI ${q.answers.length}곳의 답을 지금 환율로 쟀어요.${best ? ` 내 돈이 가장 무거운 곳은 <a href="${root}country/${best.path}/index.html">${esc(best.name)}</a>, 가장 많은 AI가 고른 곳은 ${esc(mostPicked(q))}이에요.` : ''}</p>${budgetInput()}</div></section>
<section class="belts"><div class="wrap"><h2>AI별 추천과 무게</h2><div class="ais">${q.answers.map((a) => (a.picks.length ? belt(root, esc(a.name), meanText(a.power, a.picks.slice(0, 5)), a.picks.slice(0, 5).map((c) => ({ c }))) : `<article class="ai"><h3>${esc(a.name)}</h3><p class="mean">${a.status === 'ok' ? '나라 이름이 없는 답이었어요' : '이번 주에는 답을 받지 못했어요'}</p></article>`)).join('')}</div>
<p class="src">${day(q.week || m.week)} 주 측정, 출처: GenRank.com. ${ext(genrankUrl.question(q.slug), 'GenRank에서 이 질문 보기')}</p></div></section>
<section class="near"><div class="wrap"><a href="${root}index.html#questions">다른 질문 보기</a></div></section>`,
  });
}
function mostPicked(q) {
  const n = new Map(); for (const a of q.answers) for (const c of a.picks) n.set(c, (n.get(c) || 0) + 1);
  const [c, k] = [...n].sort((a, b) => b[1] - a[1] || a[0].rank - b[0].rank)[0]; return `${c.name}(${k}곳)`;
}

function bisLine(m) {
  const d = m.countries.filter((c) => c.source === 'BIS' && !c.est).map((c) => c.name), e = m.countries.filter((c) => c.est).map((c) => c.name), n = m.countries.filter((c) => !c.fx).map((c) => c.name);
  return [d.length && `${d.join(', ')}에 매일 환율을 썼어요.`, e.length && `${e.join(', ')}에는 월별 환율만 있어, 마지막으로 공개된 달러 환율에 오늘 원/달러 환율을 합쳐 어림했어요. 지난 10년 동안 같은 기간에 4% 넘게 움직인 적이 있는 통화는 어림하지 않아요.`, n.length && `${n.join(', ')}의 환율은 충분히 최근 값이 없어 비워뒀어요.`].filter(Boolean).join(' ');
}
export function about(m) {
  const eg = m.countries.find((c) => w(c).status === 'ok'), r = w(eg);
  return layout(m, {
    path: 'about/', og: 'home', title: '재는 법과 만든 방법', desc: '여행 환율 저울이 어떤 자료로, 어떤 식으로 무게를 재는지, 무엇을 재지 않는지 적었어요.', data: { page: 'about', countries: [] },
    body: `<section class="sky plain"><div class="wrap"><h1>재는 법과 만든 방법</h1></div></section><section class="prose"><div class="wrap">
<h2>무게를 재는 식</h2><p>예산에 최근 10년 평균 환율을 곱하고 지금 환율로 나눠요. ${esc(josa(eg.name, '은', '는'))} 1${eg.unit}의 10년 평균이 ${eg.fx.avg.toPrecision(4)}원, 지금이 ${eg.fx.now.toPrecision(4)}원이라 100만 원이 ${r.worth}만 원어치가 돼요. 평소 환율이었다면 ${r.worth}만 원을 바꿔야 받았을 돈을, 지금은 100만 원에 받는다는 뜻이에요. 날 수는 환율이 고시된 날만 세요(10년에 ${whole(eg.fx.days)}일).</p>
<h2>현지 물가</h2><p>세계은행이 나라마다 같은 물건 묶음의 값을 견준 구매력평가(가계 소비)를 써요. 집세처럼 여행자가 쓰지 않는 항목도 들어 있으니, 여행 경비가 아니라 나라 사이의 물가 차이를 어림하는 숫자로 봐주세요.</p>
<h2>재지 않는 것</h2><p>은행 환전 수수료, 항공권과 숙소 값은 들어 있지 않아요. 앞으로 환율이 오를지 내릴지도 말하지 않아요. 환율만 보면 물가가 폭등한 나라의 돈도 싸진 것처럼 보여요. 그래서 해마다 두 나라의 물가 차이를 빼고 다시 재서, 두 값이 ${Math.round((config.distortion - 1) * 100)}% 넘게 벌어지는 나라는 저울에 올리지 않아요${m.countries.some((c) => w(c).status === 'distorted') ? `(지금은 ${m.countries.filter((c) => w(c).status === 'distorted').map((c) => c.name).join(', ')})` : ''}. 물가 차이를 뺀 값은 나라별 페이지에 함께 적었어요.</p>
<h2>AI 추천은 어디서 왔나</h2><p>GenRank가 매주 AI ${m.models.length}곳에 같은 질문을 던져 모은 답이에요. 이 사이트는 GenRank API의 분야 순위, AI별 언급 횟수, 질문별 답을 읽어요. 답 전문은 저장하지 않고, 추천한 나라와 환율을 말한 한 문장만 남겨요. 답에 나온 이름 중 유럽이나 동남아시아 같은 권역, 앱과 여행사 이름은 뺐어요. 물가 언급은 '물가, 가성비, 저렴'이라는 말이 있는 답, 환율 언급은 '환율, 엔저, 원화 강세' 같은 말이 있는 답을 셌어요. 추천 순위는 여행지의 품질이나 인기 순위가 아니에요.</p>
<h2>자료</h2><ul><li>AI 추천: ${ext('https://www.genrank.com', 'GenRank.com')}, ${day(m.week)} 주</li><li>환율: ${ext('https://www.ecb.europa.eu/stats/policy_and_exchange_rates/euro_reference_exchange_rates/html/index.en.html', '유럽중앙은행 기준환율')}, ${day(m.fxAsOf)}. 유로 기준 값을 원화 기준으로 바꿔 썼어요.</li><li>유럽중앙은행이 고시하지 않는 통화: ${ext('https://data.bis.org/topics/XRU', '국제결제은행(BIS) 환율 통계')}. ${bisLine(m)} 통화 이름의 번역은 BIS의 공식 번역이 아니에요.</li><li>물가: ${ext('https://data.worldbank.org/indicator/PA.NUS.PRVT.PP', '세계은행 PA.NUS.PRVT.PP')}, CC BY 4.0</li><li>여행비 짐작과 실제: ${ext(SURVEY.url, '컨슈머인사이트 2024년 7월 29일 보도자료')}. 만든 사람의 경험이 아니라 여행자 조사 결과예요.</li><li>글꼴: Gothic A1 (SIL Open Font License)</li></ul>
<h2>만든 방법</h2><p>주제와 화면 방향은 사람이 골랐고, 기획 초안, 코드, 그림, 글은 Claude Code로 만들었어요. 그림은 모두 코드로 그린 SVG예요.</p></div></section>`,
  });
}
export const notFound = (m) => layout(m, { path: '', og: 'home', title: '페이지를 찾지 못했어요', desc: '주소를 다시 확인해 주세요.', data: { page: '404', countries: [] }, body: `<section class="sky plain"><div class="wrap"><h1>이 가방은<br>다른 비행기에 실렸나 봐요</h1><p class="sub">주소를 다시 확인하거나 <a href="${config.siteUrl || '.'}/">첫 화면</a>에서 나라를 골라주세요.</p></div></section>` });
