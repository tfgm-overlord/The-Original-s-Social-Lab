"""Recreate one historical browser checkpoint locally, without network access."""
import base64
import hashlib
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent
VERSIONS = json.loads((ROOT / 'versions.json').read_text())


def restore(key):
    spec = VERSIONS[key]
    files = {}
    for i in range(1, int(key[1:]) + 1):
        layer = ROOT / 'history' / (key[0] + str(i))
        for path in layer.rglob('*'):
            if path.is_file():
                files[path.relative_to(layer).as_posix()] = path.read_bytes()
    if key.startswith('G'):
        text = lambda name: files.get(name, b'').decode()
        html = text('index.in')
        lessons = '\n'.join(text(f) for f in ('deep.js', 'lesson.js') if f in files)
        for marker, body in [('LESSON', lessons), ('WORLD', text('world.js')),
                             ('CONTINUITY', text('continuity.js'))]:
            html = html.replace('/*' + marker + '*/', body)
        html = html.replace('WASM_DATA', (ROOT / spec['module']).read_text())
        files['dist/index.html'] = html.encode()
    elif 'module' in spec:
        files['dist/grove.wasm'] = base64.b64decode((ROOT / spec['module']).read_bytes())
    out = ROOT / 'restored' / key
    for name, expected in spec['sha256'].items():
        if hashlib.sha256(files[name]).hexdigest() != expected:
            raise ValueError(f'{key} failed verification for {name}')
    for name in spec['sha256']:
        path = out / name
        if path.exists() and path.read_bytes() != files[name]:
            raise FileExistsError(f'Keep your edits. Move {out} aside before restoring.')
    for name in spec['sha256']:
        path = out / name
        if not path.exists():
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_bytes(files[name])
    print(f'{key} verified. Open {out / "dist"} via a local web server.')


if __name__ == '__main__':
    choice = sys.argv[1].upper() if len(sys.argv) == 2 else ''
    if choice == 'ALL':
        for key in VERSIONS:
            restore(key)
    elif choice in VERSIONS:
        restore(choice)
    else:
        sys.exit('Run python restore.py with one of ' + ', '.join(VERSIONS) + ' or ALL')
