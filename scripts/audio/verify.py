# /// script
# requires-python = ">=3.11"
# dependencies = ["numpy==2.6.0", "scipy==1.18.1", "soundfile==0.14.0", "pyloudnorm==0.2.0"]
# ///
"""Decode the shipped MP3s, including every indexed effect. No private inputs."""
import argparse
import hashlib
import json
from pathlib import Path

import numpy as np
import pyloudnorm
import soundfile as sf
from scipy.signal import resample_poly

project = Path(__file__).resolve().parents[2]
sheet = project / "docs/audio/v1"
media = project / "client/src/audio/media"
banks = json.loads((sheet / "effects.json").read_text())["banks"]
prompts = json.loads((sheet / "prompts.json").read_text())
records = {}
effects = {}
issues = []


def db(value):
    return round(float(20 * np.log10(max(1.e-8, value))), 2)


def spans(x, rate):
    # Ten-millisecond blocks, maximum over channels.
    step = rate // 100
    return np.maximum.reduceat(np.max(abs(x), axis=1), np.arange(0, len(x), step))


def check_slot(name, piece, rate):
    blocks = spans(piece, rate)
    hot = np.flatnonzero(blocks >= 0.06 * blocks.max())
    peak = db(blocks.max())
    lead = int(hot[0]) * 10
    tail = int(len(blocks) - hot[-1] - 1) * 10
    loud = int(np.argmax(blocks)) * 10
    # Short-term energy and onset are more informative than integrated
    # loudness for one-frame clicks separated by silent guard intervals.
    n = rate // 20
    rms = db(np.sqrt(np.add.reduceat(piece[:, 0] ** 2, np.arange(0, len(piece), n)).max() / n))
    effects[name] = dict(peak=peak, onsetMs=lead, peakMs=loud, tailMs=tail, bodyDb=rms)
    if peak < -32 or rms < -36 or lead > 100 or tail < 10:
        issues.append((name, effects[name]))


def check_bank(name, wave, rate):
    config = banks[name]
    n = round(rate * config["slot"])
    pos = 0
    for key in config["cues"]:
        distinct = set()
        for take in range(len(config["takes"])):
            piece = wave[pos:pos + n]
            check_slot(f"{key}.{take + 1}", piece, rate)
            distinct.add(piece.tobytes())
            pos += n
        assert len(distinct) == len(config["takes"]), key
    assert abs(pos - len(wave)) < rate * 0.025, name


def check(path):
    name = path.stem
    wave, hz = sf.read(path, dtype="float32", always_2d=True)
    assert np.isfinite(wave).all(), name
    kind = name.split(".")[0]
    true_peak = db(np.max(abs(resample_poly(wave, 4, 1, axis=0))))
    loudness = round(float(pyloudnorm.Meter(hz).integrated_loudness(wave)), 2)
    length = round(len(wave) / hz, 3)
    assert true_peak < -1 and np.isfinite(loudness), name
    if kind == "fx":
        assert wave.shape[1] == 1, name
        check_bank(name[3:], wave, hz)
    else:
        blocks = spans(wave, hz)
        active = np.flatnonzero(blocks > blocks.max() * 0.01)
        gap = int(max(np.diff(np.r_[-1, active, len(blocks)]))) / 100
        if gap >= 9 or loudness < -32 or loudness > -17:
            issues.append((name, dict(longestQuietSeconds=gap, lufs=loudness)))
    records[name] = dict(seconds=length, bytes=path.stat().st_size, lufs=loudness, dBTP=true_peak,
                         sha256=hashlib.sha256(path.read_bytes()).hexdigest())


def expected():
    names = {"fx." + group for group in banks}
    for name, recipe in prompts.items():
        if name.startswith("fx.") or name.endswith(".revision"):
            continue
        if name.startswith("loop."):
            names.add(name)
        else:
            for section in recipe["sections"]:
                names.add(name + "." + section["label"].split()[0].lower())
    return names


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--effects", action="store_true", help="Check completed effect banks only")
    cli.add_argument("--report", type=Path, help="Write analysis, asset checksums and review flags")
    cli.add_argument("--manifest", type=Path, help="Write reviewed game asset hashes and levels")
    args = cli.parse_args()
    files = sorted(media.glob("fx.*.mp3" if args.effects else "*.mp3"))
    names = {"fx." + k for k in banks} if args.effects else expected()
    assert names == {p.stem for p in files}, "Missing or unexpected game files"
    for p in files:
        check(p)
    summary = dict(version=1, files=len(records), takes=len(effects), bytes=sum(r["bytes"] for r in records.values()),
                   seconds=round(sum(r["seconds"] for r in records.values()), 2),
                   maxTruePeak=max(r["dBTP"] for r in records.values()))
    print(summary)
    print("Review flags", len(issues))
    for k, info in issues:
        print(k, info)
    if args.report:
        args.report.write_text(json.dumps(dict(summary=summary, files=records, effects=effects, review=issues),
                                          ensure_ascii=False, indent=2) + "\n")
    if args.manifest:
        assert not args.effects and all(key.startswith(("score.", "boss.")) for key, _ in issues)
        manifest = {"summary": summary, "files": records}
        args.manifest.write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n")
