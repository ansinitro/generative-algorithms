"""Create empty human-review records. Does not write ratings for the reader."""
import json
from pathlib import Path
from quality import CRITERIA,KEY,expected,key,read_jsonl

root=Path(__file__).resolve().parent
plan=json.loads((root/'experiment_plan.json').read_text());selection=json.loads((root/'evaluation/selection.json').read_text())
requests={key(r):r for r in read_jsonl(root/'results/requests.jsonl')}
target=root/'results/human_review.jsonl'
if target.exists():raise SystemExit('Review already exists. Preserve your original ratings; create a separate revision if needed.')
rows=[]
for k in sorted(expected(plan,selection,True)):
    r=requests[k];rows.append({**{x:r[x] for x in KEY},'status':'ok' if r['status']=='ok' else 'generation_failed',
        'criteria':{c:{'score':None,'explanation':'','evidence':[]} for c in CRITERIA},'error':r.get('error')})
target.write_text(''.join(json.dumps(r)+'\n' for r in rows))
print('Created 15 empty review records. Read the opening and continuation and complete your own ratings.')
