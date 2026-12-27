# 여행 환율 저울

가려던 나라 대신, 같은 이유로 AI가 추천한 나라 중 지금 내 돈이 더 무거운 곳을 찾아주는 사이트입니다. AI 추천은 GenRank API에서, 환율은 유럽중앙은행에서 받아 합칩니다. 여행지를 AI에게 묻고 두세 곳을 두고 고민하는 사람이 환전하기 전에 엽니다.

- 바로 써보기: https://aroo12358.github.io/travel-fx-scale/
- 시연 영상(84초): https://youtu.be/SI6JxcysCk8
- 기능마다 만든 방법과 확인한 것: [docs/details.md](docs/details.md)

## 실행 방법

Node.js 20 이상이면 됩니다. 설치할 패키지는 없습니다.

```bash
npm run build:sample && npm run serve      # 키 없이 견본으로 보기
```

```bash
GENRANK_API_KEY=발급받은키 npm run refresh   # GenRank와 환율을 받아 data/에 저장
npm run build && npm run serve             # 저장한 자료로 페이지를 만들어 열기
```

```bash
npm test                                   # 계산, 오류 화면, 링크, 페이지 확인
```

## 호출하는 GenRank API 경로

모두 `GET https://www.genrank.com/api/v2`이고 `language=ko`입니다. 부르는 코드는 [`src/genrank.mjs`](src/genrank.mjs)입니다.

| 경로 | 쓰는 곳 |
|---|---|
| `/runs` | 새 주의 측정이 끝났는지 확인 |
| `/categories/places-travel-countries/rankings` | 나라 목록, 추천 순위, 지난주 순위 |
| `/categories/places-travel-countries/matrix` | 나라 페이지의 AI별 추천 횟수(4주) |
| `/categories/places-travel-countries/questions` | 여행 이유 7가지 |
| `/questions/{slug}/results` | 질문마다 각 AI가 추천한 나라, 환율과 물가를 말했는지 |

키는 자료를 받을 때만 환경 변수로 읽습니다. 브라우저로 보내는 파일에는 키도, API를 부르는 코드도 없습니다. 답 전문은 저장하지 않습니다.

## 화면

| 첫 화면 | 바꿔 달 나라와 GenRank 링크 | 10년 돌려보기 |
|---|---|---|
| ![나라와 여행 이유를 고르는 칸, 저울 위 가방, 꼬리표 네 장이 한 화면에 들어온 첫 화면](docs/home.png) | ![꼬리표 네 장 아래에 추천 수의 출처인 GenRank 질문 링크가 있는 화면](docs/source.png) | ![‘첫 해외여행’으로 추천받은 나라마다 한 줄씩 두고, 1위였던 달을 파랗게 칠한 화면](docs/decade.png) |

첫 해외여행으로 싱가포르를 고르면 100만 원이 90.7만 원어치이고, 꼬리표를 일본으로 바꿔 달면 119.6만 원어치가 찍힙니다(2026년 12월 23일 환율). 평소 환율이었다면 119.6만 원을 바꿔야 받았을 외화를 지금은 100만 원에 받는다는 뜻입니다.

- **10년 돌려보기**: AI의 답은 그대로 두고 최근 10년 환율로 달마다 다시 답니다. 가방들이 커졌다 작아지며 가장 무거운 자리가 넘어가는 모습이 움직입니다. 내가 받은 AI 답으로도 돌려볼 수 있습니다.
- **환율을 손으로 들어보기**: 가방을 꾹 누르면 들립니다. 내 돈이 무거운 나라일수록 덜덜 떨며 조금만 들립니다.
- **받은 AI 답 달아보기** ([`/answer/`](https://aroo12358.github.io/travel-fx-scale/answer/)): ChatGPT나 Gemini에게 받은 여행 답을 붙여 넣으면 거기 나온 나라를 모두 찾아 무거운 순서로 답니다. 글은 브라우저 안에서만 읽습니다.
- **오늘의 가방 맞히기** ([`/today/`](https://aroo12358.github.io/travel-fx-scale/today/)): AI가 한 답에 나란히 추천한 두 나라 중 무거운 쪽을, 휴대폰을 저울처럼 기울여 고릅니다. 날마다 다섯 문제가 새로 나옵니다.

## 두 자료를 합쳐야 보이는 것

GenRank의 답에는 환율이 없고 환율표에는 AI 추천이 없습니다. 12월 27일 주의 AI 답 42개에 환율을 겹쳐 보니 이랬습니다.

- **AI 답은 그대로인데 가장 무거운 나라는 바뀝니다.** "첫 해외여행"으로 추천받은 5곳을 달마다 달면 10년 동안 1위가 태국, 싱가포르, 다시 태국, 일본으로 **3번** 바뀝니다(1위보다 3% 넘게 무거워졌을 때만 셉니다). 싱가포르는 121달 중 가장 긴 53달 동안 1위였는데 지금은 평소보다 9% 가볍습니다. 일곱 가지 질문 모두 1위가 한 번 이상 바뀌었습니다.
- 한 답에 나란히 적힌 나라끼리도 100만 원의 무게가 **평균 22.8만 원어치** 다릅니다.
- 견준 답 36개 중 **20개**가, 맨 먼저 추천한 나라보다 내 돈이 더 무거운 나라를 뒤에 적었습니다.
- 내 돈이 평소보다 약 20% 무거운 일본을 추천한 답 26개 중 환율을 말한 답은 **하나도 없습니다**.

## 데이터 옆의 GenRank 링크

GenRank에서 온 숫자에는 그 숫자를 확인할 GenRank 페이지를 바로 옆에 겁니다.

| 화면의 데이터 | 옆에 있는 링크 |
|---|---|
| 꼬리표의 "AI 6곳 추천" | 바로 아래에, 센 답이 있는 질문 페이지 `genrank.com/ko-kr/q/…` |
| 저울 아래 "AI 추천 6위" | 그 나라 페이지 `genrank.com/ko-kr/e/…` |
| 나라 목록의 순위 | 줄마다 그 나라 페이지 |
| 답 하나의 무게 차이, 인용문, 맞히기 문제 | 그 답이 있는 질문 페이지 |

## 새 주가 나오면

[`.github/workflows/site.yml`](.github/workflows/site.yml)이 날마다 새벽 1시 47분에 돌며 [`readNewWeek()`](src/genrank.mjs)로 새 주를 확인합니다. 저장한 주가 최신이면 `/runs` 한 번으로 끝나고, 새 주의 측정이 끝났으면 순위, 질문, 답을 받아 [`data/genrank.json`](data/genrank.json)에 저장한 뒤 다시 배포합니다. 12월 27일 주도 이렇게 들어왔습니다([돌아간 기록](https://github.com/aroo12358/travel-fx-scale/actions)).

```yaml
schedule:
    - cron: '47 16 * * *'
run: |
    node scripts/refresh.mjs --only=genrank
```

## 느리거나, 비었거나, 오류가 나면

| 상황 | 화면에 나오는 말 |
|---|---|
| GenRank API 오류 | GenRank API가 응답하지 않아 ○월 ○일 주 자료를 보여드려요 |
| 10년 기록이 3초를 넘김 | 10년 기록을 불러오는 데 시간이 걸리고 있어요 |
| 10년 기록 오류, 빈 응답 | 불러오지 못했어요 / 비어서 왔어요 **[다시 시도]** |
| 대신 갈 나라가 없음 | 3% 넘게 무거운 곳은 없어요. 꼬리표를 그대로 두세요 |
| 인터넷 끊김 | 인터넷이 끊겨 ○월 ○일 환율로 재고 있어요 |

```js
if (!res.ok) throw new Error(`HTTP ${res.status}`);
const record = await res.json();
if (record?.months?.length && record.k) return record;
tell(NOTICE.empty, true);
```

어느 때든 저울과 꼬리표는 계속 쓸 수 있습니다. 처리와 문구는 [`src/states.mjs`](src/states.mjs)의 `loadRecord()`, `sourceStatus()`, `EMPTY`에 있습니다.

## 페이지마다 다른 주소, 제목, 그림

나라 82곳과 질문 7개를 포함해 93쪽이 저마다 주소, 제목, 설명, 공유 그림을 갖습니다. 모두 완성된 HTML이라 자바스크립트 없이도 읽힙니다. 전체 목록은 [docs/pages.md](docs/pages.md)이고, 제목과 `og:image`는 [`src/render.mjs`](src/render.mjs)의 `layout()`이 쪽마다 넣습니다.

```js
for (const c of [...m.countries, ...m.rest]) pages[`country/${c.path}/index.html`] = country(m, c);
for (const q of m.questions) pages[`question/${q.key}/index.html`] = question(m, q);
```

| 주소 | 제목 | 공유 그림 |
|---|---|---|
| [`/country/japan/`](https://aroo12358.github.io/travel-fx-scale/country/japan/) | 일본 여행 환율과 대신 갈 나라 | [japan.png](og/japan.png) |
| [`/question/honeymoon/`](https://aroo12358.github.io/travel-fx-scale/question/honeymoon/) | 신혼여행 가기 좋은 나라 추천해 줘 | [q-honeymoon.png](og/q-honeymoon.png) |

## 휴대폰 화면

휴대폰 세로 화면을 먼저 만들었습니다. 고르는 칸, 가방, 저울 숫자, 바꿔 달 나라가 스크롤 없이 한 화면에 들어옵니다. 본문은 15px 이상, 버튼은 높이 44px 이상입니다. 더 좁거나 눕힌 화면의 배치는 [`src/screens.css`](src/screens.css)에 있습니다.

```css
@media (max-width: 359px) { … }   /* 작은 휴대폰 */
@media (max-width: 319px) { … }   /* 접는 휴대폰의 바깥 화면 */
@media (orientation: landscape) and (max-height: 480px) { … }   /* 눕힌 휴대폰: 글은 왼쪽, 저울은 오른쪽 */
@media (min-width: 820px) { … }   /* 넓은 화면: 두 칸 */
```

폭 260px부터 1440px까지 넘치거나 겹치는 곳이 없는지 브라우저로 확인했습니다.

## 자료와 만든 방법

- AI 추천: [GenRank.com](https://www.genrank.com). 환율: [유럽중앙은행](https://www.ecb.europa.eu/stats/policy_and_exchange_rates/euro_reference_exchange_rates/html/index.en.html)과 [국제결제은행](https://data.bis.org/topics/XRU). 물가: [세계은행](https://data.worldbank.org/indicator/PA.NUS.PRVT.PP)(CC BY 4.0). 글꼴: Gothic A1(OFL). 조건과 가공 방법은 [자료 출처](docs/details.md#자료-출처)에 적었습니다.
- 주제와 화면 방향은 사람이 골랐습니다. 기획 초안, 코드, 그림, 화면 글, 테스트는 Claude Code로 만들었습니다.
