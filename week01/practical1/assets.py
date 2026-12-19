"""Small public helper: the runner supplies absolute paths to prepared offline assets."""
import json
from pathlib import Path


def asset_path(models_dir, name):
    manifest = json.loads((Path(models_dir) / 'course_assets.json').read_text())
    entry = manifest[name]
    return Path(entry['path'])
