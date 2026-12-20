"""Compare two recordings by their decoded audio, not their bytes.

Usage: python3 tools/compare_audio.py COMMITTED REBUILT [--min-snr DB]

Both files are decoded by the same FFmpeg to 48 kHz stereo 32-bit floats. The
check fails if the sample counts differ, or if the signal-to-noise ratio of the
rebuilt audio against the committed audio is below the threshold (default
40 dB). Bit-identical audio is reported as such.

Why not bytes: an MP3's bytes also hold the encoder's version tag, and its
audio can drift by tiny amounts between Node or FFmpeg versions. Why 40 dB: a
real change to the sound (another instrument, a changed tone) lands far below
it, while drift seen so far stays far above it (STATUS.md, Noticed).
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
    args = parser.parse_args(argv)
    kept, built = decode(args.committed), decode(args.rebuilt)
    if len(kept) != len(built):
        print(f"{args.rebuilt}: {len(built)} samples, {len(kept)} committed")
        return 1
    if kept.tobytes() == built.tobytes():
        print(f"{args.rebuilt}: decoded audio identical to the committed file")
        return 0
    snr = snr_db(kept, built)
    verdict = "within" if snr >= args.min_snr else "BELOW"
    print(f"{args.rebuilt}: decoded audio differs, SNR {snr:.1f} dB, {verdict} the {args.min_snr:g} dB limit")
    return 0 if snr >= args.min_snr else 1


if __name__ == "__main__":
    sys.exit(main())
