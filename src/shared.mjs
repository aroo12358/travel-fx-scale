// 서버(빌드)와 브라우저가 함께 쓰는 계산. 같은 식을 두 번 쓰지 않으려고 한 파일에 둡니다.
const nf = (d = 0) => new Intl.NumberFormat('ko-KR', { minimumFractionDigits: d, maximumFractionDigits: d });
export const whole = (n) => nf().format(Math.round(n));
// 천만 원이 넘으면 소수점은 뜻이 없고 좁은 화면에서 겹칩니다.
export const one = (n) => (Math.abs(n) >= 1000 ? whole(n) : new Intl.NumberFormat('ko-KR', { maximumFractionDigits: 1 }).format(Math.round(n * 10) / 10));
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
export const bagTone = (kind) => { const t = TONES[kind] || TONES.none; return { '--a': t[0], '--b': t[1], '--h': t[2], '--l': t[3] }; };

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
  if (swell > distortion || swell < 1 / distortion || power > 1.5 || power < 1 / 1.5) return { status: 'distorted', ...base };
  const pct = (power - 1) * 100;
  return {
    status: 'ok',
    ...base,
    worth: c.est ? '약 ' + whole(budget * power) : one(budget * power),
    pct: c.est ? '약 ' + signed(pct).replace(/\.\d/, '') : signed(pct),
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
export const estimateNote = (c) => (c.est ? `어림값이에요. ${c.unit} 환율은 ${Number(c.est.month.slice(5))}월 것까지만 공개돼서 오늘 원/달러 환율과 합쳐 계산했어요. ${c.est.max}% 안팎까지 어긋날 수 있어요.` : '');

/** 가방 크기. 평소와 같으면 0.86, 무거울수록 커지되 화면을 넘지 않게 자릅니다. */
export const bagScale = (power) => Math.max(0.74, Math.min(1, 0.86 + (power - 1) * 0.7));
