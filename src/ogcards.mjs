// 공유 그림에 적는 글. 그림을 그리는 scripts/og.mjs와 그림의 대체 글(og:image:alt)이 함께 씁니다.
import { esc } from './draw.mjs';
import { countries } from './countries.mjs';
import { josa } from './shared.mjs';
import { purpose, purposeKey } from './model.mjs';

/** [파일 이름, 제목(HTML), 이름표] */
export const ogCards = (questions) => [
  ['home', '가려던 나라 대신<br>내 돈이 더<br>무거운 곳은?', '대신 갈 나라'],
  ['today', '둘 중 어느 가방이<br>더 무거울까?', 'pair'],
  ['answer', '받은 AI 답,<br>글자에<br>무게를 달기', 'hung'],
  ['about', '환율의 무게를<br>재는 법', '재는 법'],
  ['question', 'AI의 여행지 추천,<br>지금 환율로<br>재보면', 'AI 추천'],
  ...questions.map((q) => [
    `q-${purposeKey(q.text) || q.slug}`,
    `${esc(purpose(q.text) || q.text)},<br>내 돈이 가장<br>무거운 곳은?`,
    'AI 추천',
  ]),
  ...countries.map((c) => [c.path, `${esc(c.name)} 여행,<br>지금 ${josa(c.unit, '은', '는')}<br>쌀까 비쌀까`, c.name]),
];
/** 그림을 보지 못하는 사람에게 읽어 줄 글. 목록에 없는 그림은 이름만 말합니다. */
export function ogAlt(file, questions) {
  const [, title, tag] = ogCards(questions).find(([f]) => f === file) || [];
  if (!title) return '수하물 저울에 여행 가방이 놓인 그림';
  const thing =
    tag === 'pair'
      ? '무게를 가린 여행 가방 두 개와'
      : tag === 'hung'
        ? '줄에 작게 매달린 ‘가벼운 나라’와 크게 늘어진 ‘무거운 나라’ 글자, 그리고'
        : `수하물 저울에 놓인, ‘${esc(tag)}’ 이름표가 달린 가방과`;
  return `${thing} “${title.replace(/<br>/g, ' ')}”라는 글`;
}
