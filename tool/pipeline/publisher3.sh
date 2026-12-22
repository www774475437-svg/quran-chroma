#!/bin/bash
# publishes each reciter of order3.txt as soon as his measuring is ready
W=/home/claude/work
while true; do while IFS=$'\t' read r n; do
  [ -e $W/$r.ready ] && [ ! -e $W/$r.released ] && [ ! -e $W/$r.failed ] || continue
  python3 $W/release.py $r "$n" > $W/$r.rel 2>&1
done < $W/names3.txt; sleep 20; done
