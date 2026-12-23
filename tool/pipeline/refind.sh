#!/bin/bash
# find the verses of some surahs of a reciter again from the voice, then repair and let him publish:  refind.sh R S...
R=$1; shift; W=/home/claude/work; cd $W
for s in "$@"; do WT_THREADS=1 python3 -u $W/mqfind.py $R $s >> $W/find_$R.log 2>&1 || echo "{\"fail\": $s}" >> $W/find_$R.log; done
python3 merge_find.py $R >> $W/$R.post 2>&1
cd /home/claude/quran-chroma; export WT_THREADS=1
timeout 5400 python3 tool/fix_edges.py $R >> $W/$R.post 2>&1; timeout 5400 python3 tool/confirm_repeats.py $R >> $W/$R.post 2>&1
echo refind-done >> $W/$R.post; touch $W/$R.refound
