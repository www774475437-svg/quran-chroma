#!/bin/bash
# two workers, longest surahs shared out, each writes only its own files
cd /home/claude/quran-chroma; export WT_RESUME=1 WT_THREADS=1 R=$1
case "$R" in mq90001|mq74) export WT_ONE=1;; esac
python3 - <<'P' | xargs -P 2 -n 1 sh -c 'python3 tool/word_timing.py $R $0 >> /home/claude/work/$R.log 2>> /home/claude/work/$R.err || echo "{\"fail\": $0}" >> /home/claude/work/$R.log'
import json
n={s:len(json.dumps(json.load(open(f'web/quran/{s}.json')),ensure_ascii=False)) for s in range(1,115)}
for s in sorted(n,key=lambda s:-n[s]): print(s)
P
echo finished >> /home/claude/work/$R.log
