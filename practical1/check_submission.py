"""Run the published R4 checker locally, including actual model/evaluator execution."""
import argparse
import json
from pathlib import Path
import subprocess
import sys


def main():
    p = argparse.ArgumentParser()
    p.add_argument('--submission-dir', default='.'); p.add_argument('--output-dir', default='check_results')
    p.add_argument('--model-cache'); p.add_argument('--judge-checkpoint'); p.add_argument('--offline', action='store_true')
    p.add_argument('--dependency-site', action='append', default=[])
    p.add_argument('--saved-only', action='store_true')
    a = p.parse_args()
    here = Path(__file__).resolve().parent / '_course_check'
    out = Path(a.output_dir).resolve(); out.mkdir(parents=True, exist_ok=True)
    command = [sys.executable, '-I', str(here / 'worker.py'), str(Path(a.submission_dir).resolve()), str(here / 'data'), str(out / 'checks.json')]
    if a.dependency_site:
        for site in a.dependency_site:
            command += ['--dependency-site', str(Path(site).resolve())]
    else:
        command += ['--use-current-environment']
    for flag in ['model_cache', 'judge_checkpoint']:
        if getattr(a, flag):
            command += ['--'+flag.replace('_', '-'), str(Path(getattr(a, flag)).resolve())]
    if a.offline:
        command += ['--offline']
    if a.saved_only:
        command += ['--saved-only']
    subprocess.run(command, check=True, timeout=3500)
    payload = json.loads((out / 'checks.json').read_text())
    passed = sum(r['status'] == 'PASS' for r in payload['checks'])
    print(f'{passed}/{len(payload["checks"])} checks passed. Full execution complete: {payload["full_execution_complete"]}')
    for row in payload['checks']:
        if row['status'] != 'PASS':
            print(row['id'], row['status'], row['message'])
    raise SystemExit(0 if payload['full_execution_complete'] else 1)


if __name__ == '__main__':
    main()
