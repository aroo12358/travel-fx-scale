"""글꼴에서 이 사이트가 쓰는 글자만 떼어 src/fonts/에 담습니다. 화면 글이 크게 바뀌었을 때만 손으로 돌립니다.

  pip install fonttools brotli
  npm run build && python3 scripts/fonts.py <GothicA1-Medium.ttf 등이 있는 폴더>

core는 지금 페이지와 코드에 있는 글자, rest는 완성형 한글(2,350자)의 나머지입니다. rest는 core에 없는 글자가 화면에 나올 때만 브라우저가 받습니다.
원본: https://github.com/google/fonts/tree/main/ofl/gothica1 (SIL Open Font License 1.1)
"""
import re, subprocess, sys
from pathlib import Path

root, ttf = Path(__file__).resolve().parent.parent, Path(sys.argv[1])
text = ''.join(re.sub(r'<style>.*?</style>', '', p.read_text(), flags=re.S) for p in (root / 'dist').rglob('*.html'))
# 코드의 설명글과, 붙여 넣은 글에 있을 때만 나오는 도시 이름(places.mjs)은 빼서 첫 글꼴을 가볍게 합니다.
code = '\n'.join(p.read_text() for p in [*(root / 'src').glob('*.*js'), root / 'src/style.css'] if p.name != 'places.mjs')
code = re.sub(r'/\*.*?\*/|(?<![:\'"`])//.*', '', code)
text += '\u00a0' + code + (root / 'data/genrank.json').read_text()
core = {c for c in text if ord(c) >= 32}
full = {bytes([a, b]).decode('euc-kr') for a in range(0xB0, 0xC9) for b in range(0xA1, 0xFF)}
for name, weight in [('Medium', 500), ('Bold', 700), ('Black', 900)]:
    for part, chars in [('core', core), ('rest', full - core)]:
        out = root / f'src/fonts/{part}-{weight}.woff2'
        subprocess.run([sys.executable, '-m', 'fontTools.subset', str(ttf / f'GothicA1-{name}.ttf'), '--text=' + ''.join(sorted(chars)), '--flavor=woff2', '--no-hinting', '--layout-features=kern,liga,tnum,calt', f'--output-file={out}'], check=True)
        print(out.name, len(chars), '자', out.stat().st_size // 1024, 'KB')
