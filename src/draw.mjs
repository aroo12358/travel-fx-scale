// 그림은 모두 코드로 그린 SVG입니다. 브라우저도 같은 함수로 다시 그립니다.
import { bagTone, esc } from './shared.mjs';
export { esc };

export function heroBag(name, scale, kind = 'heavy') {
  const size = name.length > 6 ? 13 : name.length > 4 ? 16 : 19;
  return `<svg class="bag" style="${Object.entries(bagTone(kind))
    .map((x) => x.join(':'))
    .join(';')}" viewBox="0 0 390 296" role="img" aria-label="${esc(name)} 꼬리표를 달고 저울에 올라간 여행 가방">
<g id="bag" transform="translate(180 262) scale(${scale.toFixed(3)})"><g class="drop">
<path d="M-34 -196V-226Q-34 -238 -22 -238H22Q34 -238 34 -226V-196" fill="none" style="stroke:var(--h)" stroke-width="10"/>
<rect x="-88" y="-198" width="176" height="186" rx="20" style="fill:var(--a)"/><path d="M40 -198H68Q88 -198 88 -178V-32Q88 -12 68 -12H40Z" style="fill:var(--b)"/>
<path d="M-54 -176V-34M-20 -176V-34M14 -176V-34" style="stroke:var(--b)" stroke-width="6" stroke-linecap="round"/><path d="M-74 -184H30" style="stroke:var(--l)" stroke-width="5" stroke-linecap="round"/>
<rect x="-70" y="-12" width="26" height="12" rx="5" fill="#10222E"/><rect x="44" y="-12" width="26" height="12" rx="5" fill="#10222E"/>
<g transform="rotate(8 64 -150)"><path d="M34 -206L60 -160" stroke="#fff" stroke-width="3"/><rect x="34" y="-162" width="104" height="58" rx="6" fill="#fff"/><text id="tag" x="86" y="-126" text-anchor="middle" font-size="${size}" font-weight="900" fill="#10222E">${esc(name)}</text><text id="tagday" x="86" y="-110" text-anchor="middle" font-size="12" font-weight="700" fill="#4A5F6B"></text></g>
</g></g>
<g class="plate"><rect x="34" y="262" width="322" height="34" rx="6" fill="#E6EBED"/><rect x="34" y="290" width="322" height="6" fill="#AEBBC2"/></g></svg>`;
}

/** 맞히기 문제의 가방. 답을 고르기 전에는 모두 같은 색, 같은 크기입니다. */
export const labelSize = (name) => (name.length > 6 ? 17 : name.length > 5 ? 21 : name.length > 4 ? 24 : 30);
export function pairBag(name, kind = 'plain') {
  return `<svg class="pb" style="${Object.entries(bagTone(kind))
    .map((x) => x.join(':'))
    .join(
      ';',
    )}" viewBox="-95 -246 190 246" role="img" aria-label="${esc(name)}"><g class="size" transform="scale(.86)"><g class="drop">
<path d="M-34 -196V-226Q-34 -238 -22 -238H22Q34 -238 34 -226V-196" fill="none" style="stroke:var(--h)" stroke-width="10"/><rect x="-88" y="-198" width="176" height="186" rx="20" style="fill:var(--a)"/><path d="M40 -198H68Q88 -198 88 -178V-32Q88 -12 68 -12H40Z" style="fill:var(--b)"/>
<path d="M-54 -176V-34M-20 -176V-34M14 -176V-34" style="stroke:var(--b)" stroke-width="6" stroke-linecap="round"/><path d="M-74 -184H30" style="stroke:var(--l)" stroke-width="5" stroke-linecap="round"/><rect x="-70" y="-12" width="26" height="12" rx="5" fill="#10222E"/><rect x="44" y="-12" width="26" height="12" rx="5" fill="#10222E"/>
<g transform="rotate(-4 0 -100)"><rect x="-76" y="-130" width="152" height="60" rx="7" fill="#fff"/><text class="name" x="0" y="-90" text-anchor="middle" font-size="${labelSize(name)}" font-weight="900" fill="#10222E">${esc(name)}</text></g></g></g></svg>`;
}

/** 벨트 위 작은 가방. 빨강 = 평소보다 무거움, 노랑 = 비슷함, 회청 = 가벼움, 점선 = 재지 못함 */
export function smallBag(kind, scale = 0.86) {
  const [a, b, h] = Object.values(bagTone(kind));
  const s = `translate(32 72) scale(${(scale * 0.92).toFixed(3)})`;
  if (kind === 'none')
    return `<svg viewBox="0 0 64 72" aria-hidden="true"><g transform="${s}" fill="none" stroke="#5F7480" stroke-width="2.5" stroke-dasharray="5 4"><path d="M-10 -58V-68H10V-58"/><rect x="-25" y="-58" width="50" height="53" rx="6"/></g></svg>`;
  return `<svg viewBox="0 0 64 72" aria-hidden="true"><g transform="${s}"><path d="M-10 -57V-66Q-10 -70 -6 -70H6Q10 -70 10 -66V-57" fill="none" stroke="${h}" stroke-width="3.5"/><rect x="-26" y="-58" width="52" height="54" rx="6" fill="${a}"/><path d="M12 -58H20Q26 -58 26 -52V-10Q26 -4 20 -4H12Z" fill="${b}"/><path d="M-15 -51V-11M-4 -51V-11" stroke="${b}" stroke-width="2.5" stroke-linecap="round"/><rect x="-20" y="-4" width="8" height="4" rx="1.5" fill="#10222E"/><rect x="12" y="-4" width="8" height="4" rx="1.5" fill="#10222E"/></g></svg>`;
}
