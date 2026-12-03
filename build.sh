#!/bin/sh
set -eu
cd "$(dirname "$0")"
python3 - <<'PY'
import pathlib, zipfile
base = pathlib.Path('plugin')
out = pathlib.Path('releases') / 'plugin.com.xiaomi.mimo_tts.potext'
with zipfile.ZipFile(out, 'w', zipfile.ZIP_DEFLATED) as z:
    for name in ('main.js', 'info.json', 'mimo.svg'):
        z.write(base / name, name)
print('built:', out, out.stat().st_size, 'bytes')
print('entries:', zipfile.ZipFile(out).namelist())
PY
