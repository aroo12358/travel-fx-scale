// AI가 준 답의 글을 그대로 두고, 나라 이름에만 무게를 싣습니다. 빌드와 브라우저가 함께 씁니다.
// 내 돈이 무거운 나라 이름은 커져서 가라앉고, 가벼운 나라 이름은 작아져서 떠오릅니다.
import { scan } from './answer.mjs';
import { display, esc, heft, weigh } from './shared.mjs';

/** 글자의 크기(배)와 내려앉는 깊이(px, 떠오르면 음수). 차이가 보이도록 실제 비율보다 크게 벌립니다. */
export function load(power) {
  const d = power - 1;
  return d > 0
    ? { s: Math.min(1.8, 1 + d * 3.4), y: Math.min(30, d * 130) }
    : { s: Math.max(0.76, 1 + d * 2), y: Math.max(-30, d * 150) };
}
/** 이름 하나. n은 떨어지는 순서, tag가 false면 무게를 다시 적지 않습니다(같은 나라가 또 나왔을 때). */
function word(c, by, budget, distortion, n, tag = true) {
  const r = weigh(c, 1, distortion);
  if (r.status !== 'ok') return `<b class="hang none"><span>${esc(by)}</span>${tag ? '<small>못 잼</small>' : ''}</b>`;
  const { s, y } = load(r.power);
  return `<b class="hang ${r.kind}" style="--s:${s.toFixed(2)};--y:${Math.round(tag ? y : y / 2)}px;--h:${heft(r.power).h.toFixed(2)};--n:${n}"><span>${esc(by)}</span>${tag ? `<small>${display(c, budget, distortion).replace(' 원어치', '')}</small>` : ''}</b>`;
}
/** 이름 뒤의 조사와 문장부호는 이름에 붙여 두어, 줄이 바뀔 때 떨어지지 않게 합니다. */
const stick = (html, after) => `<span class="nb">${html}${esc(after)}</span>`;

/** 별표나 표의 칸처럼 화면에서는 보이지 않던 표시를 걷어냅니다. */
const tidy = (text) =>
  String(text ?? '')
    .replace(/\*\*|__|`/g, '')
    .replace(/^[ \t]*(?:#+|>|[*•-])[ \t]+/gm, '')
    .replace(/^[ \t|:-]+$/gm, '')
    .replace(/[ \t]*\|[ \t]*/g, '  ');
/** 긴 글은 나라 이름 둘레만 남깁니다. */
const cut = (s, head, tail) => {
  const c = [...s];
  return c.length <= head + tail + 6
    ? s
    : `${c.slice(0, head).join('')}…${tail ? ` ${c.slice(-tail).join('').trimStart()}` : ''}`;
};

/** 붙여 넣은 글. 나라가 나온 줄만 적고, 여덟 줄부터는 다섯 줄만 펼쳐 둡니다. */
export function hungText(text, get, budget, distortion, most = 5) {
  const { raw, hits } = scan(tidy(text)),
    seen = new Set(),
    lines = [];
  let from = 0,
    n = 0;
  for (const line of raw.split('\n')) {
    const end = from + line.length,
      here = hits.filter((x) => x.i >= from && x.i < end && get(x.p));
    let at = from,
      html = '';
    here.forEach((x, k) => {
      const stop = x.i + x.len,
        after = raw.slice(stop, here[k + 1]?.i ?? end).match(/^[^\s]{0,5}(?=\s|$)|^[,.:)、·]/)?.[0] ?? '',
        before = raw.slice(at, x.i);
      html += esc(k ? cut(before, 40, 30) : cut(before, 0, 44));
      html += stick(word(get(x.p), raw.slice(x.i, stop), budget, distortion, Math.min(n++, 12), !seen.has(x.p)), after);
      seen.add(x.p);
      at = stop + after.length;
    });
    if (html) lines.push(`<p>${html}${esc(cut(raw.slice(at, end), 54, 0))}</p>`);
    from = end + 1;
  }
  const show = lines.length <= most + 2 ? lines.length : most, // 한두 줄 때문에 접지는 않습니다
    rest = lines.slice(show, 80);
  return `${lines.slice(0, show).join('')}${rest.length ? `<details class="rest"><summary>나머지 ${rest.length}줄도 보기</summary>${rest.join('')}</details>` : ''}`;
}
/** 글 없이 나라만 알 때. 답에 적힌 순서대로 늘어놓습니다. */
export const hungNames = (list, budget, distortion) =>
  `<p>${list.map((c, i) => stick(word(c, c.name, budget, distortion, Math.min(i, 12)), i < list.length - 1 ? ',' : '')).join(' ')}</p>`;
