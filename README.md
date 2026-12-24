# 여행 환율 저울

**바로 써보기: https://aroo12358.github.io/travel-fx-scale/** (신혼여행지를 스위스에서 이탈리아로 바꿔 단 화면: [`?to=switzerland&for=travel-countries-best-general-6&tag=italy`](https://aroo12358.github.io/travel-fx-scale/?to=switzerland&for=travel-countries-best-general-6&tag=italy))

**시연 영상(75초): https://youtu.be/OPBJZ9Osxus**

가려던 나라 대신, 같은 이유로 AI가 추천한 나라 중 지금 내 돈이 더 무거운 곳을 찾아주는 사이트입니다.

여행지를 AI에게 물어보고 두세 곳을 두고 고민하는 사람이, 환전하기 전에 엽니다. 지금은 후보마다 환율을 따로 검색하고 그게 싼 편인지 10년 그래프를 읽어야 합니다. 여기서는 가려던 나라와 여행 이유를 고르면 됩니다. 첫 해외여행으로 싱가포르를 고르면 100만 원이 90.7만 원어치이고, 꼬리표를 일본으로 바꿔 달면 119.6만 원어치가 찍힙니다(2026년 12월 23일 환율).

| 첫 화면 | 꼬리표를 바꿔 달면 | 질문마다 대신 갈 나라 |
|---|---|---|
| ![싱가포르 꼬리표를 단 회색 가방이 저울에 올라간 첫 화면](docs/home.png) | ![일본 꼬리표로 바꿔 달아 빨간 가방이 된 저울과 꼬리표 네 장](docs/swap.png) | ![질문마다 가려던 나라와 대신 갈 나라 가방을 벨트에 올린 화면](docs/belts.png) |

## 대신 갈 나라를 고르는 법

1. 고른 여행 이유와 같은 질문에서 **AI 두 곳 이상이 추천한 나라**만 후보로 삼습니다. 그래서 신혼여행을 고르면 신혼여행지로 추천받은 나라만 나옵니다.
2. 그중 내 돈이 가려던 나라보다 **3% 넘게 무거운** 곳을 남깁니다. 없으면 "꼬리표를 그대로 두세요"라고 말합니다.
3. **현지 물가도 낮거나 비슷한 나라를 먼저**, 물가가 10% 넘게 높은 나라를 나중에 보여줍니다. 무게만으로 줄을 세우면 "물가 싼 나라" 질문에서 베트남 대신 일본이 먼저 나오는데, 일본의 물가는 베트남의 2.3배입니다. 꼬리표에도 물가 차이를 적습니다.
4. 추천한 AI 가운데 몇 곳이 가려던 나라도 함께 추천했는지 적어, 두 나라가 정말 같은 선택지에 있었는지 보여줍니다.

비행시간, 치안, 비자는 따지지 않습니다. 규칙은 `src/shared.mjs`의 `swaps()`에 있고, 빌드와 브라우저가 같은 함수를 씁니다.

## 무엇을 재나

- **무게** = 예산 × 최근 10년 평균 환율 ÷ 지금 환율. 119.6만 원어치는, 평소 환율이었다면 119.6만 원을 바꿔야 받았을 외화를 지금은 100만 원에 받는다는 뜻입니다.
- **환율을 말한 답의 수**: AI 답 전체에서 환율을 실제로 언급한 답이 몇 개인지 셉니다. '환전 수수료 없는 카드' 같은 말은 세지 않습니다.
- **현지 물가**: 세계은행 구매력평가로, 현지에서 쓰는 돈이 한국에서 얼마를 쓰는 것과 비슷한지 어림합니다.

어림값: 베트남 동처럼 최근 월별 환율만 공개되는 통화는 오늘 원/달러 환율과 합쳐 어림하고, 화면에 '약'과 최대 오차를 적습니다. 지난 10년 동안 같은 기간에 4% 넘게 움직인 적이 있는 통화는 어림하지 않습니다.

재지 않는 것: 환전 수수료, 항공권과 숙소 값, 앞으로의 환율.

물가가 폭등한 나라: 환율만 보면 돈값이 무너진 나라에서 내 돈이 무거워진 것처럼 보입니다. 해마다 두 나라의 물가 차이를 빼고 다시 재서, 두 값이 15% 넘게 벌어지는 나라(튀르키예, 스리랑카 등)는 저울에 올리지 않습니다.

## 돌려보기

Node.js 20 이상이면 됩니다. 설치할 패키지는 없습니다.

```bash
npm run build:sample && npm run serve   # 키 없이 견본으로 보기 (화면에 견본 표시가 붙습니다)
```

```bash
GENRANK_API_KEY=발급받은키 npm run refresh && npm run build && npm run serve   # 실제 데이터
```

```bash
npm test
```

## 쓰는 GenRank API

모두 `GET https://www.genrank.com/api/v2`, `language=ko`입니다. 한 주를 새로 받을 때 요청은 10여 회, 새 주가 없으면 하루 1회입니다. 기본 키의 한도(분당 10회)에 맞춰 천천히 부르고, 서버가 알려주는 한도에 따라 간격을 조절합니다.

| 경로 | 쓰는 곳 |
|---|---|
| `/runs` | 새 주가 나왔는지 확인 |
| `/categories/places-travel-countries/rankings` | 나라 목록, 추천 순위, 지난주 순위 |
| `/categories/places-travel-countries/matrix` | 나라 페이지의 AI별 추천 횟수(4주) |
| `/categories/places-travel-countries/questions` | 질문 목록 |
| `/questions/{slug}/results` | 대신 갈 나라 후보(질문별로 각 AI가 추천한 나라), 환율과 물가 언급 여부 |

API 키는 데이터를 받을 때만 환경 변수로 읽습니다. 배포되는 파일에는 키도, API를 부르는 코드도 없습니다. 답 전문은 저장하지 않고 추천한 나라와 환율을 말한 짧은 한 문장만 `data/genrank.json`에 남깁니다.

## 자료 출처

| 자료 | 출처 | 조건 |
|---|---|---|
| AI 추천 | [GenRank.com](https://www.genrank.com) | 출처 표기 |
| 환율 | [유럽중앙은행 기준환율](https://www.ecb.europa.eu/stats/policy_and_exchange_rates/euro_reference_exchange_rates/html/index.en.html) | 출처 표기, 가공했음을 밝힘(유로 기준을 원화 기준으로 바꾸고 평균을 냄) |
| 위에 없는 통화 | [국제결제은행(BIS) 환율 통계](https://data.bis.org/topics/XRU) | 출처 표기 |
| 물가 | [세계은행 PA.NUS.PRVT.PP](https://data.worldbank.org/indicator/PA.NUS.PRVT.PP) | CC BY 4.0 |
| 여행비 짐작과 실제 | [컨슈머인사이트 보도자료(2024-07-29)](https://www.consumerinsight.co.kr/leisure-travel/r_Newsview?no=3557&PageNo=1) | 숫자 네 개를 출처와 함께 인용. 만든 사람의 경험이 아니라 여행자 조사 결과 |
| 글꼴 | Gothic A1 | SIL Open Font License |

## 만든 방법

주제와 화면 방향은 사람이 골랐습니다. 기획 초안, 코드, SVG 그림, 화면 글, 테스트는 Claude Code로 만들었습니다.

## 구조

```
src/genrank.mjs    GenRank API 읽기        src/fx.mjs, bis.mjs  환율과 물가
src/model.mjs      두 자료 합치기          src/shared.mjs   무게와 대신 갈 나라 계산(함께 씀)
src/render.mjs     페이지                  src/app.js       꼬리표 바꿔 달기, 예산 입력, 차트
scripts/           받기, 빌드, 공유 그림   test/            계산과 빌드 결과 확인
```
