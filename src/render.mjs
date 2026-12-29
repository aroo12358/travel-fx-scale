import { config } from '../config.mjs';
import { genrankUrl } from './genrank.mjs';
import {
  weigh,
  bagScale,
  josa,
  ro,
  one,
  whole,
  gain,
  priceGap,
  swaps,
  swapHtml,
  askLine,
  weekText,
  resultHtml as result,
  display as show,
} from './shared.mjs';
import { esc, heroBag, smallBag, pairBag } from './draw.mjs';
import { findPlaces, judge, basis, boardHtml, rowsHtml, moreHtml, verdict as verdictOf } from './answer.mjs';
import { places } from './places.mjs';
import { answerPairs, askOf, daily, MIN_GAP } from './quiz.mjs';
import { NOTICE, netScript, sourceStatus } from './states.mjs';
import { askedDecade, pastedDecade } from './decade.mjs';
import { hungNames, hungText } from './words.mjs';
import { fame, lastWeek, movers, yearly } from './model.mjs';
import { ogAlt } from './ogcards.mjs';

const SOURCES = { ECB: '유럽중앙은행', BIS: '국제결제은행' };
const B = 100; // 첫 화면 기본 예산(만 원)
const day = (iso) => {
  const [y, m, d] = iso.split('-').map(Number);
  return `${y}년 ${m}월 ${d}일`;
};
const ext = (href, text) => `<a class="ext" href="${esc(href)}" target="_blank" rel="noopener">${text}</a>`;
const w = (c, b = B) => weigh(c, b, config.distortion);
const kind = (c) => {
  const r = w(c);
  return r.status === 'ok' ? r.kind : 'none';
};
const worthText = (c, b = B) => {
  const r = w(c, b);
  return r.status === 'ok' ? `${r.worth}만 원어치` : r.status === 'nofx' ? '환율 자료 없음' : '환율로 못 잼';
};
export const clientCountry = (c) => ({
  p: c.path,
  name: c.name,
  rank: c.rank,
  unit: c.unit,
  cur: c.currency,
  fx: c.fx,
  est: c.est,
  real: c.real,
  price: c.price,
  priceYear: c.priceYear,
  wk: lastWeek(c),
});

export function change(c) {
  if (c.previousRank == null) return '이번 주 새로 들어옴';
  const d = c.previousRank - c.rank;
  return d === 0 ? '지난주와 같은 순위' : `지난주보다 ${Math.abs(d)}계단 ${d > 0 ? '위' : '아래'}`;
}

const resultHtml = (c, budget) => result(c, budget, config.distortion);
const display = (c) => show(c, B, config.distortion);

/** 검색 엔진에 페이지의 자리를 알려 주는 표시. 화면에 있는 내용만 적습니다. */
const crumbs = (name) => (url) => ({
  '@type': 'BreadcrumbList',
  itemListElement: [
    { '@type': 'ListItem', position: 1, name: config.name, item: `${config.siteUrl}/` },
    { '@type': 'ListItem', position: 2, name, item: url },
  ],
});
function layout(
  m,
  {
    path,
    title,
    desc,
    og,
    body,
    data,
    abs = false,
    hide = false,
    h = '',
    also = '',
    ld = null,
    off = '나라와 예산을 바꿀 수 없어요. 지금 보이는 숫자와 아래 목록은 그대로 보셔도 돼요.',
    broken,
  },
) {
  const depth = path ? path.split('/').filter(Boolean).length : 0;
  const root = abs && config.siteUrl ? `${config.siteUrl}/` : '../'.repeat(depth) || './'; // 404는 어느 깊이의 주소에서도 열리므로 온전한 주소를 씁니다.
  const canon = config.siteUrl ? `${config.siteUrl}/${path}` : '';
  const T = title === config.name ? title : `${title} | ${config.name}`;
  return `<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(T)}</title>
<meta name="description" content="${esc(desc)}">
${m.sample || hide ? '<meta name="robots" content="noindex">' : ''}
${canon ? `<link rel="canonical" href="${esc(encodeURI(canon))}">\n<meta property="og:url" content="${esc(encodeURI(canon))}">\n<meta property="og:image" content="${esc(config.siteUrl)}/og/${og}.png">\n<meta property="og:image:alt" content="${ogAlt(og, m.questions)}">\n<meta property="og:image:width" content="1200">\n<meta property="og:image:height" content="630">\n<meta name="twitter:card" content="summary_large_image">` : ''}
<meta property="og:type" content="website">
<meta property="og:locale" content="ko_KR">
<meta property="og:site_name" content="${config.name}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta name="theme-color" content="#57B6E0">
<link rel="icon" href="${root}assets/icon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="${root}assets/icon-180.png">
<link rel="manifest" href="${root}manifest.webmanifest">
${[500, 700, 900].map((x) => `<link rel="preload" href="${root}assets/fonts/core-${x}.woff2" as="font" type="font/woff2" crossorigin>`).join('\n')}
<style>${m.css.replaceAll('__ROOT__', root)}</style>
${ld && canon ? `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', ...ld(encodeURI(canon)) }).replace(/</g, '\\u003c')}</script>\n` : ''}${h}</head>
<body data-root="${root}" data-v="${m.version}">
<a class="skip" href="#main">본문으로 건너뛰기</a>
${m.sample ? '<p class="sample">견본 화면이에요. AI 추천 순위와 답은 지어낸 예시이고, 환율과 물가만 실제 값입니다.</p>' : ''}
<header class="top"><a class="brand" href="${root}index.html">${config.name}</a><nav aria-label="메뉴"><a href="${root}today/index.html">맞히기</a><a href="${root}index.html#countries">나라</a><a href="${root}answer/index.html">AI 답</a></nav></header>
<p class="net" id="net" role="status"></p>
<script>${netScript(m.fxAsOf, broken)}</script>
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
<script type="module" src="${root}assets/app.js?v=${m.version}" onerror="netFailed()"></script>${also
    .split(' ')
    .filter(Boolean)
    .map((f) => `\n<script type="module" src="${root}assets/${f}?v=${m.version}" onerror="netFailed()"></script>`)
    .join('')}
<noscript><p class="net">자바스크립트가 꺼져 있어 ${off}</p></noscript>
</body>
</html>
`;
}

const krwInput = () =>
  `<input id="krw" name="krw" type="number" inputmode="numeric" min="1" max="9999" step="1" value="${B}" aria-describedby="krw-err">`;
const krwError = '<p id="krw-err" class="err" role="alert" hidden>1만 원부터 9,999만 원까지 적어주세요.</p>';
const budgetInput = () =>
  `<form class="budget" onsubmit="return false"><label for="krw">여행 예산</label>${krwInput()}<span>만 원</span></form>${krwError}`;

/** 결과를 본 다음에 할 일. 버튼 이름과 주소는 지금 저울에 오른 나라를 따라 바뀝니다. */
const flightUrl = (name) => `https://www.google.com/search?q=${encodeURIComponent(`인천 ${name} 항공권`)}`;
const nextSteps = (
  c,
  why,
) => `<div class="next"><h2 class="hint" id="next-h">${esc(ro(c.name))} 정했다면</h2><div class="acts"><a id="fly" href="${flightUrl(c.name)}" target="_blank" rel="noopener">항공권 찾아보기</a><button type="button" id="ask">환율 넣은 질문 복사하기</button></div>
<details class="peek"><summary>복사될 질문 보기</summary><blockquote id="ask-line">${esc(askLine(c, why, B, config.distortion))}</blockquote></details>
<div class="acts small"><button type="button" id="keep">가방 맡겨두기</button><button type="button" id="cal">월요일마다 다시 재기</button><button type="button" id="share">결과 보내기</button><button type="button" id="pic">그림으로 보내기</button></div><p id="done" role="status"></p></div>`;
/** GenRank API와 환율을 마지막으로 확인한 결과. 받지 못했으면 그렇다고 적습니다. */
function statusLine(m) {
  const x = sourceStatus(m.status, m.week, m.fxAsOf);
  return x ? `<p class="src${x.ok ? '' : ' warn'}" id="checked">${x.text}</p>` : '';
}
/** 저울 위 가방. 꾹 누르면 들리고, 무거운 가방일수록 천천히 조금만 들립니다. */
const bagOf = (c) =>
  `<div class="stage"><button type="button" class="lift" id="lift" aria-label="${esc(c.name)} 가방 들어보기" aria-describedby="feel">${heroBag(c.name, w(c).status === 'ok' ? bagScale(w(c).power) : 0.86, kind(c))}</button><p class="feel" id="feel" role="status">가방을 꾹 눌러 들어보세요</p></div>`;
function scale(m, c, h1) {
  return `<section class="sky"><div class="wrap two"><div class="lead"><h1${c.name.split(' ').some((x) => x.length > 7) ? ' class="long"' : ''}>${h1}</h1>${budgetInput()}</div>${bagOf(c)}</div></section>
<section class="counter"><div class="wrap two"><div class="readout"><output id="readout" for="krw">${display(c)}</output></div><div class="result"><div id="result" aria-live="polite">${resultHtml(c, B)}</div>
<p class="src" id="src">${srcLine(m, c)}</p></div></div></section>`;
}
/** 첫 화면: 가려던 나라의 가방을 저울에 올리고, 꼬리표를 바꿔 달아 봅니다. */
function desk(m, c, q) {
  const s = swapHtml(
    c.path,
    c.path,
    { ...q, url: genrankUrl.question(q.slug) },
    (p) => m.byPath.get(p),
    B,
    config.distortion,
  );
  const opt = (x) => `<option value="${x.path}"${x === c ? ' selected' : ''}>${esc(x.name)}</option>`;
  const often = [...new Set([...m.countries.slice(0, 15), c])]; // 그 밖의 나라는 브라우저가 채웁니다(app.js).
  return `<section class="sky"><div class="wrap two"><div class="lead"><h1>가려던 나라 대신<br>내 돈이 더 무거운 곳은?</h1><p class="sub">AI가 추천한 나라를 지금 환율로 달아봐요.</p>
<form class="desk" onsubmit="return false"><p><label for="from">가려던 나라</label><select id="from" name="from"><optgroup label="AI가 자주 추천한 나라">${often.map(opt).join('')}</optgroup></select></p><p><label for="why">여행 이유</label><select id="why" name="why">${m.questions.map((x) => `<option value="${esc(x.key)}"${x === q ? ' selected' : ''}>${esc(x.label)}</option>`).join('')}</select></p></form></div>${bagOf(c)}</div></section>
<section class="counter"><div class="wrap two home"><div class="readout"><form class="mine" onsubmit="return false">${krwInput().replace('id=', 'aria-label="여행 예산, 만 원" id=')}<span>만 원은</span><output id="readout" for="krw from why"${display(c).length > 9 ? ' class="long"' : ''}>${display(c)}</output></form>${krwError}</div>
<div class="result main"><div><h2 class="hint" id="hint">같은 이유로 추천받은 나라로 바꿔 달기</h2><div class="tags" id="tags" role="group" aria-labelledby="hint">${s.tags}</div></div><div id="lead" aria-live="polite">${s.lead}</div><p class="week" id="week">${weekText(c, B, config.distortion)}</p>
<div class="rewind" id="record"><label for="when">언제 갔다면 더 무거웠을까</label><input type="range" id="when" min="0" max="1" value="1" disabled><p class="ends"><span id="when-from">10년 전</span><span>지금</span></p><p id="then" aria-live="polite">10년 기록을 불러오면 손잡이를 밀어 그때의 무게로 돌아갈 수 있어요.</p></div></div>
${nextSteps(c, q.label)}
<div class="result more"><div id="because">${s.why}</div><div id="result">${resultHtml(c, B)}</div>
<p class="src" id="src">${srcLine(m, c)}</p>${statusLine(m)}</div></div></section>`;
}
export const srcLine = (m, c) =>
  c.rank
    ? `AI 추천 ${c.rank}위, ${change(c)}. ${day(m.week)} 주 측정, 출처: GenRank.com. ${ext(genrankUrl.entity(c.slug), `GenRank에서 ${esc(c.name)} 보기`)}`
    : `이번 주 AI 추천 순위에는 없는 나라예요. ${day(m.week)} 주 측정, 출처: GenRank.com. ${ext(genrankUrl.category(m.category.key), 'GenRank에서 순위 보기')}`;

const plus = (g) => g.replace(/^(약 )?/, '$1+');
const toolLink = (root, from, q) => `${root}index.html?to=${from}&amp;for=${encodeURIComponent(q.key)}`;
const bagWith = (c, extra = '') =>
  `<span class="b">${smallBag(kind(c), w(c).status === 'ok' ? bagScale(w(c).power) : 0.86)}<b>${esc(c.name)}</b><span data-worth="${c.path}">${w(c).status === 'ok' ? w(c).worth + '만' : '못 잼'}</span>${extra}</span>`;
/** 질문마다 짝 하나씩. 왼쪽은 많이 추천받았지만 내 돈이 덜 무거운 나라, 오른쪽은 대신 갈 나라 */
/** 질문 네 개까지 펼쳐 두고, 나머지는 접어 둡니다. */
const fold = (items, cls, n = 2) =>
  `<ul class="${cls}">${items.slice(0, n).join('')}</ul>${items.length > n ? `<details class="rest"><summary>나머지 질문 ${items.length - n}개 펼치기</summary><ul class="${cls}">${items.slice(n).join('')}</ul></details>` : ''}`;
function pairs(m) {
  return fold(
    m.questions.map((q) => {
      const h = `<h3><a href="./question/${q.key}/index.html">${esc(q.text)}</a></h3>`;
      if (!q.pair) return `<li>${h}<p class="mean">이번 주에는 바꿔 달 만한 짝이 없어요.</p></li>`;
      const a = m.byPath.get(q.pair.from),
        b = m.byPath.get(q.pair.to);
      return `<li>${h}<a class="swap" href="${toolLink('./', a.path, q)}">${bagWith(a)}<span class="mid">대신</span>${bagWith(b)}<span class="plus"><b data-gain="${a.path}|${b.path}">${plus(gain(a, b, B, config.distortion))}만</b><small>저울에 올리기</small></span></a><p class="mean">${josa(b.name, '을', '를')} 추천한 AI ${q.by[b.path].length}곳, ${ext(genrankUrl.question(q.slug), 'GenRank에서 답 보기')}</p></li>`;
    }),
    'pairs-list',
  );
}

const byWeight = (cs) =>
  [...cs].sort((a, b) => {
    const x = w(a),
      y = w(b);
    return (y.status === 'ok') - (x.status === 'ok') || (x.status === 'ok' ? y.power - x.power : a.rank - b.rank);
  });
/** 순위에 없지만 무게는 잴 수 있는 나라. 무거운 나라부터 */
const unasked = (m) => byWeight(m.rest.filter((c) => w(c).status === 'ok'));
/** 유로를 쓰는 나라는 환율이 모두 같아 한 줄로 묶고, 못 잰 나라는 목록 아래에 이름만 적습니다. */
function countryList(m) {
  const link = (c) => `<a href="./country/${c.path}/index.html">${esc(c.name)}</a>`;
  const ok = byWeight(m.countries.filter((c) => w(c).status === 'ok')),
    euro = ok.filter((c) => c.currency === 'EUR'),
    off = m.countries.filter((c) => w(c).status !== 'ok');
  const rows = ok
    .filter((c) => c.currency !== 'EUR' || c === euro[0])
    .map((c) =>
      c === euro[0] && euro.length > 1
        ? `<li class="euro"><div><b>유로를 쓰는 나라 ${euro.length}곳</b><p>${[...euro]
            .sort((a, b) => a.rank - b.rank)
            .map(link)
            .join(', ')}</p></div><span data-list="${c.path}">${worthText(c)}</span></li>`
        : `<li><div><a href="./country/${c.path}/index.html"><b>${esc(c.name)}</b></a><small>${ext(genrankUrl.entity(c.slug), `AI 추천 ${c.rank}위`)}</small></div><span data-list="${c.path}">${worthText(c)}</span></li>`,
    );
  const more = rows.slice(12);
  return `<ul class="clist">${rows.slice(0, 12).join('')}</ul>${more.length ? `<details class="rest"><summary>나머지 나라 모두 펼치기</summary><ul class="clist">${more.join('')}</ul></details>` : ''}${off.length ? `<p class="off">아직 못 잰 나라: ${off.map(link).join(', ')}</p>` : ''}${unasked(m).length ? `<p class="off">이번 주 AI 추천 순위에 없는 나라: ${unasked(m).map(link).join(', ')}</p>` : ''}`;
}
/** 여행자 조사(만든 사람의 경험이 아님). 숫자는 보도자료 원문에서 옮겼습니다. 맞힌 일본도 함께 보여줍니다. */
const SURVEY = {
  url: 'https://www.consumerinsight.co.kr/leisure-travel/r_Newsview?no=3557&PageNo=1',
  rows: [
    ['제주도', 86, 52.8],
    ['일본', 110.2, 113.6],
  ],
};
function guess() {
  // 가방의 넓이가 금액에 비례합니다.
  const bag = (v, kind, label) =>
    `<div>${smallBag(kind, Math.sqrt(v / 113.6) * 1.05)}<b>${v}만</b><small>${label}</small></div>`;
  return `<section class="guess"><div class="wrap"><h2>느낌으로 잰 여행비는<br>빗나가기도 해요</h2>
<p class="intro">여행자들에게 3박 4일 여행비를 짐작해 보게 했더니, 일본은 거의 맞혔지만 제주도는 실제보다 33만 원쯤 비싸게 봤어요. 이 저울은 짐작 대신 실제 환율로 재요.</p>
<div class="pairs">${SURVEY.rows.map(([n, g, r]) => `<article><h3>${n}</h3><div class="pair">${bag(g, 'none', '짐작')}${bag(r, 'plain', '실제')}</div></article>`).join('')}</div>
<p class="src">짐작은 2024년 7월 조사, 실제는 2023년 1~10월 여행자의 평균 지출이에요. 출처: 컨슈머인사이트. ${ext(SURVEY.url, '조사 원문 보기')}</p></div></section>`;
}
/** 실제 답을 센 결과에 맞는 문장만 씁니다. */
export function talkLine(t) {
  const h = t.heavy;
  if (h && h.rate * 3 <= h.answers)
    return `내 돈이 평소보다 ${h.pct.replace('+', '')} 무거운 ${esc(josa(h.c.name, '을', '를'))} 추천한 답도 ${h.answers}개인데, 그중 환율을 말한 답은 <b>${h.rate ? `${h.rate}개뿐이에요` : '하나도 없었어요'}</b>.`;
  if (t.rate * 3 <= t.price) return '돈 이야기는 해도, 지금 환전하기 좋은 때인지까지 짚어준 답은 드물었어요.';
  if (t.rate >= t.answers / 2)
    return '환율까지 짚어준 답이 절반을 넘었어요. 말한 내용이 지금 환율과 맞는지는 저울로 확인해 보세요.';
  return '환율을 말했더라도 그 말이 지금도 맞는지는 저울로 확인해 보세요.';
}
/** 주마다 다시 볼 까닭: AI가 자주 추천한 나라 중 지난주보다 무게가 많이 바뀐 가방 */
const decadeSection = (html, of = '') =>
  `<section class="dark decade" id="decade"${of && ` data-of="${of}"`}><div class="wrap">${html}</div></section>\n`;
/** 같은 답을 10년 환율로 달마다 다시 단 구역. 첫 화면과 질문 페이지가 함께 씁니다. */
function decade(m, q) {
  const html = askedDecade(
    { ...q, url: genrankUrl.question(q.slug) },
    (p) => m.byPath.get(p) && clientCountry(m.byPath.get(p)),
    m.history,
    config.distortion,
  );
  return html && decadeSection(html);
}
/**
 * 이번 주에 GenRank가 받은 답 하나를 골라, 적힌 나라 이름에 무게를 싣습니다.
 * 한 화면에 들어오게 나라 5~8곳을 적은 답 중, 무거운 나라와 가벼운 나라가 가장 고루 섞인 답을 고릅니다.
 */
export function spokenAnswer(m) {
  let best = null;
  for (const q of m.questions)
    for (const a of q.answers) {
      const r = a.picks.map((c) => w(c, 1));
      if (r.length < 5 || r.length > 8 || r.some((x) => x.status !== 'ok')) continue;
      const of = (k) => r.filter((x) => x.kind === k).length,
        far = r.reduce((n, x) => n + Math.abs(x.power - 1), 0) / r.length,
        score = Math.min(of('heavy'), of('light')) + far;
      if (!best || score > best.score) best = { q, a, score };
    }
  return best;
}
function hungSection(m) {
  const best = spokenAnswer(m);
  if (!best) return '';
  const { q, a } = best;
  return `<section class="dark spoken" id="spoken"><div class="wrap"><h2>AI 답을 저울에 달면<br>글자가 움직여요</h2>
<p class="intro">“${esc(q.text)}”에 ${esc(a.name)}가 차례로 적은 나라들이에요. 내 돈이 무거운 나라는 커져서 가라앉고, 가벼운 나라는 작아져서 떠올라요. 이름을 꾹 누르면 들려요.</p>
<div class="hung names" id="hung">${hungNames(a.picks.map(clientCountry), B, config.distortion)}</div>
<p class="src">100만 원 기준, 환율 ${day(m.fxAsOf)}. AI 답 출처: ${ext(genrankUrl.question(q.slug), 'GenRank.com에서 이 답 원문 보기')}, ${day(m.week)} 주 측정.</p>
<a class="go" href="./answer/index.html">내가 받은 AI 답 달아보기</a></div></section>
`;
}
function weekSection(m) {
  const list = movers(m.countries, m.fxAsOf);
  if (!list.length) return '';
  const [, a, b] = list[0].since.split('-').map(Number),
    [, x, y] = m.fxAsOf.split('-').map(Number),
    up = list.every((k) => k.diff > 0),
    down = list.every((k) => k.diff < 0);
  return `<section class="moved" id="week-moves"><div class="wrap"><h2>지난주보다 ${up ? '무거워진' : down ? '가벼워진' : '무게가 바뀐'} 가방</h2><ul>${list.map(({ c, diff }) => `<li><a href="./country/${c.path}/index.html">${smallBag(kind(c), bagScale(w(c).power))}<b>${esc(c.name)}</b><span>${diff > 0 ? '+' : '−'}${one(Math.abs(diff))}만</span></a></li>`).join('')}</ul><p>${a}월 ${b}일과 ${x}월 ${y}일 환율로 100만 원을 달았어요. AI 추천 20위 안에서 골랐고, 환율이 나오는 날마다 바뀌어요.</p></div></section>`;
}
/** 질문마다 차이가 가장 큰 답 하나를 골라, 같은 답에 적힌 가장 가벼운 나라와 무거운 나라를 한 자에 올립니다. */
function spreadSection(m) {
  const s = m.spread;
  if (!s) return '';
  const lo = Math.min(90, ...s.rows.map((r) => 100 * r.loPower)) - 7,
    hi = Math.max(110, ...s.rows.map((r) => 100 * r.hiPower)) + 7,
    X = (p) => (((100 * p - lo) / (hi - lo)) * 100).toFixed(2);
  const end = (c, p, side) =>
    `<a class="end ${side}" style="left:${X(p)}%" href="./country/${c.path}/index.html">${smallBag(kind(c), bagScale(p))}<b>${esc(c.name)}</b><span>${w(c).worth}만</span></a>`;
  return `<section class="spread" id="finding"><div class="wrap"><h2>AI 답 하나 안에도<br>평균 ${one(s.avg)}만 원어치 차이</h2>
<p class="intro">AI가 한 답에 나란히 적은 나라들로 100만 원의 무게를 견줬어요. 답 ${s.answers}개 중 <b>${s.big}개</b>는 어느 나라를 고르느냐에 따라 20만 원어치 넘게 벌어졌어요. 질문마다 차이가 가장 큰 답을 하나씩 골랐어요.</p>${firstLine(m)}
${fold(
  s.rows.map(
    (r) =>
      `<li><h3>${esc(r.q.label)}</h3><p class="mean">${esc(r.ai)}의 답, ${ext(genrankUrl.question(r.q.slug), 'GenRank에서 원문 보기')}</p><div class="rule"><i class="usual" style="left:${X(1)}%"></i><i class="bar" style="left:${X(r.loPower)}%;right:${(100 - X(r.hiPower)).toFixed(2)}%"><em>${gain(r.lo, r.hi, 100, config.distortion)}만</em></i>${end(r.lo, r.loPower, 'l')}${end(r.hi, r.hiPower, 'r')}</div></li>`,
  ),
  'gaps',
)}
<p class="src">세로 점선은 10년 평균 환율(100만 원어치)이에요. 환율로 잴 수 없는 나라${m.firsts.beaten && m.firsts.unclearAll ? `와, 도시나 지역을 첫째로 적었거나 여러 나라를 함께 첫째로 적은 답 ${m.firsts.unclearAll}개` : ''}는 뺐어요. ${day(m.week)} 주 측정, 출처: GenRank.com. 환율 ${day(m.fxAsOf)} 기준.</p></div></section>`;
}
/** 맨 먼저 적은 나라보다 무거운 나라가 뒤에 있던 답의 수. 답이 모두 그랬던 질문이 있으면 하나를 짚어 줍니다. */
function firstLine(m) {
  const f = m.firsts;
  if (!f.beaten) return '';
  const all = m.questions
    .map((q) => ({ q, rows: f.rows.filter((x) => x.q === q) }))
    .filter((x) => x.rows.length > 2 && x.rows.every((r) => r.top))
    .sort((a, b) => b.rows.length - a.rows.length)[0];
  return `<p class="intro">답 ${f.answers}개 중 <b>${f.beaten}개</b>는 맨 먼저 추천한 나라보다 내 돈이 더 무거운 나라를 뒤에 적었어요. 두 나라의 차이는 평균 <b>${one(f.lost)}만 원어치</b>예요.${all ? ` <a href="./question/${all.q.key}/index.html">${esc(all.q.label)}</a>${josa(all.q.label, '은', '는').slice(all.q.label.length)} 견준 답 ${all.rows.length}개가 모두 그랬어요.` : ''}</p>`;
}
/** 오늘의 가방 맞히기. 빌드한 날의 첫 문제를 HTML에 담아 두고, 브라우저가 오늘 날짜의 문제로 바꿉니다. */
const quizData = (m) => ({
  ais: m.models.map((x) => x.name),
  questions: m.questions.map((x) => ({
    key: x.key,
    slug: x.slug,
    text: x.text,
    label: x.label,
    url: genrankUrl.question(x.slug),
    n: x.n,
    by: x.by,
  })),
});
const firstTask = (m) => daily(m.questions, (p) => m.byPath.get(p), config.distortion, m.today)[0];
function teaser(m) {
  const t = firstTask(m);
  if (!t) return '';
  const a = m.byPath.get(t.left),
    b = m.byPath.get(t.right),
    side = (c, s) => `<a data-side="${s}" href="./today/index.html?pick=${c.path}">${pairBag(c.name)}</a>`;
  return `<section class="tease" id="today"><div class="wrap"><div><h2>둘 중 어느 가방이<br>더 무거울까요?</h2><p class="intro" id="tease-p">AI가 나란히 추천한 두 나라예요. 내 돈이 더 무거울 것 같은 가방을 누르면 저울이 기울어요. 휴대폰을 저울처럼 기울여 답할 수도 있어요. 날마다 다섯 문제가 새로 나와요.</p><p><a class="go" id="tease-go" href="./today/index.html">오늘의 문제 풀기</a></p></div><div class="duo">${side(a, 'left')}${side(b, 'right')}</div></div></section>`;
}
export function today(m) {
  const get = (p) => m.byPath.get(p),
    t = firstTask(m),
    all = answerPairs(m.questions, get, config.distortion),
    wide = all.filter((x) => x.gap >= MIN_GAP).length,
    q = t && m.questions.find((x) => x.slug === t.slug);
  const pan = (c, s) =>
    `<button type="button" class="pan ${s}" data-side="${s}" >${pairBag(c.name)}<span class="plate" aria-hidden="true">?</span></button>`;
  return layout(m, {
    path: 'today/',
    og: m.og?.has('today.png') ? 'today' : 'home',
    title: '오늘의 가방 맞히기: 내 돈이 더 무거운 나라는?',
    also: 'today.js',
    off: '문제를 풀 수 없어요. 나라마다 잰 무게는 첫 화면 아래 목록에 모두 적혀 있어요.',
    broken: '화면 기능을 불러오지 못했어요. 다시 불러오면 문제를 풀 수 있어요.',
    ld: crumbs('오늘의 가방 맞히기'),
    desc: `AI가 한 답에 나란히 추천한 두 나라, 100만 원은 어디서 더 무거울까요? 지금 환율로 재는 문제가 날마다 다섯 개씩 나오고, 휴대폰을 저울처럼 기울여 답할 수 있어요.`,
    data: {
      page: 'today',
      week: m.week,
      fxAsOf: m.fxAsOf,
      distortion: config.distortion,
      countries: [...m.countries, ...m.rest].map(clientCountry),
      ...quizData(m),
    }, // 풀던 문제의 나라가 새 주에 빠져도 이어서 풀 수 있게 모두 싣습니다
    body: t
      ? `<section class="sky game"><div class="wrap"><h1 id="ask">어느 가방이 더 무거울까?</h1><p class="sub" id="whose">${askOf(q.text, m.models[t.ai].name)}</p>
<div id="play"><div class="board" id="board"><i class="post"></i><i class="beam"></i>${pan(get(t.left), 'left')}${pan(get(t.right), 'right')}</div></div><div id="over" hidden><ul class="recap" id="recap"></ul></div></div></section>
<section class="counter"><div class="wrap play"><div class="row"><ol class="marks" id="marks" aria-label="오늘 푼 문제">${'<li></li>'.repeat(5)}</ol><p id="round">${day(m.today).slice(6)} 문제</p></div><div id="told" role="status"><p class="say">같은 100만 원도 환율이 평소보다 유리하면 무거워져요. <b>내 돈이 더 무거울 것 같은 가방</b>을 눌러보세요.</p></div><div class="acts" id="after"></div><p id="done" role="status"></p><p class="src" id="proof">${day(m.week)} 주 측정, 출처: GenRank.com</p></div></section>
<section class="qs"><div class="wrap"><h2>나란히 추천받아도<br>무게는 달라요</h2><p class="intro">이번 주 AI 답 ${m.talk.answers}개에는 환율로 잴 수 있는 나라 짝이 ${whole(all.length)}개 나란히 적혀 있었어요. 그중 <b>${whole(wide)}개</b>는 100만 원이 ${MIN_GAP}만 원어치 넘게 차이 나요. 문제는 모두 이 짝에서 나와요. 차이가 큰 짝부터 내서 갈수록 어려워져요.</p>
<ul class="qlist"><li><a href="../index.html">가려던 나라 대신 갈 곳 찾기</a></li><li><a href="../index.html#finding">AI 답 하나 안의 차이 보기</a></li><li><a href="../answer/index.html">내가 받은 AI 답 달아보기</a></li><li><a href="../about/index.html">무게를 재는 법</a></li></ul>
<p class="src">${day(m.week)} 주 측정, 출처: GenRank.com. 환율 ${day(m.fxAsOf)} 기준. 기준이 되는 평소 환율은 최근 10년 평균이에요.</p></div></section>`
      : `<section class="sky plain"><div class="wrap"><h1 id="ask">오늘은 문제를 쉬어요</h1><p class="sub">이번 주에는 나란히 견줄 나라가 모자라요. <a href="../index.html">첫 화면</a>에서 가려던 나라를 달아보세요.</p></div></section>`,
  });
}
/** 받은 AI 답 달아보기. 예시 답을 달아 본 결과를 HTML에 담아 두고, 글을 붙여 넣으면 브라우저가 같은 함수로 다시 그립니다. */
export const EXAMPLE = '유럽이라면 스위스와 이탈리아가 좋아요. 가까운 곳은 도쿄나 다낭, 쉬고 싶다면 몰디브를 추천해요.';
export function answer(m) {
  const list = [...m.countries, ...m.rest].map(clientCountry),
    get = (p) => list.find((c) => c.p === p),
    j = judge(findPlaces(EXAMPLE), get, config.distortion),
    cities = places.length;
  return layout(m, {
    path: 'answer/',
    og: m.og?.has('answer.png') ? 'answer' : 'home',
    title: '받은 AI 답 달아보기: 어느 나라가 가장 무거울까?',
    also: 'play.js paste.js',
    off: '글을 붙여 넣을 수 없어요. 나라마다 잰 무게는 첫 화면 아래 목록에 모두 적혀 있어요.',
    broken: '화면 기능을 불러오지 못했어요. 다시 불러오면 답을 달아볼 수 있어요.',
    ld: crumbs('받은 AI 답 달아보기'),
    desc: 'AI가 추천해 준 여행지 글을 붙여 넣으면, 나온 나라를 모두 찾아 지금 환율로 재요. 맨 먼저 말한 나라보다 내 돈이 더 무거운 곳이 있는지 바로 보여요.',
    data: { page: 'answer', week: m.week, fxAsOf: m.fxAsOf, distortion: config.distortion, countries: list },
    body: `<section class="sky plain paste"><div class="wrap"><h1><span>받은 AI 답,</span> <span>저울에 달아보기</span></h1><p class="sub">AI가 추천해 준 글을 그대로 붙여 넣으세요. 글 속 나라 이름이 지금 환율만큼 무거워져요.</p>
<form onsubmit="return false"><label for="answer">AI가 준 답</label><textarea id="answer" rows="4" maxlength="30000" spellcheck="false" autocomplete="off" placeholder="${esc(EXAMPLE)}" aria-describedby="private"></textarea>
<div class="acts"><button type="button" id="paste">붙여넣기</button><button type="button" id="clear" hidden>지우기</button></div></form>
<p class="src" id="private">글은 이 브라우저 안에서만 읽어요. 어디로도 보내지 않고, 저장하지도 않아요.</p></div></section>
<section class="counter weighed" id="weighed"><div class="wrap play"><h2 class="hint" id="head" tabindex="-1">예시 답을 달아본 결과</h2><div class="hung" id="hung">${hungText(EXAMPLE, get, B, config.distortion)}</div><p class="src" id="how">무거운 나라는 커져서 가라앉고, 가벼운 나라는 떠올라요. 이름을 꾹 누르면 들려요.</p><div id="board">${boardHtml(j, B, config.distortion)}</div>
<div id="told" role="status"><p class="say">${verdictOf(j, B, config.distortion)}</p></div>${budgetInput()}
<div class="acts" id="after"><button type="button" id="back">환율 넣어 되묻기</button><button type="button" id="keep">이 답 맡겨두기</button><button type="button" id="share">결과 보내기</button><button type="button" id="pic">그림으로 보내기</button></div><p id="done" role="status"></p></div></section>
${decadeSection(
  pastedDecade(
    j.rows.map((x) => list.find((c) => c.p === x.p)),
    m.history,
    config.distortion,
  ),
  j.rows.map((x) => x.p).join(),
)}<section class="direct"><div class="wrap"><h2>복사하지 않고<br>AI 앱에서 바로 달기</h2><ol><li><b>1</b>안드로이드 휴대폰에서 이 사이트를 홈 화면에 추가해요.</li><li><b>2</b>AI 앱에서 받은 답을 골라 공유를 눌러요.</li><li><b>3</b>‘환율 저울’을 누르면 글이 이 저울에 바로 올라와요.</li></ol><p class="src">글은 휴대폰 안에서만 옮겨지고, 들어온 뒤에는 지워요. 아이폰에서는 답을 복사한 다음 위의 붙여넣기를 눌러 주세요.</p></div></section>
<section class="qs"><div class="wrap"><div id="listed"><h2>답에 나온 나라,<br>무거운 순서로</h2><p class="intro" id="basis">${basis(j)}</p><ul class="cells picks" id="rows">${rowsHtml(j, B, config.distortion, '../')}</ul>
<div id="more">${moreHtml(j, list, B, config.distortion, '../')}</div></div>
<p class="src" id="src">환율 ${day(m.fxAsOf)} 기준이고, 100만 원어치가 최근 10년 평균이에요. 물가는 세계은행 ${m.pppYear || ''}년 값이에요. 자주 추천받는 나라는 ${day(m.week)} 주 측정, 출처: GenRank.com</p>
<details class="rest"><summary>어떤 이름을 알아보나요?</summary><p class="intro">나라 ${list.length}곳과 도시, 섬 이름 ${cities}개를 알아봐요. Tokyo나 Bali처럼 영어로 적은 이름도 자주 나오는 것은 알아봐요. 도시가 나오면 그 나라의 환율로 재요. 비교하느라 잠깐 나온 나라도 함께 세고, ‘빈’이나 ‘나라’처럼 다른 뜻으로 더 자주 쓰는 도시 이름은 건너뛰어요.</p></details></div></section>`,
  });
}
export function home(m) {
  const q = m.start || m.questions[0],
    first = m.byPath.get(q.pair?.from) || m.countries[0],
    best = q.pair && m.byPath.get(q.pair.to);
  const t = m.talk;
  const rateLine =
    t.rate === 0
      ? `그런데 답 ${t.answers}개 중<br>환율을 말한 답은 없었어요`
      : `그런데 답 ${t.answers}개 중<br>환율을 말한 답은 ${t.rate}개예요`;
  return layout(m, {
    path: '',
    title: config.name,
    og: 'home',
    also: 'today.js',
    ld: (url) => ({
      '@type': 'WebApplication',
      name: config.name,
      url,
      inLanguage: 'ko',
      applicationCategory: 'TravelApplication',
      operatingSystem: 'Web',
      isAccessibleForFree: true,
      isBasedOn: genrankUrl.category(m.category.key),
      description: '가려던 나라 대신, 같은 이유로 AI가 추천한 나라 중 지금 환율로 내 돈이 더 무거운 곳을 찾아주는 저울',
    }),
    desc: `가려던 나라와 여행 이유를 고르면, 같은 이유로 AI가 추천한 나라 중 지금 환율로 내 돈이 더 무거운 곳을 찾아요.${best ? ` ${esc(first.name)} 대신 ${esc(josa(best.name, '이면', '면'))} 100만 원에 ${gain(first, best, B, config.distortion)}만 원어치 더.` : ''}`,
    data: {
      page: 'home',
      first: first.path,
      why: q.key,
      week: m.week,
      fxAsOf: m.fxAsOf,
      distortion: config.distortion,
      countries: [...m.countries, ...m.rest].map(clientCountry),
      ...quizData(m),
      src: Object.fromEntries([...m.countries, ...m.rest].map((c) => [c.path, srcLine(m, c)])),
    },
    body: `${desk(m, first, q)}
${hungSection(m)}${weekSection(m)}
${teaser(m)}
${spreadSection(m)}
<section class="talk"><div class="wrap"><h2>${rateLine}</h2>
<p class="intro">물가나 가성비를 말한 답은 ${t.price}개였어요. ${talkLine(t)}</p>
${
  t.quotes.length
    ? `<ul class="quotes">${t.quotes
        .slice(0, 4)
        .map(
          (x) =>
            `<li><blockquote>${esc(x.quote)}</blockquote><p>${esc(x.name)}, ${ext(genrankUrl.question(x.question.slug), 'GenRank에서 답 전체 보기')}</p></li>`,
        )
        .join('')}</ul>`
    : ''
}</div></section>
<section class="belts" id="questions"><div class="wrap"><h2>같은 부탁이라도<br>더 무거운 가방이 있어요</h2>
<p class="intro">AI에게 던진 질문 ${m.questions.length}개마다, 많이 추천받았지만 내 돈이 덜 무거운 나라와 그 대신 갈 나라를 하나씩 골랐어요. <span class="key heavy"></span>빨간 가방은 내 돈이 평소보다 무거운 나라, <span class="key even"></span>노란 가방은 비슷한 나라, <span class="key light"></span>회색 가방은 가벼운 나라예요.</p>
${pairs(m)}
<p class="src">${day(m.week)} 주 측정, 출처: GenRank.com. ${ext(genrankUrl.category(m.category.key), 'GenRank에서 원본 보기')}</p></div></section>
<section class="all" id="countries"><div class="wrap"><h2>추천받은 나라 ${m.countries.length}곳 모두 재기</h2>${fameLine(m)}<p class="intro">내 돈이 무거운 나라부터 적었어요. 위에서 바꾼 예산이 여기에도 적용돼요.</p>
${countryList(m)}
<p class="src">${day(m.week)} 주 측정, 출처: GenRank.com. 환율 ${day(m.fxAsOf)} 기준.</p></div></section>`,
  });
}

/** 추천 순위와 무게의 관계를 어떻게 봤는지(재는 법 페이지) */
function fameNote(m) {
  const f = fame(m.countries);
  return f
    ? ` 많이 추천받는 나라일수록 내 돈도 무거운지는, 환율로 잴 수 있는 ${f.n}곳의 추천 순위와 무게를 순위상관(스피어만)으로 견줬어요. 1에 가까우면 나란히 움직이고 0에 가까우면 관계가 없다는 뜻인데, 이번 주는 ${f.rho.toFixed(2).replace('-', '−')}이에요.`
    : '';
}
/** 추천 순위와 무게의 관계. 우연으로 보기 어려울 만큼 뚜렷하거나(2/√n), 거의 없을 때만 말합니다. */
export function fameLine(m) {
  const f = fame(m.countries);
  if (!f || !f.light) return '';
  const strong = Math.abs(f.rho) >= 2 / Math.sqrt(f.n);
  const more = strong
    ? ` 많이 추천받는 나라일수록 내 돈이 ${f.rho > 0 ? '무거운' : '가벼운'} 편이었어요.`
    : Math.abs(f.rho) < 0.15
      ? ' 추천을 많이 받는 것과 내 돈이 무거운 것은 거의 관계가 없었어요.'
      : '';
  return `<p class="intro">AI 추천 20위 안에서 잴 수 있는 ${f.top}곳 중 <b>${f.light}곳</b>은 내 돈이 평소보다 3% 넘게 가벼워요.${more}</p>`;
}

export function verdict(c) {
  const r = w(c);
  if (r.status !== 'ok')
    return `${esc(c.name)}에서는<br>${r.status === 'nofx' ? '아직 재지 못했어요' : '환율만으로 못 재요'}`;
  return `${esc(c.name)}에서는 지금<br>${r.power >= 1.03 ? '내 돈이 무거워요' : r.power <= 0.97 ? '내 돈이 가벼워요' : '평소와 비슷해요'}`;
}

function chart(c) {
  const W = 680,
    H = 280,
    L = 74,
    R = 12,
    T = 16,
    Bm = 30;
  const pts = c.weekly.map(([d, v]) => [Date.parse(d), (100 * c.fx.avg) / v, d]);
  const x0 = pts[0][0],
    x1 = pts.at(-1)[0];
  const vs = pts.map((p) => p[1]);
  const lo = Math.floor(Math.min(...vs, 95) / 10) * 10,
    hi = Math.ceil(Math.max(...vs, 105) / 10) * 10;
  const X = (t) => L + ((t - x0) / (x1 - x0)) * (W - L - R),
    Y = (v) => T + ((hi - v) / (hi - lo)) * (H - T - Bm);
  const step = hi - lo > 60 ? 20 : 10;
  const ticks = [];
  for (let v = lo; v <= hi; v += step) ticks.push(v);
  const years = [];
  for (let y = new Date(x0).getUTCFullYear() + 1; Date.UTC(y, 0, 1) < x1; y++)
    if (y % 2 === new Date(x1).getUTCFullYear() % 2) years.push(y);
  const line = pts.map((p, i) => `${i ? 'L' : 'M'}${X(p[0]).toFixed(1)} ${Y(p[1]).toFixed(1)}`).join('');
  const last = pts.at(-1);
  return `<figure class="chart"><figcaption>100만 원의 무게, 최근 10년 (만 원어치)</figcaption>
<div class="plot" id="plot" tabindex="0" role="img" aria-label="${esc(c.name)}에서 100만 원의 무게. 가장 가벼울 때 ${one(Math.min(...vs))}만 원어치, 가장 무거울 때 ${one(Math.max(...vs))}만 원어치, 지금 ${one(last[1])}만 원어치. 좌우 화살표로 날짜를 옮길 수 있어요.">
<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true">${ticks.map((v) => `<line x1="${L}" x2="${W - R}" y1="${Y(v).toFixed(1)}" y2="${Y(v).toFixed(1)}" stroke="${v === 100 ? '#8FA6B3' : '#2C4452'}" stroke-width="1" vector-effect="non-scaling-stroke"/>`).join('')}
<path d="${line}" fill="none" stroke="#8FE0FF" stroke-width="2" stroke-linejoin="round" vector-effect="non-scaling-stroke"/><line id="cross" y1="${T}" y2="${H - Bm}" stroke="#fff" stroke-width="1" vector-effect="non-scaling-stroke" visibility="hidden"/></svg>
${ticks.map((v) => `<span class="y" style="top:${((Y(v) / H) * 100).toFixed(2)}%">${v === 100 ? '<b>평소 100</b>' : v}</span>`).join('')}${years.map((y) => `<span class="x" style="left:${((X(Date.UTC(y, 0, 1)) / W) * 100).toFixed(2)}%">${y}</span>`).join('')}
<span class="dot" id="dot" style="left:${((X(last[0]) / W) * 100).toFixed(2)}%;top:${((Y(last[1]) / H) * 100).toFixed(2)}%"></span><div class="tip" id="tip" hidden></div></div>
<details><summary>해마다 평균을 표로 보기</summary><table><thead><tr><th scope="col">연도</th><th scope="col">100만 원의 무게</th></tr></thead><tbody>${yearly(
    c,
  )
    .map(([y, v]) => `<tr><td>${y}</td><td>${one(v)}만 원어치</td></tr>`)
    .join('')}</tbody></table></details></figure>
<script type="application/json" id="series">${JSON.stringify({ W, H, L, R, T, Bm, lo, hi, pts: pts.map((p) => [p[2], Number(p[1].toFixed(1))]) })}</script>`;
}

/** 나라 페이지에서 대신 갈 나라. 바꿀 곳이 없는 여행 이유는 한 줄로 묶고, 거꾸로 이 나라를 달면 이득인 나라를 보여줍니다. */
function instead(m, c, asked, r, root) {
  const yes = asked.filter((x) => x.s.list.length),
    no = asked.filter((x) => !x.s.list.length),
    link = (x) => `<a href="${toolLink(root, c.path, x.q)}">${esc(x.q.label)}</a>`,
    ok = r.status === 'ok'; // 이 나라를 잴 수 없으면 어느 쪽이 더 무거운지 말하지 않습니다
  const list = yes
    .map(
      (x) =>
        `<li>${link(x)}<p>${x.s.list.map((y) => `<span><b>${esc(y.c.name)}</b> ${ok ? `<i data-gain="${c.path}|${y.p}">${plus(gain(c, y.c, B, config.distortion))}만</i>` : `<i data-worth="${y.p}">${w(y.c).worth}만</i>`}${ok || c.price ? ` <small>${y.price.short}</small>` : ''}</span>`).join('')}</p></li>`,
    )
    .join('');
  const rest = no.length
    ? `<p class="off">${!ok ? '함께 추천받은 나라를 못 찾은 여행: ' : '바꿔 달 곳이 없는 여행: '}${no.map(link).join(', ')}</p>`
    : '';
  const from = ok ? lighter(m, c, asked) : [];
  const back = from.length
    ? `<h2>이 나라 대신이라면<br>${esc(josa(c.name, '이', '가'))} 더 무거워요</h2><p class="intro">같은 질문에서 함께 추천받았지만 내 돈이 덜 무거운 나라예요. ${esc(c.name)} 물가가 더 비싼 경우는 뺐어요.</p><ul class="qlist alts">${from.map((x) => `<li><a href="${root}index.html?to=${x.c.path}&amp;for=${encodeURIComponent(x.q.key)}&amp;tag=${c.path}">${esc(x.c.name)} 대신 ${esc(c.name)}</a><p><span><i data-gain="${x.c.path}|${c.path}">${plus(gain(x.c, c, B, config.distortion))}만</i> <small>${x.price.short}</small></span></p></li>`).join('')}</ul>`
    : '';
  if (!ok)
    return `<section class="qs"><div class="wrap"><h2>${esc(josa(c.name, '과', '와'))} 함께<br>추천받은 나라</h2><p class="intro">${esc(josa(c.name, '은', '는'))} 저울에 못 올려서 어느 쪽이 더 무거운지는 말할 수 없어요. ${yes.length ? `이번 주에 ${esc(josa(c.name, '을', '를'))} 추천한 질문에서 AI 두 곳 이상이 추천한 나라를 ${c.price ? '물가도 낮거나 비슷한 곳부터' : '내 돈이 무거운 순서로'} 적었어요. 여행 이유를 누르면 그 나라들을 저울에 달아볼 수 있어요.</p><ul class="qlist alts">${list}</ul>` : `이번 주에 ${esc(josa(c.name, '을', '를'))} 추천한 질문에서 AI 두 곳 이상이 추천한 다른 나라도 찾지 못했어요.</p>`}${rest}</div></section>`;
  // 질문을 가리지 않고 잴 수 있는 모든 나라와 견줘도 더 무거운 곳이 없을 때만 '없다'고 말합니다.
  const heaviest = [...m.countries, ...m.rest].every((x) => w(x).status !== 'ok' || w(x).power <= r.power * 1.03);
  return `<section class="qs"><div class="wrap">${yes.length ? `<h2>${esc(c.name)} 대신<br>내 돈이 더 무거운 나라</h2><p class="intro">이번 주에 ${esc(josa(c.name, '을', '를'))} 추천한 질문에서, AI 두 곳 이상이 추천한 나라만 찾았어요. 여행 이유를 누르면 저울에서 바꿔 달아볼 수 있어요. 물가도 낮거나 비슷한 나라를 먼저 적었어요.</p><ul class="qlist alts">${list}</ul>${rest}` : `<h2>${heaviest ? `${esc(c.name)}보다<br>무거운 가방은 없어요` : `${esc(c.name)} 대신<br>바꿔 달 나라는 못 찾았어요`}</h2><p class="intro">이번 주에 ${esc(josa(c.name, '을', '를'))} 추천한 질문 ${asked.length}개를 모두 찾아봐도, AI 두 곳 이상이 추천한 나라 중 내 돈이 3% 넘게 더 무거운 곳은 없었어요. 꼬리표를 그대로 두세요.</p>${rest}`}${back}</div></section>`;
}
/** 같은 질문에서 함께 추천받았지만 내 돈이 덜 무거운 나라. 저울의 규칙(swaps)이 이 나라를 권하고 물가도 더 비싸지 않을 때만 넣습니다. */
function lighter(m, c, asked) {
  const get = (p) => m.byPath.get(p),
    out = new Map();
  for (const { q } of asked)
    for (const [p, ais] of Object.entries(q.by)) {
      if (p === c.path || w(get(p)).status !== 'ok') continue;
      const hit = swaps(p, q, get, config.distortion, 3, c.path).list.find((x) => x.p === c.path);
      if (hit && hit.price.kind !== 'dear' && ais.length > (out.get(p)?.n || 0))
        out.set(p, { c: get(p), q, n: ais.length, price: hit.price });
    }
  return [...out.values()].sort((a, b) => b.n - a.n || a.c.rank - b.c.rank).slice(0, 4);
}

export function country(m, c) {
  const i = m.countries.indexOf(c),
    r = w(c),
    root = '../../';
  const get = (p) => m.byPath.get(p);
  const asked = m.questions
    .filter((q) => q.by[c.path])
    .map((q) => ({ q, s: swaps(c.path, q, get, config.distortion) }));
  const others = [...new Set(asked.flatMap((x) => x.s.list.map((y) => y.c)))],
    swap = asked.find((x) => x.s.list.length)?.s.list[0];
  const near = (c.rank ? [m.countries[i - 1], m.countries[i + 1]] : m.countries.slice(0, 2)).filter(Boolean),
    ranked = c.rank ? `AI 추천 ${c.rank}위, ${change(c)}.` : '이번 주 AI 추천 순위에는 없는 나라예요.';
  const cells = c.cells
    .filter((x) => x.trials)
    .map((x) => ({ ...x, name: m.models.find((k) => k.id === x.model)?.name || x.model }))
    .sort((a, b) => b.mentions - a.mentions);
  const now =
    r.status === 'ok'
      ? `${c.name}에서 지금 100만 원은 ${r.money}, 평소 환율로 치면 ${r.worth}만 원어치예요(${r.flat ? '평소와 거의 같음' : r.pct}).`
      : r.status === 'nofx'
        ? `${c.name} 돈은 믿고 쓸 만한 최근 환율이 없어 아직 재지 못했어요.`
        : `${josa(c.name, '은', '는')} 물가가 크게 올라 환율만으로는 내 돈의 무게를 잴 수 없어요.`;
  return layout(m, {
    path: `country/${c.path}/`,
    og: m.og?.has(`${c.path}.png`) ? c.path : 'home',
    title: `${c.name} 여행 환율과 대신 갈 나라`,
    ld: crumbs(`${c.name} 여행 환율`),
    hide: !c.rank && !c.fx, // 순위도 환율도 없는 나라는 알려줄 것이 적어 검색에는 내놓지 않습니다.
    desc: `${now} ${ranked}${swap ? ` ${r.status === 'ok' ? '대신 갈 만한' : '함께 추천받은'} 나라는 ${swap.c.name}.` : ''} ${day(m.fxAsOf)} 환율 기준.`,
    data: {
      page: 'country',
      first: c.path,
      week: m.week,
      fxAsOf: m.fxAsOf,
      distortion: config.distortion,
      countries: [...new Set([c, ...others, ...(r.status === 'ok' ? lighter(m, c, asked).map((x) => x.c) : [])])].map(
        clientCountry,
      ),
    },
    body: `${scale(m, c, verdict(c))}
${c.weekly && r.status === 'ok' ? `<section class="dark"><div class="wrap"><h2>10년을 저울에 올려보면</h2><p class="intro">선이 위에 있을수록 원화로 더 많이 바꿀 수 있던 때예요. 1년 전 같은 날에는 100만 원이 ${one((100 * c.fx.avg) / c.yearAgo)}만 원어치였어요.${c.real ? ` 그동안 한국과 ${esc(c.name)}의 물가가 다르게 오른 것까지 빼고 재면 지금 무게는 <b>${r.real}만 원어치</b>예요.` : ''}</p>${chart(c)}<p class="src">환율 출처: ${SOURCES[c.source]}, ${day(c.asOf)}까지. 주마다 마지막 고시일 값.</p></div></section>` : ''}
${asked.length ? instead(m, c, asked, r, root) : `<section class="qs"><div class="wrap"><h2>${esc(c.name)} 대신 갈 나라</h2><p class="intro">이번 주 질문의 답에는 ${esc(josa(c.name, '이', '가'))} 나오지 않았어요. 여행 이유를 고르면 대신 갈 만한 나라를 찾아드려요.</p><ul class="qlist"><li><a href="${root}index.html?to=${c.path}">여행 이유 고르러 가기</a></li></ul></div></section>`}
${
  c.rank
    ? `<section class="who"><div class="wrap"><h2>${esc(josa(c.name, '을', '를'))} 추천한 AI</h2>${cells.length ? `<p class="intro">최근 4주 동안 같은 질문 ${m.questions.length}개를 반복해 물었을 때 답에 나온 횟수예요.</p><ul class="cells">${cells.map((x) => `<li><span>${esc(x.name)}</span><b>${x.trials}번 중 ${x.mentions}번</b></li>`).join('')}</ul>` : '<p class="intro">AI별 횟수는 상위 50개 나라까지만 나와요.</p>'}
<p class="src">${day(m.week)} 주까지 측정, 출처: GenRank.com. ${ext(genrankUrl.entity(c.slug), `GenRank에서 ${esc(c.name)} 보기`)}</p></div></section>
`
    : ''
}<section class="near"><div class="wrap">${near.map((n) => `<a href="${root}country/${n.path}/index.html">AI 추천 ${n.rank}위 <b>${esc(n.name)}</b></a>`).join('')}<a href="${root}index.html#countries">모든 나라 보기</a></div></section>`,
  });
}

export function question(m, q) {
  const root = '../../',
    get = (p) => m.byPath.get(p);
  const used = byWeight(Object.keys(q.by).map(get)),
    best = used.find((c) => w(c).status === 'ok');
  const who = (c) => {
    const n = q.by[c.path];
    return n.length === q.n
      ? `AI ${q.n}곳 모두 추천`
      : `AI ${n.length}곳 추천: ${n.map((i) => esc(m.models[i].name)).join(', ')}`;
  };
  const a = q.pair && get(q.pair.from),
    b = q.pair && get(q.pair.to);
  return layout(m, {
    path: `question/${q.key}/`,
    og: m.og?.has(`q-${q.key}.png`) ? `q-${q.key}` : 'question',
    title: q.text,
    also: 'play.js',
    ld: crumbs(q.text),
    desc: `“${q.text}”라고 묻자 AI ${q.n}곳이 추천한 나라 ${used.length}곳을 지금 환율로 쟀어요.${best ? ` 내 돈이 가장 무거운 곳은 ${best.name}, 100만 원이 ${w(best).worth}만 원어치예요.` : ''}`,
    data: {
      page: 'question',
      week: m.week,
      fxAsOf: m.fxAsOf,
      distortion: config.distortion,
      countries: used.map(clientCountry),
    },
    body: `<section class="sky plain"><div class="wrap"><h1>${esc(q.text)}</h1><p class="sub">AI ${q.n}곳이 추천한 나라 ${used.length}곳을 지금 환율로 쟀어요.${best ? ` 내 돈이 가장 무거운 곳은 <a href="${root}country/${best.path}/index.html">${esc(best.name)}</a>, 가장 많은 AI가 고른 곳은 ${mostPicked(m, q)}` : ''}</p>${budgetInput()}</div></section>
${a ? `<section class="belts"><div class="wrap"><h2>${esc(a.name)} 대신<br>${esc(josa(b.name, '이면', '면'))} <span class="nb"><span data-gain="${a.path}|${b.path}">${plus(gain(a, b, B, config.distortion))}만</span> 원어치</span></h2><ul class="pairs-list one"><li><a class="swap" href="${toolLink(root, a.path, q)}">${bagWith(a)}<span class="mid">대신</span>${bagWith(b)}<span class="plus"><small>저울에 올려<br>더 보기</small></span></a></li></ul></div></section>` : ''}
${decade(m, q)}${firstTable(m, q, root)}<section class="who"><div class="wrap"><h2>무거운 가방부터</h2><ul class="cells picks">${used.map((c) => `<li><a href="${root}country/${c.path}/index.html">${smallBag(kind(c), w(c).status === 'ok' ? bagScale(w(c).power) : 0.86)}<span><b>${esc(c.name)}</b><small>${who(c)}</small></span></a><b data-list="${c.path}">${worthText(c)}</b></li>`).join('')}</ul>
<p class="src">${day(q.week || m.week)} 주 측정, 출처: GenRank.com. ${ext(genrankUrl.question(q.slug), 'GenRank에서 이 질문 보기')}</p></div></section>
<section class="near"><div class="wrap"><a href="${root}index.html#questions">다른 질문 보기</a></div></section>`,
  });
}
/** AI마다 맨 먼저 말한 나라와, 같은 답에 적힌 나라 중 내 돈이 가장 무거운 나라. 더 무거운 나라가 없는 답은 한 줄로 묶습니다. */
function firstTable(m, q, root) {
  const rows = m.firsts.rows.filter((x) => x.q === q),
    more = rows.filter((x) => x.top),
    n = rows.length,
    k = more.length,
    skip = m.firsts.unclear(q);
  if (!n) return '';
  const cell = (c, num, extra = '') =>
    `<a href="${root}country/${c.path}/index.html">${smallBag(kind(c), bagScale(w(c).power))}<span><b>${esc(c.name)}</b>${num}${extra}</span></a>`;
  const same = new Map();
  for (const x of rows) if (!x.top) same.set(x.first, (same.get(x.first) || 0) + 1);
  const kept = [...same]
    .sort((a, b) => b[1] - a[1])
    .map(([c, t]) => `<span class="nb"><a href="${root}country/${c.path}/index.html">${esc(c.name)}</a>(${t}곳)</span>`)
    .join(', ');
  const title =
    k === 1 && n === 1
      ? '견준 답 하나는<br>더 무거운 나라를 뒤에 적었어요'
      : k === n
        ? `답 ${n}개 모두<br>더 무거운 나라를 뒤에 적었어요`
        : k
          ? `답 ${n}개 중 ${k}개는<br>더 무거운 나라를 뒤에 적었어요`
          : '맨 먼저 추천한 나라보다<br>무거운 나라는 없었어요';
  return `<section class="qs"><div class="wrap"><h2>${title}</h2><p class="intro">AI 답은 맨 먼저 추천한 나라부터 눈에 들어와요. 그 나라와, 같은 답에 적힌 나라 중 내 돈이 가장 무거운 나라를 견줬어요. 3% 넘게 차이 날 때만 셌어요.</p>
${k ? `<table class="firsts"><thead><tr><th scope="col">AI</th><th scope="col">맨 먼저 추천한 나라</th><th scope="col">같은 답에서 가장 무거운 나라</th></tr></thead><tbody>${more.map((x) => `<tr><th scope="row">${esc(x.ai)}</th><td>${cell(x.first, `<i data-worth="${x.first.path}">${w(x.first).worth}만</i>`)}</td><td>${cell(x.top, `<i class="more" data-gain="${x.first.path}|${x.top.path}">${plus(gain(x.first, x.top, B, config.distortion))}만</i>`, `<small>${priceGap(x.first, x.top).short}</small>`)}</td></tr>`).join('')}</tbody></table>` : ''}
${kept ? `<p class="off">맨 먼저 추천한 나라보다 무거운 나라가 없던 답: ${kept}</p>` : ''}<p class="src">GenRank가 답에서 나라로 뽑은 곳끼리 견줬어요.${skip ? ` 도시나 지역을 첫째로 적었거나 여러 나라를 함께 첫째로 적은 답 ${skip}개는 뺐어요.` : ''}</p><p class="mine-too"><a class="go" href="${root}answer/index.html">내가 받은 AI 답도 달아보기</a></p></div></section>
`;
}
/** 가장 많은 AI가 고른 나라. 공동 1위는 추천 순위 순서로 모두 적습니다. */
function mostPicked(m, q) {
  const all = Object.entries(q.by),
    n = Math.max(...all.map(([, ais]) => ais.length)),
    tops = all
      .filter(([, ais]) => ais.length === n)
      .map(([p]) => m.byPath.get(p))
      .sort((x, y) => (x.rank || 999) - (y.rank || 999));
  return `${tops.map((c) => esc(c.name)).join(', ')}<span class="nb">(AI ${n}곳${tops.length > 1 ? '씩' : ''})이에요.</span>`;
}
function bisLine(m) {
  const all = [...m.countries, ...m.rest],
    d = all.filter((c) => c.source === 'BIS' && !c.est).map((c) => c.name),
    e = all.filter((c) => c.est).map((c) => c.name),
    n = all.filter((c) => !c.fx).map((c) => c.name);
  return [
    d.length && `${d.join(', ')}에 매일 환율을 썼어요.`,
    e.length &&
      `${e.join(', ')}에는 월별 환율만 있어, 마지막으로 공개된 달러 환율에 오늘 원/달러 환율을 합쳐 어림했어요. 지난 10년 동안 같은 기간에 4% 넘게 움직인 적이 있는 통화는 어림하지 않아요.`,
    n.length && `${n.join(', ')}의 환율은 충분히 최근 값이 없어 비워뒀어요.`,
  ]
    .filter(Boolean)
    .join(' ');
}
export function about(m) {
  const eg = m.countries.find((c) => w(c).status === 'ok'),
    r = w(eg);
  return layout(m, {
    path: 'about/',
    og: m.og?.has('about.png') ? 'about' : 'home',
    ld: crumbs('재는 법과 만든 방법'),
    title: '재는 법과 만든 방법',
    desc: '여행 환율 저울이 어떤 자료로, 어떤 식으로 무게를 재는지, 무엇을 재지 않는지 적었어요.',
    data: { page: 'about', countries: [] },
    body: `<section class="sky plain"><div class="wrap"><h1>재는 법과 만든 방법</h1></div></section><section class="prose"><div class="wrap">
<h2>무게를 재는 식</h2><p>예산에 최근 10년 평균 환율을 곱하고 지금 환율로 나눠요. ${esc(josa(eg.name, '은', '는'))} 1${eg.unit}의 10년 평균이 ${eg.fx.avg.toPrecision(4)}원, 지금이 ${eg.fx.now.toPrecision(4)}원이라 100만 원이 ${r.worth}만 원어치가 돼요. 평소 환율이었다면 ${r.worth}만 원을 바꿔야 받았을 돈을, 지금은 100만 원에 받는다는 뜻이에요. 날 수는 환율이 고시된 날만 세요(10년에 ${whole(eg.fx.days)}일).</p>
<h2>대신 갈 나라를 고르는 법</h2><p>고른 여행 이유와 같은 질문에서 AI 두 곳 이상이 추천한 나라만 후보로 삼아요. 그중 내 돈이 가려던 나라보다 3% 넘게 무거운 곳을 찾고, 현지 물가도 낮거나 비슷한 나라를 먼저, 물가가 10% 넘게 높은 나라를 나중에 보여줘요. 환율이 유리해도 물가가 비싸면 여행 경비는 더 들 수 있어서예요. 차이는 저울에 찍힌 두 숫자를 뺀 값이에요. 비행시간, 치안, 비자는 따지지 않아요.</p>
<h2>현지 물가</h2><p>세계은행이 나라마다 같은 물건 묶음의 값을 견준 구매력평가(가계 소비)를 써요. 집세처럼 여행자가 쓰지 않는 항목도 들어 있으니, 여행 경비가 아니라 나라 사이의 물가 차이를 어림하는 숫자로 봐주세요.</p>
<h2>재지 않는 것</h2><p>은행 환전 수수료, 항공권과 숙소 값은 들어 있지 않아요. 앞으로 환율이 오를지 내릴지도 말하지 않아요. 환율만 보면 물가가 폭등한 나라의 돈도 싸진 것처럼 보여요. 그래서 해마다 두 나라의 물가 차이를 빼고 다시 재서, 두 값이 ${Math.round((config.distortion - 1) * 100)}% 넘게 벌어지는 나라는 저울에 올리지 않아요${
      m.countries.some((c) => w(c).status === 'distorted')
        ? `(지금은 ${m.countries
            .filter((c) => w(c).status === 'distorted')
            .map((c) => c.name)
            .join(', ')})`
        : ''
    }. 물가 차이를 뺀 값은 나라별 페이지에 함께 적었어요.</p>
<h2>AI 추천은 어디서 왔나</h2><p>GenRank가 매주 AI ${m.models.length}곳에 같은 질문을 던져 모은 답이에요. 이 사이트는 GenRank API의 분야 순위, AI별 언급 횟수, 질문별 답을 읽어요. 답 전문은 저장하지 않고, 추천한 나라와 환율을 말한 한 문장만 남겨요. 답에 나온 이름 중 유럽이나 동남아시아 같은 권역, 앱과 여행사 이름은 뺐어요. 물가 언급은 '물가, 가성비, 저렴'이라는 말이 있는 답, 환율 언급은 '환율, 엔저, 원화 강세' 같은 말이 있는 답을 셌어요. 추천 순위는 여행지의 품질이나 인기 순위가 아니에요.${fameNote(m)}</p>
<h2 id="errors">자료가 늦거나 비거나 끊기면</h2><p>멈춘 척하지 않고 그 자리에 적어요. 아래 주소로 열면 진짜 응답 대신 그 상태를 넣어 직접 볼 수 있어요.</p><ul>${[
      ['slow', '느린 응답(3초 뒤)', NOTICE.slow],
      ['empty', '빈 응답', `${NOTICE.empty} [다시 시도]`],
      ['error', 'API 오류(503)', `${NOTICE.failed} [다시 시도]`],
    ]
      .map(([k, t, say]) => `<li><a href="../index.html?try=${k}#record">${t}</a>: “${say}”</li>`)
      .join(
        '',
      )}<li>끊긴 인터넷: “${NOTICE.offline}”</li><li>GenRank API가 응답하지 않은 날: “GenRank API가 응답하지 않아 (저장해 둔 주) 주 자료를 보여드려요. 내일 새벽에 다시 받아요.”</li></ul>
<h2>자료</h2><ul><li>AI 추천: ${ext('https://www.genrank.com', 'GenRank.com')}, ${day(m.week)} 주</li><li>환율: ${ext('https://www.ecb.europa.eu/stats/policy_and_exchange_rates/euro_reference_exchange_rates/html/index.en.html', '유럽중앙은행 기준환율')}, ${day(m.fxAsOf)}. 유로 기준 값을 원화 기준으로 바꿔 썼어요.</li><li>유럽중앙은행이 고시하지 않는 통화: ${ext('https://data.bis.org/topics/XRU', '국제결제은행(BIS) 환율 통계')}. ${bisLine(m)} 통화 이름의 번역은 BIS의 공식 번역이 아니에요.</li><li>물가: ${ext('https://data.worldbank.org/indicator/PA.NUS.PRVT.PP', '세계은행 PA.NUS.PRVT.PP')}, CC BY 4.0</li><li>여행비 짐작과 실제: ${ext(SURVEY.url, '컨슈머인사이트 2024년 7월 29일 보도자료')}. 만든 사람의 경험이 아니라 여행자 조사 결과예요.</li><li>글꼴: Gothic A1 (<a href="../assets/fonts/OFL.txt">SIL Open Font License</a>). 이 사이트가 쓰는 글자만 떼어 함께 올렸어요.</li></ul>
<h2>되감기는 이렇게 재요</h2><p>첫 화면에서 손잡이를 밀면, 그달의 평균 환율로 100만 원을 다시 재요. 기준은 지금 저울과 같은 최근 10년 평균 환율이라 두 숫자를 바로 견줄 수 있어요. 그때의 물가는 들어 있지 않아요.</p>
<h2>10년 돌려보기는 이렇게 세요</h2><p>지금 받은 AI 답의 나라들을 최근 10년 동안 달마다 그달 평균 환율로 다시 달아요. 그때 AI에게 물었던 답이 아니라, 같은 답을 다른 달에 들고 갔다면 어땠을지를 보는 거예요. 질문 페이지에서는 AI 두 곳 이상이 추천한 나라만 넣고, 유로처럼 같은 돈을 쓰는 나라는 한 줄로 묶어요. 거의 비긴 달까지 세면 환율이 조금만 움직여도 횟수가 달라지니까, 그때까지 가장 무겁던 나라보다 3% 넘게 무거운 나라가 나타났을 때만 바뀐 것으로 세요. 가방 크기는 차이가 보이게 실제 비율보다 크게 벌렸어요.</p>
<h2>들어보기는 이렇게 만들었어요</h2><p>가방을 꾹 누르면 무거운 가방일수록 천천히, 조금만 들려요. 차이를 손으로 알 수 있게 실제 비율보다 크게 벌렸고, 숫자는 저울에 찍힌 값이 맞아요. 진동은 안드로이드 휴대폰에서만 울려요.</p>
<h2>오늘의 가방 맞히기는 이렇게 내요</h2><p>AI가 답 하나에 함께 추천한 나라끼리 짝을 짓고, 100만 원의 무게가 ${MIN_GAP}만 원어치 넘게 차이 나는 짝에서 날마다 다섯 개를 뽑아요. 한국 시각 0시에 바뀌고, 같은 날에는 누구나 같은 문제를 받아요. 점수와 이어서 푼 날은 이 브라우저에만 저장하고 어디에도 보내지 않아요. 휴대폰을 기울여 고를 때는 수평으로 한 번 든 다음 한쪽으로 20도 넘게 기울여 0.5초 멈춰야 답으로 세요. 기울기는 단추를 눌렀을 때만 읽고, 어디로도 보내지 않아요.</p>
<h2>받은 AI 답은 이렇게 달아요</h2><p>글은 그대로 두고 나라 이름에만 무게를 실어요. 평소보다 내 돈이 무거운 나라는 글자가 커져서 가라앉고, 가벼운 나라는 작아져서 떠올라요. 차이가 보이게 실제 비율보다 크게 벌렸고, 이름 아래 숫자가 맞는 값이에요. 붙여 넣은 글에서 나라 82곳의 이름과 도시, 섬 이름을 찾아 나온 순서대로 적고, 맨 먼저 나온 나라와 가장 무거운 나라를 저울 양쪽에 올려요. 3% 넘게 무거울 때만 더 무겁다고 말해요. 글은 이 브라우저 안에서만 읽고 보내지도 저장하지도 않아요. 맡겨두는 기록과 보내는 주소에는 나라 이름, 예산, 그날의 무게처럼 저울에 필요한 것만 있어요. 보내는 그림도 이 브라우저 안에서 그려요.</p>
<h2>만든 방법</h2><p>주제와 화면 방향은 사람이 골랐고, 기획 초안, 코드, 그림, 글은 Claude Code로 만들었어요. 그림은 모두 코드로 그린 SVG예요.</p></div></section>${guess()}`,
  });
}
/** 주소를 읽기 쉽게 바꾸기 전에 나눈 링크도 열리게, 예전 주소에는 새 주소로 보내는 쪽만 남깁니다. */
export const movedTo = (q) => `<!doctype html>
<html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${esc(q.text)}</title><meta name="robots" content="noindex"><meta http-equiv="refresh" content="0; url=../${q.key}/">${config.siteUrl ? `<link rel="canonical" href="${config.siteUrl}/question/${q.key}/">` : ''}</head><body><p>주소가 바뀌었어요. <a href="../${q.key}/index.html">${esc(q.text)}</a></p></body></html>
`;
export const notFound = (m) =>
  layout(m, {
    path: '',
    og: 'home',
    abs: true,
    hide: true,
    title: '페이지를 찾지 못했어요',
    desc: '주소를 다시 확인해 주세요.',
    data: { page: '404', countries: [] },
    body: `<section class="sky plain"><div class="wrap"><h1>이 가방은<br>다른 비행기에 실렸나 봐요</h1><p class="sub">주소가 틀렸거나, 이번 주 측정에서 빠진 질문이에요.</p></div></section>
<section class="qs"><div class="wrap"><h2>여기서 다시 찾아보세요</h2><ul class="qlist">${[['index.html', '가려던 나라 대신 갈 곳 찾기'], ['today/index.html', '오늘의 가방 맞히기'], ['index.html#countries', '나라별 무게 모두 보기'], ...m.questions.map((q) => [`question/${q.key}/index.html`, q.text])].map(([u, t]) => `<li><a href="${config.siteUrl ? `${config.siteUrl}/` : './'}${u}">${esc(t)}</a></li>`).join('')}</ul></div></section>`,
  });
