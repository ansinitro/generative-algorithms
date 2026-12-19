"""CPU measurement runner; no model architecture or sampling recipe is supplied."""
import argparse
import csv
import json
import os
from pathlib import Path
import platform
import resource
import signal
import subprocess
import sys
import time


def read(path):return [json.loads(x) for x in Path(path).read_text().splitlines() if x.strip()]
def peak():return resource.getrusage(resource.RUSAGE_SELF).ru_maxrss/(1024**2 if sys.platform=='darwin' else 1024)
def alarm(signum,frame):raise TimeoutError('Request exceeded its time budget')


def worker(a):
    root=Path(__file__).resolve().parent
    import torch
    torch.set_num_threads(4);torch.set_num_interop_threads(1)
    from solution import load_system
    plan=json.loads(Path(a.plan).read_text());limits={'max_words':80,'max_new_tokens':256,'timeout_seconds':30}
    prompts=read(a.prompts);seeds=[17] if a.phase=='development' else [17,29,43]
    signal.signal(signal.SIGALRM,alarm)
    start=time.perf_counter();system=None;load_error=None;warm=0.
    try:
        signal.setitimer(signal.ITIMER_REAL,120)
        system=load_system(a.system,a.variant,str(root/'artifacts'),a.models_dir)
        load=time.perf_counter()-start;begin=time.perf_counter()
        signal.setitimer(signal.ITIMER_REAL,30)
        system.generate(read(root/'data/development_prompts.jsonl')[0]['prefix'],11,limits)
        warm=time.perf_counter()-begin
    except Exception as exc:load_error=f'{type(exc).__name__}: {exc}';load=time.perf_counter()-start
    finally:signal.setitimer(signal.ITIMER_REAL,0)
    rows=[]
    for prompt in prompts:
        for seed in seeds:
            start=time.perf_counter()
            try:
                if load_error:raise RuntimeError(load_error)
                signal.setitimer(signal.ITIMER_REAL,30)
                result=system.generate(prompt['prefix'],seed,limits)
                result.setdefault('status','ok');result.setdefault('error',None)
                if len(result['continuation'].split())>80 or result['generated_native_tokens']>256:raise ValueError('Output exceeds the published caps')
            except Exception as exc:
                status='timeout' if isinstance(exc,TimeoutError) else 'error'
                result={'status':status,'continuation':'','raw_output':'','stop_reason':status,'generated_native_tokens':None,'attempts':[],'error':f'{type(exc).__name__}: {exc}'}
            finally:signal.setitimer(signal.ITIMER_REAL,0)
            elapsed=time.perf_counter()-start
            if peak()>8192:result.update(status='memory_limit',stop_reason='memory_limit',error='Measured process RSS exceeded 8 GiB')
            row={'prompt_id':prompt['id'],'group':prompt['group'],'pair_id':prompt['pair_id'],'system_id':a.system,'variant':a.variant,'seed':seed,**result,'latency_seconds':elapsed if not load_error else None,'peak_rss_mib':peak()}
            rows.append(row)
            print(json.dumps({'system':a.system,'variant':a.variant,'prompt':prompt['id'],'seed':seed,'status':row['status']}),flush=True)
    original=next((r for r in rows if r['status']=='ok'),None)
    reproduction={'system_id':a.system,'variant':a.variant,'error':load_error or 'No successful request'}
    if original is not None:
        p=next(x for x in prompts if x['id']==original['prompt_id']);signal.setitimer(signal.ITIMER_REAL,30)
        try:
            repeated=system.generate(p['prefix'],original['seed'],limits)
            reproduction={k:original[k] for k in ['system_id','variant','prompt_id','seed']}
            reproduction.update(continuation=repeated['continuation'],stop_reason=repeated['stop_reason'],exact_text_match=repeated['continuation']==original['continuation'],same_stop=repeated['stop_reason']==original['stop_reason'],error=None)
        except Exception as exc:reproduction.update(error=f'{type(exc).__name__}: {exc}')
        finally:signal.setitimer(signal.ITIMER_REAL,0)
    out=Path(a.output_dir);out.mkdir(parents=True,exist_ok=True);ident=a.system+'_'+a.variant
    (out/(ident+'.jsonl')).write_text(''.join(json.dumps(r,ensure_ascii=False)+'\n' for r in rows))
    (out/(ident+'_meta.json')).write_text(json.dumps({'loading':{'system_id':a.system,'variant':a.variant,'load_seconds':load,'warmup_seconds':warm,'peak_rss_mib':peak(),'error':load_error},'reproduction':reproduction},indent=2))


def main():
    p=argparse.ArgumentParser();p.add_argument('--plan',required=True);p.add_argument('--prompts',required=True);p.add_argument('--models-dir',required=True);p.add_argument('--output-dir',required=True);p.add_argument('--phase',choices=['development','final'],default='final');p.add_argument('--worker',action='store_true');p.add_argument('--system');p.add_argument('--variant',default='baseline');a=p.parse_args()
    if a.worker:return worker(a)
    plan=json.loads(Path(a.plan).read_text());runs=[(s,'baseline') for s in ['gru','tinystories','qwen','chosen']]+[(plan['improvement']['system_id'],'improved')]
    out=Path(a.output_dir).resolve();out.mkdir(parents=True,exist_ok=True);parts=out/(a.phase+'_runs');parts.mkdir(exist_ok=True)
    for s,v in runs:
        subprocess.run([sys.executable,str(Path(__file__).resolve()),'--worker','--system',s,'--variant',v,'--plan',str(Path(a.plan).resolve()),'--prompts',str(Path(a.prompts).resolve()),'--models-dir',str(Path(a.models_dir).resolve()),'--output-dir',str(parts),'--phase',a.phase],check=True,timeout=2800,env=dict(os.environ,CUDA_VISIBLE_DEVICES='',HF_HUB_OFFLINE='1',TRANSFORMERS_OFFLINE='1'))
    rows=[];metadata=[]
    for s,v in runs:rows.extend(read(parts/(s+'_'+v+'.jsonl')));metadata.append(json.loads((parts/(s+'_'+v+'_meta.json')).read_text()))
    (out/('requests.jsonl' if a.phase=='final' else 'development.jsonl')).write_text(''.join(json.dumps(r,ensure_ascii=False)+'\n' for r in rows))
    if a.phase=='final':
        with (out/'loading.csv').open('w',newline='') as f:
            w=csv.DictWriter(f,fieldnames=list(metadata[0]['loading']));w.writeheader();w.writerows(x['loading'] for x in metadata)
        (out/'reproduction.jsonl').write_text(''.join(json.dumps(x['reproduction'])+'\n' for x in metadata))
    print(json.dumps({'requests':len(rows),'platform':platform.platform()}))


if __name__=='__main__':main()
