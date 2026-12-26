"""Compare DCML's Bach chorale note tables with music21's corpus encodings.

Usage: python3 -I -B compare.py DCML_DIR CANDIDATES_CSV OUT_JSON

DCML_DIR is a checkout of DCMLab/bach_chorales at the pinned commit; music21
is the pinned version in requirements.txt (README.md). For each candidate in
docs/chorale-candidates.csv it:

- checks the SHA-256 of the DCML notes and measures tables against the CSV;
- reads music21's encoding of the candidate's BWV number and transposes it to
  DCML's pitch level (the most common soprano difference);
- samples the sounding MIDI pitches of each voice at every sixteenth, in
  written order, from both, and counts the sixteenths where they are the
  same; groups the rest by voice and measure, with a rough kind for each;
- compares the attacks: where each voice strikes a note (a tie's
  continuation is not an attack), with its pitch. Sounding pitch alone can't
  tell a tie from a repeated note, so this catches what it misses;
- records what the sampling would hide: notes with no length (grace
  notes), notes that don't start and end on the sixteenth grid, more than
  one pitch at once in a voice, and first and second endings (voltas) in
  music21's encoding.

Voices: DCML staff 1 voice 1 = soprano, staff 1 voice 2 = alto, staff 2
voice 1 = tenor, staff 2 voice 2 = bass; music21's first four parts in score
order. The TSV is parsed as text and the MusicXML by music21's parser;
nothing from the downloaded data is run.

The output keeps counts and the pitches at each disagreement only, not the
encodings themselves.
"""
import csv
import hashlib
import json
import sys
from collections import Counter
from fractions import Fraction
from pathlib import Path

from music21 import corpus
from music21.corpus import chorales

VOICES = ["S", "A", "T", "B"]
DCML_VOICE = {("1", "1"): "S", ("1", "2"): "A", ("2", "1"): "T", ("2", "2"): "B"}
STEP = Fraction(1, 4)  # a sixteenth, in quarters


def sha256(p):
    return hashlib.sha256(Path(p).read_bytes()).hexdigest()


def dcml_events(tsv):
    """(voice, onset, duration, midi, measure number) for each note, in quarters."""
    out = []
    with open(tsv, newline="", encoding="utf-8") as f:
        for r in csv.DictReader(f, delimiter="\t"):
            # A note in a first ending has no quarterbeats (DCML counts only the
            # last ending); it is left out, and counted in the output.
            if not r["quarterbeats"]:
                out.append(("skipped", None, None, None, r["mn"], False))
                continue
            v = DCML_VOICE.get((r["staff"], r["voice"]), "?%s/%s" % (r["staff"], r["voice"]))
            attack = r["tied"] not in ("0", "-1")  # 1 starts a tie; 0 and -1 continue one
            out.append((v, Fraction(r["quarterbeats"]), Fraction(r["duration_qb"]), int(r["midi"]), r["mn"], attack))
    return out


def m21_events(bwv):
    s = corpus.parse("bach/bwv" + bwv)
    parts = list(s.parts)
    out = []
    for v, p in zip(VOICES, parts[:4]):
        for n in p.flatten().notes:
            pitches = [x.midi for x in n.pitches] if n.isChord else [n.pitch.midi]
            attack = not (n.tie is not None and n.tie.type in ("stop", "continue"))
            for m in pitches:
                out.append((v, Fraction(n.getOffsetInHierarchy(p)).limit_denominator(96),
                            Fraction(n.quarterLength).limit_denominator(96), m, str(n.measureNumber), attack))
    ks = [k.sharps for k in s.recurse().getElementsByClass("KeySignature")][:1]
    ts = [t.ratioString for t in s.recurse().getElementsByClass("TimeSignature")][:1]
    voltas = len(list(s.recurse().getElementsByClass("RepeatBracket")))
    return out, [p.partName for p in parts], (ks[0] if ks else None), (ts[0] if ts else None), voltas


def grid(events):
    """voice -> {sixteenth: set of sounding MIDI pitches}, and the measure of each sixteenth."""
    g = {v: {} for v in VOICES}
    where = {}
    for v, on, dur, m, mn, _ in events:
        if v not in g or dur is None or dur <= 0:
            continue
        i0, i1 = on / STEP, (on + dur) / STEP
        i = int(i0) if i0 == int(i0) else int(i0) + 1
        while i < i1:
            g[v].setdefault(i, set()).add(m)
            where[i] = mn
            i += 1
    return g, where


def transposition(dg, mg):
    """The most common soprano difference, music21 minus DCML."""
    c = Counter(max(mg["S"][k]) - max(dg["S"][k]) for k in set(dg["S"]) & set(mg["S"]))
    return c.most_common(1)[0][0] if c else 0


def shift(g, t):
    return {v: {k: {m - t for m in ms} for k, ms in g[v].items()} for v in g}


def classify(v, k, a, b, dg, mg):
    """A rough kind, for reading: the print decides."""
    if a is None or b is None:
        return "rest-or-length"
    for w in VOICES:
        if w != v and mg[w].get(k) and a & mg[w][k] and dg[w].get(k) and b & dg[w][k]:
            return "voice-exchange-" + "".join(sorted(v + w))
    for dk in (-2, -1, 1, 2):
        if mg[v].get(k + dk) and a & mg[v][k + dk]:
            return "rhythm"
    d = min(abs(x - y) for x in a for y in b)
    if d == 1:
        return "semitone"
    if d % 12 == 0:
        return "octave"
    return "other-%d-semitones" % d


def compare(dg, mg, dwhere):
    agree, spots = {}, {}
    for v in VOICES:
        keys = sorted(set(dg[v]) | set(mg[v]))
        ok = 0
        for k in keys:
            a, b = dg[v].get(k), mg[v].get(k)
            if a and b and a == b:
                ok += 1
                continue
            kind = classify(v, k, a, b, dg, mg)
            key = (v, dwhere.get(k), kind)
            s = spots.setdefault(key, {"voice": v, "measure": dwhere.get(k), "kind": kind, "sixteenths": 0,
                                       "dcml": sorted(a) if a else None, "music21": sorted(b) if b else None})
            s["sixteenths"] += 1
        agree[v] = [ok, len(keys)]
    order = sorted(spots.values(), key=lambda s: (int(s["measure"] or 10**6), VOICES.index(s["voice"])))
    return agree, order


def off_grid(events):
    """Notes whose start or end is not on the sixteenth grid (the sampling shifts or drops them)."""
    return sum(1 for v, on, dur, m, mn, _ in events
               if v in VOICES and dur and ((on / STEP).denominator != 1 or ((on + dur) / STEP).denominator != 1))


def no_length(events):
    """Notes with no length, such as grace notes (the sampling drops them)."""
    return sum(1 for v, on, dur, m, mn, _ in events if v in VOICES and dur == 0)


def widest(g):
    """The most pitches sounding at once in any one voice."""
    return max((len(ms) for v in g for ms in g[v].values()), default=0)


def attacks(dcml, m21, t, dwhere):
    """Compare where each voice strikes a note, with its pitch, after transposing music21 by t.

    Each difference gives DCML's bar number (from dwhere, the bar of each
    sixteenth in DCML's written order); one struck only in music21 also
    gives music21's own."""
    a = {(v, on, m): mn for v, on, dur, m, mn, att in dcml if v in VOICES and att}
    b = {(v, on, m - t): mn for v, on, dur, m, mn, att in m21 if v in VOICES and att}
    per = {v: [sum(1 for k in a if k[0] == v and k in b),
               sum(1 for k in a if k[0] == v), sum(1 for k in b if k[0] == v)] for v in VOICES}
    only = [{"voice": k[0], "quarter": str(k[1]), "midi": k[2], "measure": mn, "struck_only_in": "dcml"}
            for k, mn in a.items() if k not in b]
    only += [{"voice": k[0], "quarter": str(k[1]), "midi": k[2], "measure": dwhere.get(int(k[1] / STEP)),
              "music21_measure": mn, "struck_only_in": "music21"}
             for k, mn in b.items() if k not in a]
    only.sort(key=lambda d: (Fraction(d["quarter"]), VOICES.index(d["voice"])))
    return per, only


def main():
    dcml_dir, cand_csv, out_json = Path(sys.argv[1]), sys.argv[2], sys.argv[3]
    rk = chorales.ChoraleListRKBWV().byRiemenschneider
    results = []
    for c in csv.DictReader(open(cand_csv, newline="", encoding="utf-8")):
        piece, bwv = c["dcml_piece"], c["candidate_bwv"]
        notes = dcml_dir / "notes" / (piece + ".notes.tsv")
        meas = dcml_dir / "measures" / (piece + ".measures.tsv")
        row = {"dcml_piece": piece, "candidate_bwv": bwv, "stage": c["stage"],
               "notes_sha256_matches": sha256(notes) == c["notes_sha256"],
               "measures_sha256_matches": sha256(meas) == c["measures_sha256"],
               "music21_riemenschneider_bwv": (rk.get(int(piece[:3])) or {}).get("bwv")}
        de = dcml_events(notes)
        row["dcml_notes_without_quarterbeats"] = sum(1 for e in de if e[0] == "skipped")
        row["dcml_notes_in_unknown_voices"] = sum(1 for e in de if e[0].startswith("?"))
        dg, dwhere = grid(de)
        me, names, ks, ts, voltas = m21_events(bwv)
        mg, _ = grid(me)
        t = transposition(dg, mg)
        agree, spots = compare(dg, shift(mg, t), dwhere)
        att, att_only = attacks(de, me, t, dwhere)
        row.update({"attacks": att, "attacks_differ": att_only,
                    "hidden_by_sampling": {"dcml_no_length_notes": no_length(de), "music21_no_length_notes": no_length(me),
                                           "dcml_off_grid_notes": off_grid(de), "music21_off_grid_notes": off_grid(me),
                                           "dcml_widest_voice": widest(dg), "music21_widest_voice": widest(mg),
                                           "music21_voltas": voltas}})
        row.update({"music21_parts": names, "music21_key_sharps": ks, "music21_time": ts,
                    "dcml_key_sharps": int(c["key_signature_fifths"]), "dcml_time": c["opening_meter"],
                    "music21_transposed_by": t, "agree": agree,
                    "agree_total": [sum(a for a, _ in agree.values()), sum(b for _, b in agree.values())],
                    "disagreements": spots})
        results.append(row)
        print(f"{piece[:40]:40s} BWV {bwv:>6s} t{t:+d} {row['agree_total'][0]:5d}/{row['agree_total'][1]:5d}"
              f" attacks differ {len(att_only):3d} {row['hidden_by_sampling']}"
              f" {dict(Counter(s['kind'] for s in spots))}", flush=True)
    Path(out_json).write_text(json.dumps(results, indent=1, ensure_ascii=False) + "\n", encoding="utf-8")


if __name__ == "__main__":
    main()
