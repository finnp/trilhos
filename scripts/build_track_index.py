"""Validate offline track bundles and index their bounds and route marker positions."""

import json
from pathlib import Path
from tempfile import NamedTemporaryFile

TRACKS = Path(__file__).resolve().parents[1] / 'dist' / 'tracks'


def read_bundle(path):
    prefix = f'(window.ATLAS_TRACKS ??= {{}})["{path.stem}"] = '
    source = path.read_text().strip()
    if not source.startswith(prefix) or not source.endswith(';'):
        raise ValueError(f'Unrecognized track bundle: {path}')
    return json.loads(source[len(prefix):-1])


def atlas_trails():
    atlas = (TRACKS.parent / 'atlas-data.js').read_text().strip()
    data = json.loads(atlas.removeprefix('window.ATLAS = ').removesuffix(';'))
    return {f['properties']['id']: f['properties']['trails'] for f in data['features']}


def bundle_bounds(records, trails, municipality):
    matched = []
    for trail in trails:
        keys = (trail['code'], trail['code'] + ' | ' + trail['name'])
        if all(key in records for key in keys):
            raise ValueError(f'Two tracks for the same listing in {municipality}: {keys[1]}')
        matched.extend(key for key in keys if key in records)
    if set(matched) != set(records) or len(matched) != len(records):
        raise ValueError(f'Missing or ambiguous atlas listing in {municipality}')

    south, west, north, east = 90, 180, -90, -180
    for key, record in records.items():
        parts = record['parts']
        if not parts or any(len(part) < 2 for part in parts):
            raise ValueError(f'Empty or single-point track in {municipality}: {key}')
        for part in parts:
            for lat, lon in part:
                if not (36 < lat < 43 and -10 < lon < -5):
                    raise ValueError(f'Invalid mainland coordinates in {municipality}: {lat}, {lon}')
                south, west = min(south, lat), min(west, lon)
                north, east = max(north, lat), max(east, lon)
    if not records:
        raise ValueError(f'Empty track bundle: {municipality}')
    return [[south, west], [north, east]]


def write_script(path, content):
    with NamedTemporaryFile('w', dir=path.parent, delete=False, encoding='utf-8') as output:
        temporary = Path(output.name)
        try:
            output.write(content)
            output.close()
            temporary.chmod(0o644)
            temporary.replace(path)
        finally:
            temporary.unlink(missing_ok=True)


def write_index(index, points):
    data = json.dumps(index, sort_keys=True, separators=(',', ':'))
    markers = json.dumps(points, ensure_ascii=False, sort_keys=True, separators=(',', ':'))
    write_script(TRACKS / 'index.js', 'window.ATLAS_TRACK_INDEX = ' + data + ';\n'
                 + 'window.ATLAS_TRACK_POINTS = ' + markers + ';\n')


def build():
    places = atlas_trails()
    index = {}
    points = {}
    for path in sorted(TRACKS.glob('[0-9][0-9][0-9][0-9].js')):
        records = read_bundle(path)
        index[path.stem] = bundle_bounds(records, places[path.stem], path.stem)
        points[path.stem] = {key: record['parts'][0][0] for key, record in records.items()}
    write_index(index, points)


if __name__ == '__main__':
    build()
