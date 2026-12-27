"""글꼴에서 이 사이트가 쓰는 글자만 떼어 src/fonts/에 담습니다. 화면 글이 크게 바뀌었을 때만 손으로 돌립니다.

  pip install fonttools brotli
  npm run build && python3 scripts/fonts.py <GothicA1-Medium.ttf 등이 있는 폴더>

core는 지금 페이지와 코드에 있는 글자, often은 AI의 여행 답에 자주 나오는 글자, rest는 완성형 한글(2,350자)의 나머지입니다.
often과 rest는 앞 묶음에 없는 글자가 화면에 나올 때만 브라우저가 받습니다. 새 주의 인용문이나 붙여 넣은 글은 대부분 작은 often에서 끝납니다.
원본: https://github.com/google/fonts/tree/main/ofl/gothica1 (SIL Open Font License 1.1)
"""
import re, subprocess, sys
from pathlib import Path

root, ttf = Path(__file__).resolve().parent.parent, Path(sys.argv[1])
text = ''.join(re.sub(r'<style>.*?</style>', '', p.read_text(), flags=re.S) for p in (root / 'dist').rglob('*.html'))
# 코드의 설명글과, 붙여 넣은 글에 있을 때만 나오는 도시 이름(places.mjs)은 빼서 첫 글꼴을 가볍게 합니다.
code = '\n'.join(p.read_text() for p in [*(root / 'src').glob('*.*js'), root / 'src/style.css', root / 'src/screens.css'] if p.name != 'places.mjs')
code = re.sub(r'/\*.*?\*/|(?<![:\'"`])//.*', '', code)
text += '\u00a0' + code + (root / 'data/genrank.json').read_text()
core = {c for c in text if ord(c) >= 32}
# GenRank 답 84개(2026년 12월 20일 주와 27일 주) 중 두 개 이상에 나온 글자
OFTEN = '''
가각간갈감갑값강갖같개객갠갱거걱건걷걸검겁것게겨격견결경곁계고곡곤골곳공과곽관괌광괜괴교구국군굴궁권귀규균그극근글금급긋기긴길깊까깔깝깨꺼께껫꼭꼽꽃꽤꾸꿀꿈꿔뀌
뀔끄끌끔끗끝끼끽낄나낙난날남낫낭낮낯내낼냅냑너넉넓넘넣네녀녁년념노논놀높누눈눠뉩뉴느는늘능니닐님다단달담답닷당닿대더덕던덜덥데덴델도독돈돌동돼됐되된될됩두둘드득
든들듯등디딘딤딩따딱때떠떤떨떻또뚜뛰뜻라락란랄람랍랐랑래랜랩략량러럭런럼럽렇레렌려력련렬렴렷령로록론롬롭롯롱료루룩룸룹류륙률륭르른를름릅릎리린릴림립링마막만많말
맑맛망맞매맥맨머먹먼멈메멕멘며면명몇모목몰몸무묵묶문물뭘므미민믿밀및바박밖반받발밤밥방밭배백밸버번범법벗벚베벨벳벼벽변별볍병보복본볼봄봉봐부북분불붐붓붕브블비빅
빌빗빙빛빠뿌뿐사산살삶상새색샌생샤서석섞선설섬섯성세센셀셉셋셔션셸소속손쇼수숙순술숨쉬쉴쉽슈슝스슬슴습슷승시식신실심싱싶싸싼쌀쓰쓸씀씨씬아악안않알암압았앙애액앱
야약양어억언엄업없었에엔엘엠엥여역연열였영예오옥온올옮옷와완왕외요욕용우운울움웅워원월웨웰위유육율융으은을음응의이익인일입잇있잉자작잔잘잡장재쟁저적전절점접정제
져졌조족존좁종좋좌주준줄줍중즈즌즐즘증지직진질집징짜짝짧쪽쭤쯤찌찍차착찬찮찰참창찾채책챙처천철첫청체쳐초총최추축춘출춤충춰취츠층치친칠침카칸칼캄캉캐커컨컬컴케켄
켓코콕콘콜콩쾌쿄쿠쿤퀄크큰클큼큽키킨킷킹타탄탈탐탑탕태택터테텐텔템토톤톨톱통투튀튜트특티틱틴팁파팎판팔패팩펀펑페펴편평포폭폴폼표푸푹풀품풍프플피픽핀필핑하학한할
함합항해핵햇했행향허헐험헝헤헨헬혀현협혔형호혼홀홋홍화확환활황회획횟효후훌훨휠휴흐흔희히힌힐힘힙
'''
full = {bytes([a, b]).decode('euc-kr') for a in range(0xB0, 0xC9) for b in range(0xA1, 0xFF)}
often = set(OFTEN.replace('\n', '')) - core
for name, weight in [('Medium', 500), ('Bold', 700), ('Black', 900)]:
    for part, chars in [('core', core), ('often', often), ('rest', full - core - often)]:
        out = root / f'src/fonts/{part}-{weight}.woff2'
        subprocess.run([sys.executable, '-m', 'fontTools.subset', str(ttf / f'GothicA1-{name}.ttf'), '--text=' + ''.join(sorted(chars)), '--flavor=woff2', '--no-hinting', '--layout-features=kern,liga,tnum,calt', f'--output-file={out}'], check=True)
        print(out.name, len(chars), '자', out.stat().st_size // 1024, 'KB')
