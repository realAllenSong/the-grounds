"""Checks campus/looks.json before it goes to the page: python3 campus/check_looks.py. With --wanted, writes docs/WANTED.md."""
import json, os, re, sys
R = os.path.dirname(os.path.abspath(__file__)) + '/../'
E = json.load(open(R + 'campus/looks.json')); bad = []
ONE = {'wall': 'redbrick brownbrick concrete glass whitepaint stone metal', 'trim': 'white cream limestone concrete darkmetal none', 'roof': 'flat hip gable', 'confidence': 'high medium low'}
WIN = {'kind': 'sash punched ribbon curtain slot arch none', 'lintel': 'none stone flatarch', 'frame': 'white dark'}
DOOR = 'plain portico canopy loggia glassbox arch pediment'
def one(n, key, v, allowed):
    if v is not None and v not in allowed.split(): bad.append(f'{n}: {key} is "{v}", expected one of: {allowed}')
seen = set()
for e in E:
    n = e.get('name') or '(no name)'
    if n in seen: bad.append(f'{n}: listed twice')
    seen.add(n)
    for k, a in ONE.items():
        if k not in e: bad.append(f'{n}: {k} is missing')
        else: one(n, k, e[k], a)
    for k in ('wallHex', 'roofHex'):
        if e.get(k) and not re.fullmatch(r'#[0-9a-fA-F]{6}', e[k]): bad.append(f'{n}: {k} should look like #a2583f')
    if not isinstance(e.get('floors'), int) or not 1 <= e['floors'] <= 20: bad.append(f'{n}: floors should be a whole number')
    for part in ('windows', 'ground', 'top'):
        w = e.get(part)
        if w:
            for k, a in WIN.items(): one(n, f'{part}.{k}', w.get(k), a)
    for d in e.get('entrances') or []: one(n, 'entrances.type', d.get('type'), DOOR)
    for s in e.get('sources') or []:
        if not s.startswith('http'): bad.append(f'{n}: a source should be a link')
print(len(E), 'entries,', len(bad), 'problems'); print('\n'.join(bad))
if '--wanted' in sys.argv:
    row = lambda e: f"| {e['name']} | {e.get('unseen') or ''} |"
    none = [e for e in E if not e.get('photosSeen')]; some = [e for e in E if e.get('photosSeen') and e['confidence'] != 'high']
    os.makedirs(R + 'docs', exist_ok=True)
    open(R + 'docs/WANTED.md', 'w').write('# Buildings that need a look\n\nWalk past one of these with a phone, then fix its line in [`campus/looks.json`](../campus/looks.json) or open an issue with what you saw. Made by `python3 campus/check_looks.py --wanted`.\n\n'
        f'## No usable photograph yet ({len(none)})\n\nThese are guesses from the outline and the height.\n\n| Building | What is missing |\n|---|---|\n' + '\n'.join(map(row, none)) + f'\n\n## Only partly seen ({len(some)})\n\n| Building | What is missing |\n|---|---|\n' + '\n'.join(map(row, some)) + '\n')
sys.exit(bool(bad))
