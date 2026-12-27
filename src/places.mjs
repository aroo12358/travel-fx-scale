// 여행 답에 자주 나오는 도시와 섬 → 나라. 뜻이 여럿이라 헷갈리는 이름(빈, 나라, 고아, 청도, 산티아고 등)은 넣지 않았습니다.
const T = `
japan 도쿄 오사카 교토 후쿠오카 삿포로 홋카이도 오키나와 나고야 고베 요코하마 하코네 유후인 벳푸 가고시마 구마모토 나가사키 히로시마 다카마쓰 다카마츠 마쓰야마 마츠야마 가나자와 닛코 가루이자와 규슈 큐슈 시코쿠 간사이 미야코지마 이시가키 대마도 쓰시마
vietnam 하노이 호찌민 호치민 다낭 나트랑 냐짱 푸꾸옥 푸꿕 달랏 호이안 하롱베이 할롱베이 사파 무이네 닌빈
thailand 방콕 푸껫 푸켓 치앙마이 치앙라이 파타야 끄라비 크라비 코사무이 꼬사무이 후아힌 아유타야 피피섬
taiwan 타이베이 타이페이 가오슝 타이중 타이난 지우펀 주펀 화롄 화련
malaysia 쿠알라룸푸르 코타키나발루 페낭 랑카위 말라카 조호르바루
indonesia 발리 자카르타 롬복 족자카르타 욕야카르타 우붓 빈탄 코모도
philippines 세부 보라카이 보홀 마닐라 클락 팔라완 엘니도 시아르가오
singapore 센토사 마리나베이
china 상하이 베이징 북경 칭다오 장자제 장가계 구이린 계림 하이난 광저우 충칭 청두 항저우 쑤저우 샤먼 리장 윈난 하얼빈 다롄 옌지
mongolia 울란바토르 테를지 고비사막
laos 루앙프라방 비엔티안 방비엥
cambodia 시엠립 씨엠립 시엠레아프 앙코르와트 프놈펜
india 델리 뭄바이 타지마할 자이푸르 바라나시
nepal 카트만두 포카라 안나푸르나
sri-lanka 콜롬보 시기리야
uzbekistan 사마르칸트 타슈켄트 부하라
kazakhstan 알마티 아스타나
kyrgyzstan 비슈케크 이식쿨
georgia 트빌리시 카즈베기 바투미
turkiye 이스탄불 카파도키아 안탈리아 파묵칼레 이즈미르 에페소 에페스
uae 두바이 아부다비
jordan 페트라 와디럼 암만
egypt 카이로 룩소르 다합 후르가다
morocco 마라케시 마라케쉬 카사블랑카 쉐프샤우엔 셰프샤우엔
south-africa 케이프타운 요하네스버그
kenya 나이로비 마사이마라
tanzania 세렝게티 잔지바르 킬리만자로
france 파리 니스 리옹 마르세유 프로방스 보르도 몽생미셸 스트라스부르 콜마르 샤모니
italy 로마 피렌체 베네치아 베니스 밀라노 나폴리 포지타노 아말피 토스카나 시칠리아 친퀘테레 폼페이 돌로미티 카프리 소렌토 볼로냐
spain 바르셀로나 마드리드 세비야 그라나다 마요르카 이비사 안달루시아 말라가 톨레도 발렌시아
portugal 리스본 포르투 신트라 아조레스 마데이라
germany 베를린 뮌헨 프랑크푸르트 함부르크 로텐부르크 하이델베르크 퓌센
austria 비엔나 잘츠부르크 할슈타트 인스브루크
netherlands 암스테르담 로테르담 잔세스칸스
belgium 브뤼셀 브뤼헤 브뤼허 겐트
greece 산토리니 아테네 미코노스 크레타 메테오라
ireland 더블린
latvia 리가
lithuania 빌뉴스
bulgaria 소피아
montenegro 코토르
albania 티라나
finland 헬싱키 로바니에미
croatia 두브로브니크 자그레브 스플리트 플리트비체 흐바르
slovenia 류블랴나 블레드
malta 발레타
estonia 탈린
switzerland 취리히 인터라켄 제네바 체르마트 루체른 융프라우 그린델발트 베른 마터호른
united-kingdom 런던 에든버러 에딘버러 옥스퍼드 맨체스터 리버풀 스코틀랜드 북아일랜드 코츠월드
czechia 프라하 체스키크룸로프 체스키
hungary 부다페스트
poland 바르샤바 크라쿠프
denmark 코펜하겐
sweden 스톡홀름
norway 오슬로 베르겐 트롬쇠 로포텐
iceland 레이캬비크 블루라군
romania 부쿠레슈티 브라쇼브
united-states 뉴욕 하와이 로스앤젤레스 라스베이거스 라스베가스 샌프란시스코 시애틀 그랜드캐니언 오아후 마우이 호놀룰루 올랜도 보스턴 시카고 알래스카 빅아일랜드
canada 밴쿠버 토론토 밴프 퀘벡 몬트리올 캘거리
mexico 칸쿤 멕시코시티 로스카보스 툴룸
brazil 리우데자네이루 상파울루
peru 마추픽추 마추피추 쿠스코 리마
argentina 부에노스아이레스 우수아이아
chile 토레스델파이네 이스터섬
bolivia 우유니
colombia 보고타 카르타헤나 메데인
cuba 아바나 바라데로
australia 시드니 멜버른 골드코스트 브리즈번 케언스 퍼스 울룰루 태즈메이니아
new-zealand 퀸스타운 오클랜드 밀퍼드사운드 밀포드사운드 로토루아
fiji 난디`;
// 영어로 적힌 답과 '도쿄(Tokyo)'처럼 섞어 쓴 답을 위한 이름. nice, split, bath처럼 흔한 낱말과 같은 이름은 넣지 않았습니다. _는 빈칸입니다.
const E = `
japan tokyo osaka kyoto fukuoka sapporo hokkaido okinawa nagoya kobe yokohama hakone kanazawa hiroshima nagasaki kyushu
vietnam hanoi ho_chi_minh da_nang danang nha_trang phu_quoc hoi_an ha_long_bay halong_bay da_lat dalat
thailand bangkok phuket chiang_mai krabi pattaya koh_samui ayutthaya
taiwan taipei kaohsiung taichung tainan jiufen
malaysia kuala_lumpur kota_kinabalu penang langkawi malacca
indonesia bali jakarta lombok yogyakarta ubud
philippines cebu boracay bohol manila palawan el_nido
china shanghai beijing guangzhou chengdu chongqing hangzhou zhangjiajie
mongolia ulaanbaatar
laos luang_prabang vientiane vang_vieng
cambodia siem_reap angkor_wat phnom_penh
india delhi mumbai jaipur varanasi taj_mahal
nepal kathmandu pokhara
turkiye istanbul cappadocia antalya pamukkale
uae dubai abu_dhabi
jordan petra wadi_rum
egypt cairo luxor
morocco marrakech marrakesh casablanca
south-africa cape_town johannesburg
kenya nairobi
tanzania serengeti zanzibar kilimanjaro
france paris lyon marseille provence bordeaux strasbourg chamonix
italy rome florence venice milan naples amalfi tuscany sicily cinque_terre dolomites
spain barcelona madrid seville granada mallorca ibiza valencia
portugal lisbon porto sintra madeira
germany berlin munich frankfurt hamburg heidelberg
austria vienna salzburg hallstatt innsbruck
netherlands amsterdam rotterdam
belgium brussels bruges
greece santorini athens mykonos crete
ireland dublin
latvia riga
lithuania vilnius
finland helsinki rovaniemi lapland
croatia dubrovnik zagreb plitvice
slovenia ljubljana lake_bled
estonia tallinn
switzerland zurich interlaken geneva zermatt lucerne jungfrau grindelwald
united-kingdom london edinburgh scotland england
czechia prague cesky_krumlov
hungary budapest
poland warsaw krakow
denmark copenhagen
sweden stockholm
norway oslo bergen tromso lofoten
iceland reykjavik blue_lagoon
romania bucharest brasov
united-states new_york hawaii los_angeles las_vegas san_francisco seattle grand_canyon oahu maui honolulu orlando boston chicago alaska
canada vancouver toronto banff quebec montreal
mexico cancun mexico_city tulum
brazil rio_de_janeiro sao_paulo
peru machu_picchu cusco
argentina buenos_aires
bolivia uyuni
colombia bogota cartagena medellin
cuba havana
australia sydney melbourne gold_coast brisbane cairns perth uluru tasmania
new-zealand queenstown auckland rotorua milford_sound`;
const table = (t) =>
  t
    .trim()
    .split('\n')
    .flatMap((line) => {
      const [path, ...names] = line.split(' ');
      return names.map((name) => [name.replaceAll('_', ' '), path]);
    });
export const places = table(T);
export const english = table(E);
