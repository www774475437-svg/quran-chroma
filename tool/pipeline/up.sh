#!/bin/bash
# starts the queue and the publisher if a restart ended them
cd /home/claude/work
pgrep -f work/queue3.sh >/dev/null || { setsid nohup /home/claude/work/queue3.sh >/dev/null 2>&1 & echo queue started; }
pgrep -f work/publisher3.sh >/dev/null || { setsid nohup /home/claude/work/publisher3.sh >/dev/null 2>&1 & echo publisher started; }
# the repeat-check audio of a released reciter is no longer needed
for d in ~/.cache/word-timing/rep/mq*; do [ -e "$d" ] && [ -e /home/claude/work/$(basename $d).released ] && rm -rf "$d"; done; true
