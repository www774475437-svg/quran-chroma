#!/bin/bash
# starts the queue and the publisher if a restart ended them
cd /home/claude/work
pgrep -f work/queue3.sh >/dev/null || { setsid nohup /home/claude/work/queue3.sh >/dev/null 2>&1 & echo queue started; }
pgrep -f work/publisher3.sh >/dev/null || { setsid nohup /home/claude/work/publisher3.sh >/dev/null 2>&1 & echo publisher started; }
