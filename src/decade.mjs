// 같은 AI 답을 최근 10년 환율로 달마다 다시 답니다. 답은 그대로인데 가장 무거운 나라는 몇 번이나 바뀌었을까?
// 빌드와 브라우저가 함께 씁니다. h = {months: ['2016-12', ...], k: {JPY: [951, ...]}}: 달마다 잰 무게의 천분율(평소 = 1000)
import { esc, josa, monthLabel, one, weigh } from './shared.mjs';
import { smallBag } from './draw.mjs';

/** 질문의 후보: AI 두 곳 이상이 추천했고 환율로 잴 수 있는 나라. 많이 추천받은 순서입니다. */
export const candidates = (q, get, distortion) =>
  Object.entries(q.by)
    .filter(([p, ais]) => ais.length > 1 && get(p) && weigh(get(p), 1, distortion).status === 'ok')
    .sort((a, b) => b[1].length - a[1].length || (get(a[0]).rank || 999) - (get(b[0]).rank || 999))
    .map(([p]) => get(p));

/**
 * 달마다 가장 무거운 줄의 번호. 자리를 지키던 나라보다 3% 넘게 무거운 나라가 나타났을 때만 자리를 넘깁니다.
 * 거의 비긴 달까지 세면 환율이 0.1%만 움직여도 횟수가 달라져서, 대신 갈 나라를 고를 때와 같은 기준(3%)을 씁니다.
 */
export function leaders(ks, over = 1.03) {
  const out = [];
  for (let i = 0; i < (ks[0]?.length || 0); i++) {
    const at = ks.map((k) => k[i] ?? 0),
      max = Math.max(...at),
      last = out.at(-1);
    out.push(at[last] && max <= at[last] * over ? last : at.indexOf(max));
  }
  return out;
}

/** list = 견줄 나라들. 같은 돈을 쓰는 나라는 한 줄로 묶고, 한 번이라도 가장 무거웠던 나라만 줄로 남깁니다. */
export function reign(list, h) {
  const money = new Map();
  for (const c of list) if (h.k[c.cur]) money.set(c.cur, [...(money.get(c.cur) || []), c]);
  const all = [...money].map(([cur, same]) => ({
    p: same[0].p,
    name: same.length > 1 ? `${same[0].name} 외 ${same.length - 1}곳` : same[0].name,
    k: h.k[cur],
  }));
  if (all.length < 2) return null;
  const top = leaders(all.map((x) => x.k)),
    lanes = all
      .map((x, n) => {
        const on = top.flatMap((t, i) => (t === n ? [i] : []));
        return { ...x, on, mid: on.reduce((s, i) => s + i, 0) / on.length };
      })
      .filter((x) => x.on.length)
      .sort((a, b) => a.mid - b.mid); // 먼저 무거웠던 나라가 위에 와서, 자리가 넘어가는 모습이 계단으로 보입니다
  return {
    n: list.length,
    lanes,
    changes: top.filter((t, i) => i && t !== top[i - 1]).length,
    never: all.filter((x) => !lanes.some((l) => l.p === x.p)).map((x) => x.name),
  };
}

const KIND = (k) => (k > 1030 ? 'heavy' : k < 970 ? 'light' : 'even');
/** 줄에 놓인 작은 가방. 나라끼리의 차이가 보이도록 실제 비율보다 크게 벌렸습니다. */
export const laneBag = (k) => smallBag(KIND(k), Math.max(0.5, Math.min(1.08, 0.8 + (k / 1000 - 1) * 1.7)));
export const laneWorth = (k) => `${one(k / 10)}만`;
/** i번째 달에 자리를 지키던 나라(t번째 줄)를 적는 글. 다른 나라가 3% 안쪽으로 더 무거우면, 왜 자리가 그대로인지 함께 적습니다. */
export function atLine(month, lanes, t, i, times) {
  const x = lanes[t],
    over = lanes.reduce((a, b) => ((b.k[i] ?? 0) > (a.k[i] ?? 0) ? b : a), x);
  return `${monthLabel(month)} <b>${esc(x.name)}</b> ${laneWorth(x.k[i])} 원어치<small>여기까지 ${times}번 바뀜</small><small>${over === x ? '&nbsp;' : `${esc(josa(over.name, '이', '가'))} 더 무겁지만 3% 안쪽이라 그대로`}</small>`;
}

/** who, intro, source = 무엇을 달았고 어디서 왔는지 적는 글. 부르는 쪽에서 이스케이프합니다. */
function decadeHtml(r, h, { who, what, intro, source }) {
  const last = h.months.length - 1,
    now = r.lanes.find((x) => x.on.at(-1) === last);
  const bars = (on) => {
    let d = '';
    for (let i = 0; i < on.length;) {
      let j = i;
      while (on[j + 1] === on[j] + 1) j++;
      d += `M${on[i]} 0h${j - i + 1}v1h-${j - i + 1}z`;
      i = j + 1;
    }
    return d;
  };
  const say = `${what} 10년 환율로 달아보니 내 돈이 가장 무거운 나라가 ${r.changes}번 바뀌었어요. 지금은 ${josa(now.name, '이에요', '예요')}.`;
  return `<h2>${r.changes ? `${who} 그대로인데<br>가장 무거운 가방은 <span class="nb">${r.changes}번 바뀌었어요</span>` : `10년 내내 가장 무거운 가방은<br>${esc(now.name)}`}</h2>
<p class="intro">${intro} 최근 10년 환율로 달마다 달아봤어요. 파란 칸이 그때 가장 무겁던 나라예요. 3% 넘게 더 무거운 나라가 나타나면 자리를 넘겨요.</p>
<ol class="lanes" id="lanes" data-from="${h.months[0]}" data-say="${esc(say)}">${r.lanes.map((x) => `<li data-k="${x.k.map((v) => v ?? '').join(' ')}"${x === now ? ' class="ahead"' : ''}><i class="mini">${laneBag(x.k[last])}</i><span><b>${esc(x.name)}</b><small>${laneWorth(x.k[last])}</small></span><span class="lane"><svg viewBox="0 0 ${last + 1} 1" preserveAspectRatio="none" aria-hidden="true"><path d="${bars(x.on)}"/></svg><small>${last + 1}달 중 ${x.on.length}달</small></span></li>`).join('')}</ol>
<div class="rewind"><input type="range" id="month" min="0" max="${last}" value="${last}" aria-label="달아볼 달" disabled><p class="ends"><span>${monthLabel(h.months[0])}</span><span>${monthLabel(h.months[last])}</span></p></div>
<p class="at" id="at">${atLine(h.months[last], r.lanes, r.lanes.indexOf(now), last, r.changes)}</p>
<div class="turn"><button type="button" id="play" hidden>10년 돌려보기</button><button type="button" id="tell" hidden>친구에게 보내기</button></div><p id="told10" role="status"></p>
<p class="src">${source}${r.never.length ? `한 번도 자리를 못 잡은 나라: ${r.never.map(esc).join(', ')}. ` : ''}그달 평균 환율을 최근 10년 평균과 견준 값이고, 그때의 물가는 넣지 않았어요. 가방 크기는 차이가 보이게 키웠어요.</p>`;
}
/** 질문 하나의 10년. q.url은 그 질문의 GenRank 페이지입니다. 견줄 나라가 둘이 안 되면 빈 글 */
export function askedDecade(q, get, h, distortion) {
  const list = candidates(q, get, distortion),
    r = reign(list, h);
  return r
    ? decadeHtml(r, h, {
        who: 'AI 답은',
        what: `“${q.label}”에 AI가 추천한 나라 ${list.length}곳을`,
        intro: `“${esc(q.label)}”에 AI 두 곳 이상이 추천한 ${list.length}곳을`,
        source: `AI 추천 출처: <a class="ext" href="${esc(q.url)}" target="_blank" rel="noopener">GenRank.com “${esc(q.label)}” 답 ${q.n}개</a>. `,
      })
    : '';
}
/** 붙여 넣은 답의 10년. list = 답에 나온 나라 */
export function pastedDecade(list, h, distortion) {
  const ok = list.filter((c) => weigh(c, 1, distortion).status === 'ok'),
    r = reign(ok, h);
  return r
    ? decadeHtml(r, h, {
        who: '받은 답은',
        what: `AI에게 받은 답의 나라 ${ok.length}곳을`,
        intro: `답에 나온 나라 ${ok.length}곳을`,
        source: '',
      })
    : '';
}
