# 여행 환율 저울

**바로 써보기: https://aroo12358.github.io/travel-fx-scale/** (베트남을 100만 원으로 바로 열기: [`?to=vietnam`](https://aroo12358.github.io/travel-fx-scale/?to=vietnam))

AI가 추천한 나라에서 내 여행 예산이 평소보다 무거운지 가벼운지 재는 사이트입니다.

여행지를 AI에게 물어보고 정하는 사람이, 환전하기 전에 "지금 이 나라에 가면 내 돈이 얼마어치인가"를 숫자 하나로 확인하려고 엽니다. 100만 원을 적고 일본을 고르면 저울에 "119.6만 원어치"가 찍힙니다(2026년 12월 23일 환율).

| 첫 화면 | AI가 부친 가방 | 나라별 10년 |
|---|---|---|
| ![예산 100만 원을 일본 저울에 올린 첫 화면](docs/home.png) | ![AI별로 자주 추천한 다섯 나라를 벨트에 올린 화면](docs/belts.png) | ![베트남의 10년 무게 그래프](docs/country.png) |

## 무엇을 재나

- **무게** = 예산 × 최근 10년 평균 환율 ÷ 지금 환율. 119.6만 원어치는, 평소 환율이었다면 119.6만 원을 바꿔야 받았을 외화를 지금은 100만 원에 받는다는 뜻입니다.
- **AI마다 부친 가방**: AI별로 4주 동안 자주 추천한 다섯 나라를 벨트에 올립니다. 모든 AI가 똑같이 고른 나라, 한 AI만 유독 자주 고른 나라, 추천한 횟수만큼 평균을 낸 내 돈의 무게를 함께 적습니다.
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
| `/categories/places-travel-countries/matrix` | AI별로 4주 동안 추천한 횟수 |
| `/categories/places-travel-countries/questions` | 질문 목록 |
| `/questions/{slug}/results` | 질문별 AI 답에서 추천한 나라, 환율과 물가 언급 여부 |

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
src/model.mjs      두 자료 합치기          src/shared.mjs   무게 계산(빌드와 브라우저가 함께 씀)
src/render.mjs     페이지                  src/app.js       예산 입력, 나라 고르기, 차트
scripts/           받기, 빌드, 공유 그림   test/            계산과 빌드 결과 확인
```
