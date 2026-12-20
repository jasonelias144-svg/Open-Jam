"""Compare two recordings by their decoded audio, not their bytes.

Usage: python3 tools/compare_audio.py [--report-only] COMMITTED REBUILT [--min-snr DB]

Both files are decoded by the same FFmpeg to 48 kHz stereo 32-bit floats. The
check fails if the sample counts differ, or if the signal-to-noise ratio of the
rebuilt audio against the committed audio is below the threshold (default
40 dB). Bit-identical audio is reported as such.

Its limits: FFmpeg 8.0.1 encodes differently from 6.1.1. With 6.1.1 (and
Node 24.24.0) the rebuilt recordings decode identically to Codex's MP3s; with
8.0.1, Empty Chair scores 30.7 dB. So the replay's gate is tools/check_recordings.py, which
checks the audio before FFmpeg, and this runs with --report-only, to show
how far one FFmpeg's encoding is from another. Without that flag it fails
below the limit, which a changed instrument tone does (10 dB or less).
"""
import argparse
import array
import math
import subprocess
import sys


def decode(path):
    out = subprocess.run(["ffmpeg", "-nostdin", "-loglevel", "error", "-i", path, "-f", "f32le",
                          "-ac", "2", "-ar", "48000", "pipe:1"], check=True, capture_output=True).stdout
    samples = array.array("f")
    samples.frombytes(out)
    return samples


def snr_db(reference, other):
    """Signal-to-noise ratio of other against reference; inf when identical."""
    signal = noise = 0.0
    for a, b in zip(reference, other):
        signal += a * a
        noise += (a - b) * (a - b)
    if noise == 0:
        return math.inf
    if signal == 0:
        return -math.inf
    return 10 * math.log10(signal / noise)


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("committed")
    parser.add_argument("rebuilt")
    parser.add_argument("--min-snr", type=float, default=40.0)
    parser.add_argument("--report-only", action="store_true",
                        help="print the comparison, and never fail")
    args = parser.parse_args(argv)
    kept, built = decode(args.committed), decode(args.rebuilt)
    if len(kept) != len(built):
        print(f"{args.rebuilt}: {len(built)} samples, {len(kept)} committed")
        return 0 if args.report_only else 1
    if kept.tobytes() == built.tobytes():
        print(f"{args.rebuilt}: decoded audio identical to the committed file")
        return 0
    snr = snr_db(kept, built)
    if args.report_only:
        print(f"{args.rebuilt}: decoded audio differs, SNR {snr:.1f} dB (information only)")
        return 0
    verdict = "within" if snr >= args.min_snr else "BELOW"
    print(f"{args.rebuilt}: decoded audio differs, SNR {snr:.1f} dB, {verdict} the {args.min_snr:g} dB limit")
    return 0 if snr >= args.min_snr else 1


if __name__ == "__main__":
    sys.exit(main())
