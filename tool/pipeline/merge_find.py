# put a reciter's re-found surahs (find_<R>.log) in place of their first results in <R>.log, so the review list is right
import json,sys
R=sys.argv[1]; new=[ln for ln in open(f'find_{R}.log') if ln.startswith('{"s"') and '"ayat"' in ln]
S={json.loads(ln)['s'] for ln in new}; keep=[]
for ln in open(f'{R}.log'):
    try: d=json.loads(ln)
    except Exception: keep.append(ln); continue
    if isinstance(d,dict) and d.get('s') in S and 'ayat' in d: continue
    keep.append(ln)
open(f'{R}.log','w').writelines(keep+new); print('merged',sorted(S))
