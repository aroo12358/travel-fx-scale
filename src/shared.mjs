import { EMPTY } from './states.mjs';
// 서버(빌드)와 브라우저가 함께 쓰는 계산. 같은 식을 두 번 쓰지 않으려고 한 파일에 둡니다.
const nf = (d = 0) => new Intl.NumberFormat('ko-KR', { minimumFractionDigits: d, maximumFractionDigits: d });
export const whole = (n) => nf().format(Math.round(n));
// 천만 원이 넘으면 소수점은 뜻이 없고 좁은 화면에서 겹칩니다.
export const one = (n) =>
  Math.abs(n) >= 1000
    ? whole(n)
    : new Intl.NumberFormat('ko-KR', { maximumFractionDigits: 1 }).format(Math.round(n * 10) / 10);
export const signed = (pct) => {
  const r = Math.round(pct * 10) / 10;
  return (r > 0 ? '+' : r < 0 ? '−' : '') + nf(1).format(Math.abs(r)) + '%';
};

/** 앞말의 받침에 맞는 조사를 붙입니다. josa('일본','은','는') → '일본은' */
export function josa(word, withFinal, without) {
  const code = word.charCodeAt(word.length - 1) - 0xac00;
  const final = code >= 0 && code <= 11171 && code % 28 !== 0;
  return word + (final ? withFinal : without);
}

/** josa의 '으로/로' 꼴. 받침이 없거나 ㄹ이면 '로'를 씁니다. */
export function ro(word) {
  const code = word.charCodeAt(word.length - 1) - 0xac00,
    final = code >= 0 && code <= 11171 ? code % 28 : 0;
  return word + (final && final !== 8 ? '으로' : '로');
}
export const esc = (s) =>
  String(s ?? '').replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  );

export function clampBudget(v) {
  const n = Math.floor(Number(v));
  return Number.isFinite(n) && n >= 1 ? Math.min(n, 9999) : null;
}

/**
 * 나라 하나를 저울에 올립니다. c.fx = { now, avg, better, days }, 모두 "외화 1단위에 원".
 * budget은 만 원 단위입니다.
 */
/** 가방 색: 바탕, 옆면, 손잡이, 윗줄 */
const TONES = {
  heavy: ['#E8452C', '#C5341E', '#5E1A10', '#FF7A5F'],
  even: ['#F6BE3B', '#DB9C16', '#6B4A0A', '#FFDC85'],
  light: ['#8DA2AE', '#748A97', '#3D505C', '#B5C4CC'],
  plain: ['#2C4452', '#1D3340', '#10222E', '#4A6473'],
  none: ['#5F6A71', '#4B555B', '#2B3338', '#87929A'],
};
export const bagTone = (kind) => {
  const t = TONES[kind] || TONES.none;
  return { '--a': t[0], '--b': t[1], '--h': t[2], '--l': t[3] };
};

export function weigh(c, budget, distortion = 1.15) {
  if (!c.fx) return { status: 'nofx' };
  const { now, avg, better, days } = c.fx;
  const power = avg / now;
  const money = (budget * 1e4) / now;
  const local = c.price ? budget * c.price : null;
  const about = c.est ? '약 ' : '';
  const base = {
    power,
    money: about + whole(c.est ? Number(money.toPrecision(3)) : money) + c.unit,
    usual: whole((budget * 1e4) / avg) + c.unit,
    local: local === null ? null : one(local),
  };
  const swell = c.real ? power / c.real : 1;
  if (swell > distortion || swell < 1 / distortion || power > 1.5 || power < 1 / 1.5)
    return { status: 'distorted', ...base };
  const pct = (power - 1) * 100,
    shown = c.est ? '약 ' + signed(Math.round(pct)).replace('.0', '') : signed(pct);
  return {
    status: 'ok',
    ...base,
    worth: c.est ? '약 ' + whole(budget * power) : one(budget * power),
    pct: shown,
    flat: /^(약 )?0(\.0)?%$/.test(shown), // '0% 유리해'라고 말하지 않게
    heavy: Math.round(pct * 10) >= 0,
    kind: power > 1.03 ? 'heavy' : power < 0.97 ? 'light' : 'even', // 3% 안쪽은 평소와 비슷하다고 봅니다
    days: daysText(better, days),
    real: c.real ? one(budget * c.real) : null,
  };
}

/** better = 최근 10년 중 오늘보다 원화가 더 셌던(여행자에게 유리했던) 날의 수 */
export function daysText(better, days) {
  if (better === 0) return '최근 10년 중 지금이 가장 유리해요';
  if (better <= 40) return `최근 10년 중 지금보다 유리했던 날은 ${better}일뿐이에요`;
  const share = better / days;
  return share <= 0.5
    ? `최근 10년 중 ${Math.round((1 - share) * 100)}%의 날보다 유리해요`
    : `최근 10년 중 ${Math.round(share * 100)}%의 날이 지금보다 유리했어요`;
}

/** 어림값이면 왜 어림인지와 얼마나 어긋날 수 있는지 */
export const estimateNote = (c) =>
  c.est
    ? `어림값이에요. ${c.unit} 환율은 ${Number(c.est.month.slice(5))}월 것까지만 공개돼서 오늘 원/달러 환율과 합쳐 계산했어요. ${c.est.max}% 안팎까지 어긋날 수 있어요.`
    : '';

/** 가방에 달린 이름표의 글자 크기. 긴 이름도 이름표 안에 들어오게 줄입니다. */
export const tagSize = (name) => (name.length > 7 ? 11 : name.length > 6 ? 13 : name.length > 4 ? 16 : 19);
/** 가방 크기. 평소와 같으면 0.86, 무거울수록 커지되 화면을 넘지 않게 자릅니다. */
export const bagScale = (power) => Math.max(0.74, Math.min(1, 0.86 + (power - 1) * 0.7));

/** 저울 아래 설명. 빌드와 브라우저가 같은 문장을 씁니다. */
export function resultHtml(c, budget, distortion) {
  const r = weigh(c, budget, distortion);
  if (r.status === 'nofx')
    return `<p class="say">${esc(c.name)} 돈은 믿고 쓸 만큼 최근 환율을 찾지 못해 저울에 올리지 않았어요.</p>`;
  const local = r.local
    ? `<p class="local">현지 물가까지 따지면 한국에서 <b>${r.local}만 원</b> 쓰는 것과 비슷해요. <small>${c.priceYear}년 가계 물가</small></p>`
    : '';
  if (r.status === 'distorted')
    return `<p class="say">${whole(budget)}만 원이면 <b>${r.money}</b>.<br>${esc(josa(c.name, '은', '는'))} 10년 사이 현지 물가가 많이 올라서, 환율만 보면 내 돈이 실제보다 무거워 보여요.</p>${local}`;
  return `<p class="say">${whole(budget)}만 원이면 <b>${r.money}</b>. ${r.flat ? '평소와 거의 같아요' : `평소보다 <b class="${r.heavy ? 'up' : 'down'}">${r.pct}</b>`}<br>${r.days}</p>${local}${c.est ? `<p class="local">${estimateNote(c)}</p>` : ''}`;
}
export const display = (c, budget, distortion) => {
  const r = weigh(c, budget, distortion);
  return r.status === 'ok' ? `${r.worth}만 원어치` : r.status === 'nofx' ? '환율 없음' : '환율로 못 잼';
};

/** 두 나라 무게의 차이(만 원). 화면에 찍힌 두 숫자를 빼서, 사용자가 직접 빼봐도 맞게 합니다. */
export function gain(from, to, budget, distortion) {
  const a = weigh(from, budget, distortion),
    b = weigh(to, budget, distortion);
  if (a.status !== 'ok' || b.status !== 'ok') return null;
  const est = from.est || to.est,
    r = (x) => (est || x >= 1000 ? Math.round(x) : Math.round(x * 10) / 10);
  return (est ? '약 ' : '') + one(r(budget * b.power) - r(budget * a.power));
}

/** 현지 물가를 견줍니다. level은 가려던 나라를 1로 본 물가입니다. 10% 안쪽은 비슷하다고 봅니다. */
export function priceGap(from, to) {
  if (!from.price || !to.price) return { kind: 'unknown', short: '물가 자료 없음', long: '' };
  const level = from.price / to.price,
    pct = Math.round(Math.abs(level - 1) * 100);
  if (level > 1.1)
    return {
      kind: 'dear',
      short: level >= 2 ? `물가 ${one(level)}배` : `물가 ${pct}% 높음`,
      long: `다만 현지 물가는 ${esc(from.name)}${level >= 2 ? `의 ${one(level)}배예요` : `보다 ${pct}% 높아요`}.`,
    };
  if (level < 0.9)
    return { kind: 'cheap', short: `물가 ${pct}% 낮음`, long: `현지 물가도 ${esc(from.name)}보다 ${pct}% 낮아요.` };
  return {
    kind: 'same',
    short: '물가 비슷',
    long: `현지 물가는 ${esc(from.name)}과 비슷해요.`.replace(`${esc(from.name)}과`, esc(josa(from.name, '과', '와'))),
  };
}

/**
 * 대신 갈 나라. 같은 질문(q)에서 AI 두 곳 이상이 추천한 나라 중, 가려던 나라보다 내 돈이 3% 넘게 무거운 곳을 찾습니다.
 * 물가도 낮거나 비슷한 나라를 먼저, 물가가 더 높은 나라를 나중에 둡니다. 같은 묶음에서는 무거운 순입니다.
 * q = { n: 답한 AI 수, by: { 나라 경로: [추천한 AI 번호] } }, get(경로) = 나라
 */
export function swaps(fromPath, q, get, distortion, limit = 3, must = null) {
  const from = get(fromPath),
    base = weigh(from, 1, distortion),
    mine = q.by[fromPath] || [];
  const order = { cheap: 0, same: 0, unknown: 1, dear: 2 };
  const every = Object.entries(q.by)
      .flatMap(([p, ais]) => {
        const c = p === fromPath || ais.length < 2 ? null : get(p),
          r = c && weigh(c, 1, distortion);
        if (r?.status !== 'ok' || (base.status === 'ok' && r.power / base.power <= 1.03)) return [];
        return [
          {
            p,
            c,
            power: r.power,
            ais: ais.length,
            both: ais.filter((a) => mine.includes(a)).length,
            price: priceGap(from, c),
          },
        ];
      })
      .sort((a, b) => order[a.price.kind] - order[b.price.kind] || b.power - a.power),
    list = every.slice(0, limit),
    extra = every.find((x) => x.p === must);
  if (extra && !list.includes(extra)) list[list.length - 1] = extra; // 주소로 지정해서 온 꼬리표는 순서에서 밀려도 보여줍니다.
  return { status: base.status !== 'ok' ? 'unmeasured' : list.length ? 'found' : 'best', list };
}

/** 꼬리표들과 그 위 한 줄. worn은 지금 가방에 달린 꼬리표입니다. */
export function swapHtml(fromPath, worn, q, get, budget, distortion, must) {
  const from = get(fromPath),
    s = swaps(fromPath, q, get, distortion, 3, must),
    on = s.list.find((x) => x.p === worn),
    ask = q.url
      ? `“<a class="ext" href="${esc(q.url)}" target="_blank" rel="noopener">${esc(q.text)}</a>”`
      : `“${esc(q.text)}”`;
  const g = on && gain(from, on.c, budget, distortion),
    top = s.list[0];
  const why = on
    ? `${ask}라는 질문에 AI ${q.n}곳 중 ${on.ais}곳이 추천했고${on.both ? `, 그중 ${on.both}곳은 ${esc(from.name)}도 함께 추천했어요` : '요'}.`.replace(
        '했고요.',
        '했어요.',
      )
    : '';
  let lead;
  if (on)
    lead = `${g ? `${esc(from.name)} 대신 <b>${esc(josa(on.c.name, '이면', '면'))}</b> 내 돈이 <b class="up">${g}만 원어치</b> 더 무거워요.` : `${esc(from.name)} 대신 <b>${esc(on.c.name)}</b>.`} ${on.price.long}`;
  else if (s.status === 'best') lead = EMPTY.noSwap(esc(from.name), ask);
  else if (s.status === 'unmeasured') lead = EMPTY.unmeasured(esc(josa(from.name, '은', '는')), Boolean(top));
  else
    lead = `<b>${esc(ro(top.c.name))}</b> 바꿔 달면 내 돈이 <b class="up">${gain(from, top.c, budget, distortion)}만 원어치</b> 더 무거워요.`;
  // 꼬리표에 적은 'AI n곳 추천'을 바로 확인할 수 있게, 센 답이 있는 GenRank 질문 페이지를 꼬리표 아래에 답니다.
  const source =
    q.url && s.status !== 'best'
      ? `<p class="src">AI 추천 출처: <a class="ext" href="${esc(q.url)}" target="_blank" rel="noopener">GenRank.com “${esc(q.label)}” 답 ${q.n}개</a></p>`
      : '';
  const tag = (p, name, num, a, b) =>
    `<button type="button" data-tag="${p}" aria-pressed="${p === (on ? worn : fromPath)}"><b>${esc(name)}</b><i>${num}</i><span>${a}</span><span>${b}</span></button>`;
  const w = weigh(from, budget, distortion);
  return {
    lead: `<p class="say">${lead}</p>${source}`,
    why: why ? `<p class="local">${why}</p>` : '',
    tags:
      tag(
        fromPath,
        from.name,
        w.status === 'ok' ? `${w.worth}만` : '못 잼',
        '가려던 나라',
        q.by[fromPath] ? `AI ${q.by[fromPath].length}곳 추천` : '이 질문엔 안 나옴',
      ) +
      s.list
        .map((x) => {
          const d = gain(from, x.c, budget, distortion);
          return tag(
            x.p,
            x.c.name,
            d ? `${d.replace(/^(약 )?/, '$1+')}만` : `${weigh(x.c, budget, distortion).worth}만`,
            `AI ${x.ais}곳 추천`,
            x.price.short,
          );
        })
        .join(''),
  };
}

/** 10년 되감기. power는 그달 평균 환율로 잰 무게(천분율), 없으면 null */
export function rewindText(name, month, then, now, budget) {
  const label = monthLabel(month),
    a = Math.round(budget * then * 10) / 10,
    b = Math.round(budget * now * 10) / 10,
    gap = one(Math.abs(a - b));
  const tail =
    Math.abs(a - b) < budget * 0.01
      ? '지금과 거의 같아요.'
      : a > b
        ? `그때가 <b>${gap}만 원어치</b> 더 무거웠어요.`
        : `지금이 <b class="up">${gap}만 원어치</b> 더 무거워요.`;
  return `<b>${label}</b>에 ${esc(ro(name))} 갔다면 ${whole(budget)}만 원이 ${one(a)}만 원어치. ${tail}`;
}
export const monthLabel = (m) => {
  const [y, k] = m.split('-').map(Number);
  return `${y}년 ${k}월`;
};

/** AI에게 이어서 물어볼 말. AI 답에 잘 나오지 않는 환율과 물가를 대신 적어 줍니다. */
export function askLine(c, why, budget, distortion) {
  const r = weigh(c, budget, distortion);
  const fx =
    r.status === 'nofx'
      ? ` ${c.name} 돈의 최근 환율을 먼저 찾아서 그 값으로 계산하고, 어디서 찾았는지도 알려줘.`
      : ` 지금 환율로 ${r.money}이고,${r.status === 'ok' ? (r.flat ? ' 최근 10년 평균 환율과 거의 같아.' : ` 최근 10년 평균 환율보다 ${r.pct.replace(/^(약 )?[+−]/, '$1')} ${r.heavy ? '유리해' : '불리해'}.`) : ' 환율보다 현지 물가를 더 따져야 하는 나라야.'}`;
  return `${c.name} 여행 일정을 짜줘. 여행 이유는 '${why}'이고, 항공권을 뺀 예산은 ${whole(budget)}만 원이야.${fx}${r.local ? ` 현지 물가로는 한국에서 ${r.local}만 원 쓰는 것과 비슷해.` : ''} 이 돈에 맞춰 하루에 쓸 돈도 나눠줘.`;
}

/** 지난주 마지막 고시일과 견준 무게. c.wk = { d: 날짜, p: 그날의 무게 } */
export function weekText(c, budget, distortion) {
  const r = weigh(c, 1, distortion);
  if (r.status !== 'ok' || !c.wk) return '';
  const diff = Math.round(budget * r.power * 10) / 10 - Math.round(budget * c.wk.p * 10) / 10,
    [, m, d] = c.wk.d.split('-').map(Number),
    when = `지난주(${m}월 ${d}일)`;
  return Math.abs(diff) < 0.05
    ? `${when}와 무게가 같아요.`
    : `${when}보다 <b class="${diff > 0 ? 'up' : 'down'}">${one(Math.abs(diff))}만 원어치</b> ${diff > 0 ? '무거워졌어요' : '가벼워졌어요'}.`;
}

/** 들어보기. heft 0 = 가뿐함, 1 = 묵직함. 차이를 손으로 알 수 있게 실제 비율보다 크게 벌립니다. */
export function heft(power) {
  if (power == null) return { h: 0.5, text: '이 가방은 무게를 못 재요' };
  const pct = `${power >= 1 ? '+' : '−'}${one(Math.abs(power - 1) * 100)}%`;
  return {
    h: Math.max(0, Math.min(1, (power - 0.78) / 0.44)),
    text: power > 1.03 ? `묵직! 평소보다 ${pct}` : power < 0.97 ? `가뿐! 평소보다 ${pct}` : `딱 평소 무게, ${pct}`,
  };
}

/** 브라우저에 맡겨둔 기록을 읽습니다. 모양이 다른 기록은 건너뛰어, 저장값이 깨져도 화면이 멈추지 않게 합니다. */
function saved(key, ok) {
  try {
    const list = JSON.parse(localStorage.getItem(key));
    return Array.isArray(list) ? list.filter((x) => x && /^\d{4}-\d\d-\d\d$/.test(x.d) && x.b > 0 && ok(x)) : [];
  } catch {
    return [];
  }
}
/** 첫 화면에서 맡긴 가방: { c 단 나라, f 가려던 나라, q 여행 이유, b 예산, w 그날 무게, d 날짜 } */
export const keptBags = () =>
  saved('travel-fx-scale:kept', (x) => [x.c, x.f, x.q].every((v) => typeof v === 'string') && x.w > 0);
/** 받은 AI 답 화면에서 맡긴 답: { c 나라들(나온 순서), w 나라마다 그날 무게, b 예산, d 날짜 } */
export const keptAnswers = () =>
  saved(
    'travel-fx-scale:answers',
    (x) =>
      Array.isArray(x.c) && x.c.length > 0 && x.c.every((v) => typeof v === 'string') && x.w && typeof x.w === 'object',
  );

/** 무게를 실은 글자를 제자리에서 놓아, 무거운 이름은 가라앉고 가벼운 이름은 떠오르게 합니다. */
export function hang(box) {
  box.classList.add('wait');
  void box.offsetWidth; // 놓기 전 자리를 한 번 그려야 움직임이 보입니다
  box.classList.remove('wait');
}
/** 이름을 누르고 있는 동안 들어 올립니다. 손을 떼거나 화면을 밀면 내려놓고, 무거울수록 진동이 깁니다(안드로이드). */
export function liftable(box) {
  let up = null;
  const drop = (e) => {
    if (!up) return;
    up.classList.remove('up');
    if (e.type === 'pointerup')
      navigator.vibrate?.(Math.round(12 + 90 * Number(up.style.getPropertyValue('--h') || 0.3)));
    up = null;
  };
  box.addEventListener('pointerdown', (e) => {
    up?.classList.remove('up');
    up = e.target.closest('.hang');
    up?.classList.add('up');
  });
  for (const t of ['pointerup', 'pointercancel']) addEventListener(t, drop);
  box.addEventListener('contextmenu', (e) => {
    if (e.target.closest('.hang')) e.preventDefault(); // 꾹 누를 때 메뉴가 뜨지 않게
  });
}
