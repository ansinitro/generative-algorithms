"""Run student-selected numerical, statistical, neural or LLM quality evaluator."""
import argparse
import hashlib
import importlib
import json
from pathlib import Path
import time
from quality import CRITERIA, KEY, expected, key, read_jsonl, validate_reviews


def main():
    p=argparse.ArgumentParser();p.add_argument('--submission-dir',default='.');p.add_argument('--models-dir',default='models')
    a=p.parse_args();root=Path(a.submission_dir).resolve()
    import sys
    sys.path.insert(0,str(root))
    plan=json.loads((root/'experiment_plan.json').read_text());selection=json.loads((root/'evaluation/selection.json').read_text())
    requests={key(r):r for r in read_jsonl(root/'results/requests.jsonl')}
    prompts={r['id']:r for r in read_jsonl(root/'data/evaluation_prompts.jsonl')}
    human=read_jsonl(root/'results/human_review.jsonl')
    validate_reviews(human,requests,prompts,expected(plan,selection,True))
    profile=json.loads((root/'evaluation/evaluator_profile.json').read_text())
    rubric=(root/'evaluation/rubric.md').read_text()
    evaluator=importlib.import_module('evaluator_solution').load_evaluator(profile,str(Path(a.models_dir).resolve()))
    output=[];traces=[]
    hashes={name:hashlib.sha256((root/name).read_bytes()).hexdigest() for name in ['evaluation/evaluator_profile.json','evaluation/rubric.md','results/human_review.jsonl','results/requests.jsonl']}
    for k in sorted(expected(plan,selection)):
        req=requests[k];row={x:req[x] for x in KEY};start=time.perf_counter();value={}
        if req['status']!='ok':
            row.update(status='generation_failed',criteria={c:{'score':None,'explanation':'Generation failed.','evidence':[]} for c in CRITERIA},error=req.get('error'))
            raw=None;metadata={}
        else:
            try:
                value=evaluator.evaluate(prompts[req['prompt_id']]['prefix'],req['continuation'],rubric)
                row.update(status='ok',criteria=value['criteria'],error=None)
                validate_reviews([row],requests,prompts,{k},True)
                raw=value.get('raw_response');metadata=value.get('metadata',{})
            except Exception as exc:
                row.update(status='evaluator_error',criteria={c:{'score':None,'explanation':'Evaluation failed.','evidence':[]} for c in CRITERIA},error=f'{type(exc).__name__}: {exc}')
                raw=locals().get('value',{}).get('raw_response');metadata={}
        output.append(row);traces.append({**{x:req[x] for x in KEY},'elapsed_seconds':time.perf_counter()-start,'raw_response':raw,'metadata':metadata,'error':row['error'],'source_hashes':hashes})
    for name,rows in [('automatic_review.jsonl',output),('evaluator_trace.jsonl',traces)]:
        (root/'results'/name).write_text(''.join(json.dumps(r,ensure_ascii=False)+'\n' for r in rows))
    print(json.dumps({'selected':len(output),'errors':sum(r['status']=='evaluator_error' for r in output)}))


if __name__=='__main__':main()
