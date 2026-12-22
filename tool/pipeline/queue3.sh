#!/bin/bash
# the rest of the reciters, the famous first (order3.txt); each: measure, re-find wrong surahs from the voice, repair edges, confirm repeats, ready
cd /home/claude/quran-chroma
while pgrep -f 'work/run.sh|tool/fix_edges.py|tool/confirm_repeats.py|work/mqfind.py' >/dev/null; do sleep 30; done
W=/home/claude/work
for r in $(cat $W/order3.txt); do
  [ -e $W/$r.ready ] && continue
  $W/run.sh $r; $W/run.sh $r
  # surahs whose MP3Quran verse times are missing or wrong: find their verses in the recording itself
  B=$(python3 $W/check_bad.py $r)
  if [ -n "$B" ]; then
    for f in $B; do WT_THREADS=2 python3 -u $W/mqfind.py $r $f >> $W/find_$r.log 2>&1 || echo "{\"fail\": $f}" >> $W/find_$r.log; done
    (cd $W && python3 merge_find.py $r >> $W/$r.post 2>&1)
  fi
  export WT_THREADS=2
  timeout 3600 python3 tool/fix_edges.py $r >> $W/$r.post 2>&1
  timeout 3600 python3 tool/confirm_repeats.py $r >> $W/$r.post 2>&1
  for k in badlimit:300 ovlimit:20 rvlimit:800; do [ -e $W/$r.${k%%:*} ] || echo ${k#*:} > $W/$r.${k%%:*}; done
  touch $W/$r.ready
done
