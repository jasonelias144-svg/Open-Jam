"""Rebuild each browser retrieval with pinned Glion, without importing JS."""
from collections import Counter
from hashlib import sha256
import json
from pathlib import Path
import sys

root = Path(__file__).resolve().parent / 'glion'
for filename, digest in {
    'memory_engram.py': '9755c076ebf1a817ce38f1b0f70e51b1af4cd2b2bbd64757c0d2887dedb1d9ac',
    'subconscious_lake.py': '8134a98964a3acfac32bfe42676393d007cb909e01605e42a0712438242e3ec6'
}.items():
    assert sha256((root / 'inner_theater' / filename).read_bytes()).hexdigest() == digest
sys.path.insert(0, str(root))
from inner_theater.memory_engram import MemoryEngram
from inner_theater.subconscious_lake import SubconsciousMemoryLake


def run(memory, cues):
    lake = SubconsciousMemoryLake()
    for i, m in enumerate(memory):
        key = 'e%03d' % i
        lake.store_engram(MemoryEngram(key, 'music', tuple(m['cues']), salience=.9))
        if i and m['phrase'] == memory[i-1]['phrase']:
            lake.link_engrams('e%03d' % (i-1), key, weight=.35)
    lake.cast_query(' '.join(cues))
    ideas = lake.incubate(ticks=3, max_surface=5)
    return [dict(ids=[int(a[1:]) for a in v.source_engrams], tick=v.incubation_ticks) for v in ideas]


if __name__ == '__main__':
    counts = Counter()
    samples = json.loads(Path(sys.argv[1]).read_text())
    assert len(samples) == 7
    for step, row in enumerate(samples):
        assert len(row['queries']) == 96
        for probe in row['queries']:
            memory = row['memory'][probe['part']]
            results = run(memory, probe['cues'])
            assert results == probe['hits'], (step, probe, results)
            counts['queries'] += 1
            for r in results:
                counts['composite' if len(r['ids']) > 1 else 'direct'] += 1
    assert counts['queries'] == 672 and counts['composite'] and counts['direct']
    print('Glion recall verified against Python', dict(counts))
