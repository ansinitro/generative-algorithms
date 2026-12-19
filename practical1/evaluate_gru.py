"""Common measurement, independent of students' training-window choices."""
import argparse
import hashlib
import importlib
import json
from pathlib import Path
import sys


def measure(model, rows, vocab, encode, window=96):
    import torch
    import torch.nn.functional as F
    windows=[]
    for row in rows:
        ids=encode(row['text'],vocab,add_boundaries=True)
        windows.extend((ids[s:s+window],ids[s+1:s+window+1]) for s in range(0,len(ids)-1,window))
    total=0.;tokens=0;pad=vocab['special_ids']['pad'];model.eval()
    with torch.inference_mode():
        for start in range(0,len(windows),16):
            batch=windows[start:start+16];length=max(len(x) for x,y in batch)
            x=torch.full((len(batch),length),pad,dtype=torch.long);y=torch.full_like(x,pad)
            for i,(a,b) in enumerate(batch):x[i,:len(a)]=torch.tensor(a);y[i,:len(b)]=torch.tensor(b)
            logits,_=model(x)
            total+=float(F.cross_entropy(logits.flatten(0,1),y.flatten(),ignore_index=pad,reduction='sum'))
            tokens+=int((y!=pad).sum())
    if not tokens:raise ValueError('No target tokens')
    return {'nll':total/tokens,'target_tokens':tokens}


def main():
    p=argparse.ArgumentParser();p.add_argument('--submission-dir',default='.');p.add_argument('--data-dir',default='data');p.add_argument('--output',required=True)
    a=p.parse_args();root=Path(a.submission_dir).resolve();data=Path(a.data_dir).resolve();sys.path.insert(0,str(root))
    import torch
    torch.set_num_threads(4)
    from tokenizer import encode
    model=importlib.import_module('solution').load_gru(str(root/'artifacts'))
    vocab=json.loads((data/'vocab.json').read_text());digest=hashlib.sha256((root/'artifacts/model.pt').read_bytes()).hexdigest()
    result={}
    for split in ['validation','test']:
        rows=[json.loads(s) for s in (data/(split+'.jsonl')).read_text().splitlines() if s.strip()]
        result[split]={**measure(model,rows,vocab,encode),'checkpoint_sha256':digest}
    probe=[json.loads(s) for s in (data/'validation.jsonl').read_text().splitlines()[:5]]
    result['probe']={**measure(model,probe,vocab,encode),'checkpoint_sha256':digest}
    Path(a.output).parent.mkdir(parents=True,exist_ok=True);Path(a.output).write_text(json.dumps(result,indent=2)+'\n');print(json.dumps(result))


if __name__=='__main__':main()
