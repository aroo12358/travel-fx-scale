// 평소와 다른 상태에서 화면에 띄우는 말을 한곳에 모았습니다. 빌드와 브라우저가 함께 씁니다.
// 빈 결과, 느린 응답, API 오류, 끊긴 인터넷을 숨기지 않고, 지금 무엇을 보고 있는지와 다음에 할 일을 적습니다.
const day = (iso) => {
  const [y, m, d] = iso.split('-').map(Number);
  return `${y}년 ${m}월 ${d}일`;
};

/** 10년 기록(assets/history.json)을 불러오는 동안과 실패했을 때 */
export const NOTICE = {
  loading: '10년 기록을 불러오는 중이에요.',
  slow: '10년 기록을 불러오는 데 시간이 걸리고 있어요. 저울과 꼬리표는 그대로 쓸 수 있어요.',
  failed: '10년 기록을 불러오지 못했어요. 저울과 꼬리표는 그대로 쓸 수 있어요.',
  empty: '10년 기록이 비어서 왔어요. 저울과 꼬리표는 그대로 쓸 수 있어요.',
  offline: '인터넷 연결이 끊겨 10년 기록을 불러오지 못했어요. 연결되면 다시 불러올게요.',
  norecord: '이 나라는 환율만으로 무게를 잴 수 없어서 되감기를 쉬어요.',
  newer: '그사이 새 자료가 나왔어요.',
};

/**
 * 오류 화면을 직접 볼 수 있는 주소(?try=slow, empty, error). 진짜 응답 대신 느린 응답, 빈 응답, 503 오류를 넣어 보고,
 * 안내는 평소와 똑같은 코드가 띄웁니다. '다시 시도'를 누르면 진짜로 불러옵니다.
 */
let tried = false;
export function rehearse(kind) {
  if (tried || !['slow', 'empty', 'error'].includes(kind)) return undefined;
  tried = true;
  return (url, { signal }) =>
    kind === 'slow'
      ? new Promise((_, no) => signal.addEventListener('abort', () => no(signal.reason)))
      : Promise.resolve(kind === 'empty' ? new Response('{}') : new Response('', { status: 503 }));
}

/**
 * 10년 기록을 받으면서 지금 어떤 상태인지 화면에 알립니다.
 * 불러오는 중 → 3초를 넘기면 느리다고 → 15초를 넘기거나 오류가 나거나 비어서 오면 그 까닭과 '다시 시도' 버튼.
 * tell(말, 다시 시도 버튼을 붙일지)은 화면에 적는 함수입니다. 받으면 기록을, 못 받으면 null을 돌려줍니다.
 */
export async function loadRecord(
  url,
  tell,
  { get = fetch, online = () => navigator.onLine !== false, slowMs = 3000, limitMs = 15000 } = {},
) {
  tell(NOTICE.loading);
  const slow = setTimeout(() => tell(NOTICE.slow), slowMs),
    stop = new AbortController(),
    limit = setTimeout(() => stop.abort(), limitMs);
  try {
    const res = await get(url, { cache: 'no-cache', signal: stop.signal });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const record = await res.json();
    if (record?.months?.length && record.k) return record;
    tell(NOTICE.empty, true);
  } catch {
    tell(online() ? NOTICE.failed : NOTICE.offline, true);
  } finally {
    clearTimeout(slow);
    clearTimeout(limit);
  }
  return null;
}

/**
 * 켜 둔 탭으로 돌아왔을 때 할 일. 휴대폰에서는 탭을 닫지 않고 며칠 뒤에 다시 보는 일이 흔합니다.
 * f(true)는 뒤로 가기로 되살아난 화면입니다. 그때는 다른 페이지에서 바뀐 기록도 다시 읽어야 합니다.
 */
export const onReturn = (f) => {
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') f(false);
  });
  addEventListener('pageshow', (e) => {
    if (e.persisted) f(true);
  });
};

/** 결과가 비었을 때. from = 가려던 나라 이름(이스케이프한 글), ask = 질문 */
export const EMPTY = {
  noSwap: (from, ask) =>
    `${ask}라는 질문에 AI 두 곳 이상이 추천한 나라 중 ${from}보다 내 돈이 3% 넘게 무거운 곳은 없어요. <b>꼬리표를 그대로 두세요.</b>`,
  unmeasured: (from, hasOther) =>
    `${from} 저울에 못 올려서 무게 차이를 적지 못해요.${hasOther ? ' 같은 질문에 AI가 추천한 다른 나라를 올려보세요.' : ''}`,
};

/** GenRank API와 환율을 마지막으로 확인한 결과. status = data/status.json, 실패하면 저장해 둔 자료의 날짜를 밝힙니다. */
export function sourceStatus(status, week, fxAsOf) {
  const { fx, genrank } = status || {},
    last = [fx?.at, genrank?.at].filter(Boolean).sort().at(-1);
  if (!last) return null;
  const when = new Date(Date.parse(last) + 9 * 36e5).toISOString(),
    at = `${day(when.slice(0, 10))} ${Number(when.slice(11, 13))}시 ${when.slice(14, 16)}분`;
  const bad = [
    genrank && !genrank.ok && `GenRank API가 응답하지 않아 ${day(week)} 주 자료를 보여드려요.`,
    fx && !fx.ok && `환율을 받지 못해 ${day(fxAsOf)} 값을 보여드려요.`,
  ].filter(Boolean);
  return bad.length
    ? { ok: false, text: `${at}에 새 자료를 확인했는데, ${bad.join(' ')} 내일 새벽에 다시 받아요.` }
    : { ok: true, text: `${at}에 새 자료가 있는지 확인했어요. 환율은 날마다, AI 추천은 새 주가 나오면 바뀌어요.` };
}

/** 화면 기능이 느리거나, 받지 못했거나, 인터넷이 끊겼을 때. 파일을 받기 전에도 떠야 해서 HTML에 바로 넣습니다. */
export const netScript = (
  fxAsOf,
  broken = '화면 기능을 불러오지 못했어요. 지금 보이는 숫자는 맞지만 나라와 예산은 바꿀 수 없어요.',
) => `(function () {
  var box = document.getElementById('net');
  var off = function () { return navigator.onLine === false ? '인터넷이 끊겨 ${day(fxAsOf)} 환율로 재고 있어요. 저울은 그대로 쓸 수 있어요.' : ''; };
  var slow = setTimeout(function () { box.textContent = '화면 기능을 불러오는 데 시간이 걸리고 있어요. 지금 보이는 숫자는 그대로 보셔도 돼요.'; }, 4000);
  window.netReady = function () { clearTimeout(slow); box.textContent = off(); };
  window.netFailed = function () { clearTimeout(slow); box.innerHTML = '${broken} <button type="button" onclick="location.reload()">다시 불러오기</button>'; };
  addEventListener('offline', function () { box.textContent = off(); });
  addEventListener('online', function () { box.textContent = ''; });
})();`;
