// GenRank가 답에서 뽑은 나라 이름 → 영문 주소, ISO 코드, 통화, 화폐 단위.
// 여기 없는 이름(도시, 섬, 권역)은 저울에 올리지 않고 빌드할 때 목록으로 알려줍니다.
const T = `
일본|japan|JPN|JPY|엔
베트남|vietnam|VNM|VND|동
태국|thailand|THA|THB|바트
대만|taiwan|TWN|TWD|대만달러|타이완
싱가포르|singapore|SGP|SGD|싱가포르달러
말레이시아|malaysia|MYS|MYR|링깃
인도네시아|indonesia|IDN|IDR|루피아
필리핀|philippines|PHL|PHP|페소
홍콩|hong-kong|HKG|HKD|홍콩달러
마카오|macao|MAC|MOP|파타카
중국|china|CHN|CNY|위안
몽골|mongolia|MNG|MNT|투그릭
라오스|laos|LAO|LAK|킵
캄보디아|cambodia|KHM|KHR|리엘
인도|india|IND|INR|루피
네팔|nepal|NPL|NPR|네팔루피
스리랑카|sri-lanka|LKA|LKR|스리랑카루피
몰디브|maldives|MDV|MVR|루피야
우즈베키스탄|uzbekistan|UZB|UZS|숨
카자흐스탄|kazakhstan|KAZ|KZT|텡게
키르기스스탄|kyrgyzstan|KGZ|KGS|솜
조지아|georgia|GEO|GEL|라리
튀르키예|turkiye|TUR|TRY|리라|터키
아랍에미리트|uae|ARE|AED|디르함|UAE|United Arab Emirates
요르단|jordan|JOR|JOD|디나르
이집트|egypt|EGY|EGP|이집트파운드
모로코|morocco|MAR|MAD|모로코디르함
남아프리카공화국|south-africa|ZAF|ZAR|랜드|남아공
케냐|kenya|KEN|KES|케냐실링
탄자니아|tanzania|TZA|TZS|탄자니아실링
모리셔스|mauritius|MUS|MUR|모리셔스루피
세이셸|seychelles|SYC|SCR|세이셸루피
프랑스|france|FRA|EUR|유로
이탈리아|italy|ITA|EUR|유로
스페인|spain|ESP|EUR|유로
포르투갈|portugal|PRT|EUR|유로
독일|germany|DEU|EUR|유로
오스트리아|austria|AUT|EUR|유로|Austria
네덜란드|netherlands|NLD|EUR|유로
벨기에|belgium|BEL|EUR|유로
그리스|greece|GRC|EUR|유로
아일랜드|ireland|IRL|EUR|유로|Ireland
라트비아|latvia|LVA|EUR|유로
리투아니아|lithuania|LTU|EUR|유로
불가리아|bulgaria|BGR|EUR|유로
몬테네그로|montenegro|MNE|EUR|유로
바티칸|vatican|VAT|EUR|유로|바티칸 시국
알바니아|albania|ALB|ALL|레크
북마케도니아|north-macedonia|MKD|MKD|데나르
핀란드|finland|FIN|EUR|유로
크로아티아|croatia|HRV|EUR|유로
슬로베니아|slovenia|SVN|EUR|유로
몰타|malta|MLT|EUR|유로
에스토니아|estonia|EST|EUR|유로
스위스|switzerland|CHE|CHF|프랑
영국|united-kingdom|GBR|GBP|파운드
체코|czechia|CZE|CZK|코루나
헝가리|hungary|HUN|HUF|포린트
폴란드|poland|POL|PLN|즈워티
덴마크|denmark|DNK|DKK|덴마크크로네
스웨덴|sweden|SWE|SEK|크로나
노르웨이|norway|NOR|NOK|크로네
아이슬란드|iceland|ISL|ISK|아이슬란드크로나
루마니아|romania|ROU|RON|레우
미국|united-states|USA|USD|달러
캐나다|canada|CAN|CAD|캐나다달러
멕시코|mexico|MEX|MXN|멕시코페소
브라질|brazil|BRA|BRL|헤알
페루|peru|PER|PEN|솔
아르헨티나|argentina|ARG|ARS|아르헨티나페소
칠레|chile|CHL|CLP|칠레페소
볼리비아|bolivia|BOL|BOB|볼리비아노
콜롬비아|colombia|COL|COP|콜롬비아페소
코스타리카|costa-rica|CRI|CRC|콜론
과테말라|guatemala|GTM|GTQ|케찰
도미니카 공화국|dominican-republic|DOM|DOP|도미니카페소
쿠바|cuba|CUB|CUP|쿠바페소
호주|australia|AUS|AUD|호주달러|오스트레일리아
뉴질랜드|new-zealand|NZL|NZD|뉴질랜드달러
피지|fiji|FJI|FJD|피지달러
괌|guam|GUM|USD|달러
사이판|saipan|MNP|USD|달러`;
const byName = new Map();
export const countries = T.trim()
  .split('\n')
  .map((line) => {
    const [name, path, iso3, currency, unit, ...aliases] = line.split('|');
    const c = { name, path, iso3, currency, unit };
    for (const n of [name, ...aliases]) byName.set(n, c);
    return c;
  });
/** [이름, 나라] 짝. 다른 이름(타이완, 터키, 호주의 오스트레일리아)도 들어 있습니다. */
export const names = [...byName];
/** '일본(도쿄)', '태국 (방콕)'처럼 괄호가 붙은 이름도 앞부분으로 찾습니다. */
export const findCountry = (name) => byName.get(name.trim()) || byName.get(name.replace(/\s*\(.*$/, '').trim()) || null;
