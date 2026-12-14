from pathlib import Path
from base64 import b64encode
import subprocess
subprocess.run(['cargo','build','--release','--target','wasm32-unknown-unknown'],check=True)
data=Path('target/wasm32-unknown-unknown/release/grove.wasm').read_bytes()
Path('dist/index.html').write_text(Path('index.in').read_text(encoding='utf8').replace('/*LESSON*/',Path('deep.js').read_text(encoding='utf8')+'\n'+Path('lesson.js').read_text(encoding='utf8')).replace('/*WORLD*/',Path('world.js').read_text(encoding='utf8')).replace('/*CONTINUITY*/',Path('continuity.js').read_text(encoding='utf8')).replace('WASM_DATA',b64encode(data).decode()),encoding='utf8')
