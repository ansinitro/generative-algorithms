import argparse
from collections import defaultdict
import csv
import json
from pathlib import Path
from word_metrics import metric_words


def calculate(requests,prompts):
    result=defaultdict(list)
    for r in requests:
        if r['status']!='ok':continue
        w=metric_words(r['continuation']);p=metric_words(prompts[r['prompt_id']]['prefix'])
        grams=list(zip(w,w[1:],w[2:]));source=set(zip(p,p[1:],p[2:]))
        result[(r['system_id'],r['variant'])].append(sum(g in source for g in grams)/len(grams) if grams else 0.)
    keys=sorted({(r['system_id'],r['variant']) for r in requests})
    return [{'system_id':s,'variant':v,'successful':len(result[(s,v)]),'mean_opening_trigram_copy':sum(result[(s,v)])/len(result[(s,v)]) if result[(s,v)] else None} for s,v in keys]


def main():
    p=argparse.ArgumentParser();p.add_argument('--requests',required=True);p.add_argument('--prompts',required=True);p.add_argument('--output',required=True);a=p.parse_args()
    requests=[json.loads(x) for x in Path(a.requests).read_text().splitlines() if x.strip()];prompts={r['id']:r for r in map(json.loads,Path(a.prompts).read_text().splitlines())}
    rows=calculate(requests,prompts)
    with Path(a.output).open('w',newline='') as f:
        w=csv.DictWriter(f,fieldnames=list(rows[0]));w.writeheader();w.writerows(rows)


if __name__=='__main__':main()
