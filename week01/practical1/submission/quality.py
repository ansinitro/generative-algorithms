"""Shared rubric record validation and summaries; never claims to read meaning."""
import argparse
import csv
import json
from pathlib import Path

CRITERIA = ('factual_consistency', 'coherence', 'progression', 'language_quality')
KEY = ('prompt_id', 'system_id', 'variant', 'seed')


def read_jsonl(path):
    return [json.loads(x) for x in Path(path).read_text().splitlines() if x.strip()]


def key(row):
    return tuple(row[x] for x in KEY)


def expected(plan, selection, human=False):
    systems = [(x, 'baseline') for x in ['gru', 'tinystories', 'qwen', 'chosen']]
    systems.append((plan['improvement']['system_id'], 'improved'))
    names = selection['human_prompt_ids' if human else 'automatic_prompt_ids']
    return {(p, s, v, selection['seed']) for p in names for s, v in systems}


def validate_reviews(rows, requests, prompts, expected_keys, automatic=False):
    assert len(rows) == len(expected_keys) and {key(r) for r in rows} == expected_keys, 'Missing, duplicate or unexpected review keys'
    for row in rows:
        req = requests[key(row)]
        assert row['status'] in (['ok','generation_failed','evaluator_error'] if automatic else ['ok','generation_failed'])
        assert set(row['criteria']) == set(CRITERIA)
        assert (req['status'] != 'ok') == (row['status'] == 'generation_failed'), 'Generation failure status must be preserved'
        for c in CRITERIA:
            rating = row['criteria'][c]
            assert set(rating) == {'score','explanation','evidence'}
            score = rating['score']
            assert score is None or type(score) is int and score in (0,1,2)
            assert isinstance(rating['explanation'],str) and rating['explanation'].strip()
            assert isinstance(rating['evidence'],list)
            if row['status'] != 'ok': assert score is None
            for evidence in rating['evidence']:
                assert set(evidence) == {'source','quote'}
                source={'opening':prompts[row['prompt_id']]['prefix'], 'continuation':req['continuation']}[evidence['source']]
                assert isinstance(evidence['quote'],str) and evidence['quote'] and evidence['quote'] in source, 'Quotation does not match saved text'
    return True


def summarize(human, auto):
    h={key(r):r for r in human}
    result=[]
    for sid,variant in sorted({(r['system_id'],r['variant']) for r in auto}):
        selected=[r for r in auto if (r['system_id'],r['variant']) == (sid,variant)]
        for c in CRITERIA:
            scored=[r['criteria'][c]['score'] for r in selected if r['status']=='ok' and r['criteria'][c]['score'] is not None]
            pairs=[(r['criteria'][c]['score'],h[key(r)]['criteria'][c]['score']) for r in selected if key(r) in h and r['status']=='ok' and h[key(r)]['status']=='ok' and r['criteria'][c]['score'] is not None and h[key(r)]['criteria'][c]['score'] is not None]
            row={'system_id':sid,'variant':variant,'criterion':c,'selected':len(selected),
                 'generation_failed':sum(r['status']=='generation_failed' for r in selected),
                 'evaluator_errors':sum(r['status']=='evaluator_error' for r in selected),
                 'automatic_scored':len(scored),'automatic_unassessable':sum(r['status']=='ok' and r['criteria'][c]['score'] is None for r in selected),
                 'automatic_mean':sum(scored)/len(scored) if scored else None,
                 'human_selected':sum((r['system_id'],r['variant'])==(sid,variant) for r in human),
                 'paired':len(pairs),'exact_matches':sum(a==b for a,b in pairs),
                 'exact_agreement':sum(a==b for a,b in pairs)/len(pairs) if pairs else None,
                 'mean_absolute_difference':sum(abs(a-b) for a,b in pairs)/len(pairs) if pairs else None,
                 'automatic_pass_human_fail':sum(a==2 and b==0 for a,b in pairs),
                 'automatic_fail_human_pass':sum(a==0 and b==2 for a,b in pairs)}
            result.append(row)
    return result


def main():
    p=argparse.ArgumentParser(); p.add_argument('--human',required=True);p.add_argument('--automatic',required=True);p.add_argument('--output',required=True)
    a=p.parse_args(); rows=summarize(read_jsonl(a.human),read_jsonl(a.automatic))
    with Path(a.output).open('w',newline='') as f:
        w=csv.DictWriter(f,fieldnames=list(rows[0]));w.writeheader();w.writerows(rows)
    print(json.dumps({'summary_rows':len(rows)}))


if __name__=='__main__':main()
