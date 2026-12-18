#!/bin/bash
# measures and publishes reciters one after another, each fully before the next:
#   tool/batch/go.sh mq1 "إبراهيم الأخضر" mq3 "إبراهيم العسيري" ...
# setup once: cp -r /home/claude/quran-chroma/tool/batch /home/claude/work ; mkdir -p /home/claude/out
# safe to run again after a stop: finished surahs and reciters are skipped
cd /home/claude/quran-chroma
while [ $# -ge 2 ]; do r=$1; name=$2; shift 2
  [ -e /home/claude/work/$r.released ] && continue
  if [ ! -e /home/claude/work/$r.ready ]; then
    /home/claude/work/run.sh $r; /home/claude/work/run.sh $r
    for f in $(grep -o '"fail": [0-9]*' /home/claude/work/$r.log | grep -o '[0-9]*' | sort -u); do
      [ -e data/timings/$r/$f.json ] || { WT_THREADS=1 python3 /home/claude/work/fix_src.py $r $f >> /home/claude/work/$r.post 2>&1; WT_RESUME=1 WT_THREADS=1 python3 tool/word_timing.py $r $f >> /home/claude/work/$r.log 2>> /home/claude/work/$r.err; }
    done
    export WT_THREADS=2
    python3 tool/fix_edges.py $r > /home/claude/work/$r.post 2>&1
    python3 tool/confirm_repeats.py $r >> /home/claude/work/$r.post 2>&1
    touch /home/claude/work/$r.ready
  fi
  rm -f /home/claude/work/$r.failed
  (cd /home/claude/work && python3 release.py $r "$name" > $r.rel 2>&1)
  tail -1 /home/claude/work/$r.rel
done
