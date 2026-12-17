#!/bin/bash
# يقيس القرّاء واحداً بعد واحد على أي خادم لينكس (لا يُشغَّل على GitHub). يكمل من حيث توقف إن أُعيد تشغيله.
#   pip install onnxruntime kaldi-native-fbank numpy ; apt install ffmpeg
#   JOBS=4 nohup bash tool/measure_queue.sh mq81 mq137 mq20 ... &
# الناتج في data/timings/<الرقم>، والتقارير في docs/timing/<الرقم>، والسجل في ~/wt-<الرقم>.log
cd "$(dirname "$0")/.." || exit 1
export WT_RESUME=1 WT_THREADS=1
for r in "$@"; do
  export r
  for round in 1 2; do
    python3 -c 'import json,os
n={s:os.path.getsize(f"web/quran/{s}.json") for s in range(1,115)}
print(*sorted(n,key=lambda s:-n[s]),sep="\n")' | xargs -P "${JOBS:-$(nproc)}" -n 1 sh -c 'python3 tool/word_timing.py "$r" "$0" >> "$HOME/wt-$r.log" 2>> "$HOME/wt-$r.err"'
  done
  python3 tool/fix_edges.py "$r" >> "$HOME/wt-$r.log" 2>&1
  python3 tool/pack_timing.py "$r" >> "$HOME/wt-$r.log" 2>&1
  echo "done $r" >> "$HOME/wt-$r.log"
done
