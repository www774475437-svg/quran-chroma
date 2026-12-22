#!/bin/bash
# يجهّز بيئة قياس القرّاء في محادثة جديدة:  bash tool/pipeline/setup.sh mq108 mq93 ...
# ينسخ الأدوات إلى /home/claude/work ويكتب قائمة القرّاء order3.txt ثم يشغّل الطابور والناشر.
set -e
HERE="$(cd "$(dirname "$0")" && pwd)"; REPO="$(cd "$HERE/../.." && pwd)"
mkdir -p /home/claude/work /home/claude/out
[ -e /home/claude/quran-chroma ] || ln -s "$REPO" /home/claude/quran-chroma
cp -n "$HERE"/* /home/claude/work/ 2>/dev/null || true
cd /home/claude/work; chmod +x *.sh
[ $# -gt 0 ] && echo "$@" > order3.txt
python3 -c "import sherpa_onnx,soundfile,onnxruntime,numpy" 2>/dev/null || pip install --break-system-packages -q sherpa-onnx soundfile onnxruntime numpy
cd /home/claude/quran-chroma; git config user.name www774475437-svg; git config user.email www774475437-svg@users.noreply.github.com
cd /home/claude/work; ./up.sh; echo ready: $(cat order3.txt | wc -w) reciters
