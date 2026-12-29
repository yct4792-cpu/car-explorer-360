#!/usr/bin/env python3
"""Build Car Explorer 360 into one HTML file and an installable app folder.
Usage, from the project folder:  python3 -I tools/build.py <node_modules folder with three and esbuild>
Add a car: add one line to a data/cat*.txt file (format below), optionally specs in data/specs.txt
and a video in data/videos.txt, then build again.
Brand line: @id|name|Chinese name|country|founded|history EN|history ZH
Car line:   id|name|Chinese name|from|to (empty = still made)|body|power source|layout|story EN|story ZH|
            strength EN|strength ZH|problem EN|problem ZH|Wikipedia title (optional)"""
import glob, json, os, re, shutil, subprocess, sys, datetime

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
os.chdir(ROOT)
NM = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else 'node_modules')
rd = lambda p: open(p, encoding='utf-8').read()

COUNTRIES = {'MY': ['Malaysia', '马来西亚', '🇲🇾'], 'JP': ['Japan', '日本', '🇯🇵'], 'DE': ['Germany', '德国', '🇩🇪'], 'US': ['United States', '美国', '🇺🇸'],
             'GB': ['United Kingdom', '英国', '🇬🇧'], 'IT': ['Italy', '意大利', '🇮🇹'], 'FR': ['France', '法国', '🇫🇷'], 'SE': ['Sweden', '瑞典', '🇸🇪'],
             'KR': ['South Korea', '韩国', '🇰🇷'], 'CN': ['China', '中国', '🇨🇳'], 'IN': ['India', '印度', '🇮🇳'], 'CZ': ['Czechia', '捷克', '🇨🇿'],
             'ES': ['Spain', '西班牙', '🇪🇸'], 'RO': ['Romania', '罗马尼亚', '🇷🇴'], 'RU': ['Russia', '俄罗斯', '🇷🇺'], 'AU': ['Australia', '澳大利亚', '🇦🇺'],
             'VN': ['Vietnam', '越南', '🇻🇳'], 'HR': ['Croatia', '克罗地亚', '🇭🇷']}
BODIES = 'sd hb lb wg cx suv box mpv van pu cp cv sp sc bug vin kei mv'.split()
CLASSIC_BEFORE = 1990
POPULAR = set('myvi axia bezza alza ativa saga x50 x70 corolla camry hilux vios civic city accord crv golf beetle mini fiat500 mustang fseries model3 modely '
              'atto3 dolphin seal jimny landcruiser p911 bmw3 cclass sclass swift ioniq5 wulingmini rav4 prius leaf x90 s70 emas7 emas5'.split())
CYL = {'f40': (8, 1), 'miura': (12, 1), 'countach': (12, 1), 'diablo': (12, 1), 'aventador': (12, 1), 'veyron': (16, 1), 'chiron': (16, 1), 'mclarenf1': (12, 1), 'gto250': (12, 1),
       'daytona': (12, 1), 'testarossa': (12, 1), 'enzo': (12, 1), 'laferrari': (12, 1), 'f50': (12, 1), 'purosangue': (12, 1), 'phantom': (12, 1), 'gt40': (8, 1), 'corvettec8': (8, 1),
       'corvette': (8, 1), 'mustang65': (8, 1), 'mustang': (8, 1), 'charger': (8, 1), 'challenger': (8, 1), 'viper': (10, 1), 'huracan': (10, 1), 'gallardo': (10, 1), 'r8': (10, 1),
       'carreragt': (10, 1), 'lfa': (10, 1), 'p911': (6, 1), 'p917': (12, 1), 'p959': (6, 1), 'gtr': (6, 1), 'nsx': (6, 1), 'etype': (6, 0), 'sl300': (6, 0), 'db5': (6, 0),
       'xk120': (6, 0), 'bmw3': (4, 0), 'supra': (6, 0), 'skyliner32': (6, 0), 'z240': (6, 0), 'fordv8': (8, 1), 'belair': (8, 1), 'eldorado': (8, 1), 'escalade': (8, 1),
       'fiat500': (2, 0), 'topolino': (4, 0), 'cv2': (2, 0), 'benzpatent': (1, 0), 'kancil': (3, 0), 'axia': (3, 0), 'x50': (3, 0), 'dino': (6, 1), 'stratos': (6, 1),
       'beetle': (4, 1), 'type2': (4, 1), 'p356': (4, 1), 'subaru360': (2, 0), 'trabant601': (2, 0), 'amggt': (8, 1), 'f458': (8, 1), 'sf90': (8, 1), 'm720s': (8, 1), 'p1': (8, 1), 'jesko': (8, 1)}
DOORSTYLE = {'sl300': 'gull', 'modelx': 'falcon', 'countach': 'scissor', 'diablo': 'scissor', 'aventador': 'scissor', 'i8': 'scissor', 'mclarenf1': 'scissor', 'p1': 'scissor',
             'm720s': 'scissor', 'slrmclaren': 'scissor', 'laferrari': 'scissor', 'enzo': 'scissor'}

def rows(path):
    for line in rd(path).split('\n'):
        if line.strip() and not line.startswith('#'):
            yield line.split('|')

SPEC_KEYS = 'variant price engine power torque acc top eco L W H kg safety prod page date'.split()
specs = {}
for r in rows('data/specs.txt'):
    assert len(r) == len(SPEC_KEYS) + 1, ('bad spec line', r[0], len(r))
    specs[r[0]] = {k: v.strip() for k, v in zip(SPEC_KEYS, r[1:]) if v.strip()}

videos = {r[0]: [r[1], r[2]] for r in rows('data/videos.txt')} if os.path.exists('data/videos.txt') else {}

def metres(s, lo, hi):
    m = re.match(r'\s*([\d,]{4,6})', s or '')
    if not m: return None
    v = int(m.group(1).replace(',', '')) / 1000
    return v if lo <= v <= hi else None

brands, cars, seen, brand = {}, [], set(), None
for f in sorted(glob.glob('data/cat*.txt')):
    for r in rows(f):
        if r[0].startswith('@'):
            brand = r[0][1:]
            assert r[3] in COUNTRIES, ('country', brand, r[3])
            brands[brand] = {'n': r[1], 'zh': r[2], 'c': r[3], 'f': int(r[4]), 'h': [r[5], r[6]]}
            continue
        assert len(r) >= 14, ('short line', r[0], len(r))
        cid, name, zh, y0, y1, body, pt, drive = r[:8]
        assert cid not in seen, ('duplicate', cid); seen.add(cid)
        assert body in BODIES and pt in ('p', 'd', 'h', 'ph', 'e') and drive in ('FF', 'FR', 'F4', 'MR', 'M4', 'RR', 'EF', 'ER', 'E4'), (cid, body, pt, drive)
        c = {'id': cid, 'b': brand, 'n': name, 'z': zh, 'y0': int(y0), 'y1': int(y1) if y1 else None, 'body': body, 'pt': pt, 'drive': drive,
             'd': [r[8], r[9]], 'g': [r[10], r[11]], 'w': [r[12], r[13]], 'wiki': r[14] if len(r) > 14 and r[14] else name}
        cat = []
        if c['y0'] < CLASSIC_BEFORE: cat.append('classic')
        if cid in POPULAR: cat.append('popular')
        if not c['y1']: cat.append('current')
        if pt == 'e': cat.append('ev')
        c['cat'] = cat
        if cid in specs:
            s = specs[cid]; c['s'] = s
            dim = [metres(s.get('L'), 2, 6.5), metres(s.get('W'), 1.2, 2.3), metres(s.get('H'), 1.0, 2.2)]
            if any(dim): c['dim'] = dim
        if cid in videos: c['v'] = videos[cid]
        if cid in CYL: c['cyl'], c['vee'] = CYL[cid]
        if cid in DOORSTYLE: c['door'] = DOORSTYLE[cid]
        cars.append(c)
assert not set(specs) - seen, set(specs) - seen
assert not set(videos) - seen, set(videos) - seen

built = datetime.date.today().isoformat()
data = {'built': built, 'countries': COUNTRIES, 'brands': brands, 'cars': cars, 'sourced': len(specs)}
blob = json.dumps(data, ensure_ascii=False, separators=(',', ':')).replace('</', '<\\/')

os.makedirs('dist', exist_ok=True); os.makedirs('app', exist_ok=True)
subprocess.run([os.path.join(NM, '.bin/esbuild'), 'src/car3d.js', '--bundle', '--minify', '--format=iife', '--global-name=Car3D', '--outfile=dist/car3d.min.js', '--log-level=warning'],
               check=True, env={**os.environ, 'NODE_PATH': NM})
lib = rd('dist/car3d.min.js').replace('</script', '<\\/script')
app = '\n'.join(rd(f'src/{n}') for n in ['app.js', 'popup.js', 'lessons.js'])
# app.js ends by starting the router, so it goes last
head, boot = rd('src/app.js').split('/* ---------- routing ---------- */')
app = '\n'.join([head, rd('src/popup.js'), rd('src/lessons.js'), '/* ---------- routing ---------- */' + boot])
html = rd('src/index.html')
for key, val in {'/*CSS*/': rd('src/style.css'), '/*LIBS*/': lib, '/*APP*/': app, '"__DATA__"': blob}.items():
    assert html.count(key) == 1, key
    html = html.replace(key, val)
open('dist/car-explorer-360.html', 'w', encoding='utf-8').write(html)
os.remove('dist/car3d.min.js')
print(len(cars), 'cars,', len(brands), 'brands,', len(specs), 'with sourced specs,', len(videos), 'videos,', round(len(html.encode()) / 1e6, 2), 'MB')

shutil.copy('dist/car-explorer-360.html', 'app/index.html')
subprocess.run([sys.executable, '-I', 'tools/add_pwa.py', 'app', 'Car Explorer 360', 'Cars 360', '#d8432b', 'wheel', '#d8432b'], check=True)
shutil.make_archive('dist/car-explorer-360-app', 'zip', 'app')
