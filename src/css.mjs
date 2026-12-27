// 스타일은 첫 화면이 파일을 기다리지 않도록 HTML에 함께 넣습니다. 그래서 페이지마다 그 페이지가 쓰는 규칙만 골라 담습니다.

/** 설명과 줄바꿈만 걷어냅니다. 값과 선택자 안의 띄어쓰기는 그대로 둡니다. */
export const minify = (css) =>
  css
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/\s*\n\s*/g, '')
    .replace(/ \{/g, '{')
    .replace(/;\}/g, '}')
    .replace(/([{;])([a-z-]+): /g, '$1$2:')
    .trim();

/** 맨 바깥 덩이로 나눕니다: [['.a,.b', '{...}'], ['@media (...)', '{...}'], ...] */
function blocks(css) {
  const out = [];
  let from = 0,
    open = 0,
    depth = 0;
  for (let i = 0; i < css.length; i++) {
    if (css[i] === '{' && depth++ === 0) open = i;
    if (css[i] === '}' && --depth === 0) {
      out.push([css.slice(from, open), css.slice(open, i + 1)]);
      from = i + 1;
    }
  }
  return out;
}

/**
 * words(그 페이지의 HTML과 스크립트에 나오는 낱말)에 없는 class나 id를 고르는 규칙을 뺍니다.
 * 스크립트가 나중에 붙이는 이름도 스크립트 안에 글자로 들어 있어 함께 남습니다. 태그만 고르는 규칙은 모두 남깁니다.
 */
export function pick(css, words) {
  const used = (selector) =>
    selector
      .replace(/:not\([^)]*\)/g, '') // '이 이름이 없을 때'는 페이지에 없어도 맞는 규칙입니다
      .split(',')
      .some((s) => [...s.matchAll(/[.#]([a-z][\w-]*)/gi)].every(([, name]) => words.has(name)));
  return blocks(css)
    .map(([head, body]) => {
      if (/^@(media|supports)/.test(head)) {
        const inner = pick(body.slice(1, -1), words);
        return inner && `${head}{${inner}}`;
      }
      return head.startsWith('@') || used(head) ? head + body : '';
    })
    .join('');
}

export const wordsIn = (...texts) => new Set(texts.join('\n').match(/[a-z][\w-]*/gi));
