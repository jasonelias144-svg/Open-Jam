"""Group the DCML chorales by tune, from their soprano melodies alone.

Usage: python3 -I -B tunes.py DCML_DIR CANDIDATES_CSV OUT_JSON

DCML_DIR is a checkout of DCMLab/bach_chorales at the pinned commit
(README.md). Only the standard library is used.

A melody is the soprano's pitch sequence, sampled every sixteenth in
written order, with repeated pitches merged. Two melodies are compared by
the edit distance between their interval sequences (so transposition does
not matter), divided by the longer length. For each candidate the output
lists every DCML piece within FAMILY, nearest first, and every piece with
the same title within NEAR, so a reader can judge the near misses: a tune
can carry another text, and one text can be sung to a variant of a tune.
"""
import csv
import json
import sys
from fractions import Fraction
from pathlib import Path

FAMILY = 0.30
NEAR = 0.40
STEP = Fraction(1, 4)


def soprano(tsv):
    """Pitch sequence of staff 1, voice 1, one sample per sixteenth, repeats merged."""
    grid = {}
    with open(tsv, newline="", encoding="utf-8") as f:
        for r in csv.DictReader(f, delimiter="\t"):
            # Notes in a first ending have no quarterbeats; they are left out,
            # as the comparison leaves them out.
            if (r["staff"], r["voice"]) != ("1", "1") or not r["quarterbeats"]:
                continue
            on, dur = Fraction(r["quarterbeats"]), Fraction(r["duration_qb"])
            i0, i1 = on / STEP, (on + dur) / STEP
            i = int(i0) if i0 == int(i0) else int(i0) + 1
            while i < i1:
                grid[i] = max(grid.get(i, 0), int(r["midi"]))
                i += 1
    seq = []
    for k in sorted(grid):
        if not seq or seq[-1] != grid[k]:
            seq.append(grid[k])
    return seq


def intervals(seq):
    return [b - a for a, b in zip(seq, seq[1:])]


def lev(a, b):
    prev = list(range(len(b) + 1))
    for i, x in enumerate(a, 1):
        cur = [i]
        for j, y in enumerate(b, 1):
            cur.append(min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (x != y)))
        prev = cur
    return prev[-1]


def dist(a, b):
    return lev(a, b) / max(len(a), len(b)) if a and b else 1.0


def title(piece):
    return piece[4:].lower().replace("dank ", "danke ").replace("befiel ", "befiehl ")


def main():
    d, cand_csv, out = Path(sys.argv[1]), sys.argv[2], sys.argv[3]
    pieces = sorted(p.name[:-len(".notes.tsv")] for p in (d / "notes").glob("*.notes.tsv"))
    mel = {p: intervals(soprano(d / "notes" / (p + ".notes.tsv"))) for p in pieces}
    cands = [c["dcml_piece"] for c in csv.DictReader(open(cand_csv, newline="", encoding="utf-8"))]
    result = {"family_threshold": FAMILY, "near_threshold": NEAR, "pieces": len(pieces), "candidates": {}}
    for c in cands:
        near = sorted((round(dist(mel[c], mel[p]), 3), p) for p in pieces if p != c)
        fam = [{"piece": p, "distance": x} for x, p in near if x <= FAMILY]
        same_title = [{"piece": p, "distance": x} for x, p in near
                      if FAMILY < x <= NEAR and title(p) == title(c)]
        result["candidates"][c] = {"family": fam, "same_title_near": same_title,
                                   "nearest_outside": [{"piece": p, "distance": x} for x, p in near if x > FAMILY][:2]}
        print(f"{c[:38]:38s} family: {', '.join(x['piece'][:3] + '(' + str(x['distance']) + ')' for x in fam) or '-'}"
              f" | same title, near: {', '.join(x['piece'][:3] + '(' + str(x['distance']) + ')' for x in same_title) or '-'}")
    Path(out).write_text(json.dumps(result, indent=1, ensure_ascii=False) + "\n", encoding="utf-8")


if __name__ == "__main__":
    main()
