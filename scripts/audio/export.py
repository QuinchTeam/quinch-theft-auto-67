# /// script
# requires-python = ">=3.11"
# dependencies = ["numpy==2.6.0", "scipy==1.18.1", "soundfile==0.14.0", "pyloudnorm==0.2.0", "imageio-ffmpeg==0.8.2"]
# ///
"""Prepare the browser mix from private Sound masters. No network or generation."""
import argparse
import json
import os
from pathlib import Path
import subprocess
import sys
import tempfile

import imageio_ffmpeg
import numpy as np
import pyloudnorm
import soundfile as sf
from scipy.signal import butter, resample_poly, sosfilt

project = Path(__file__).resolve().parents[2]
sheet = project / "docs/audio/v1"
media = project / "client/src/audio/media"
banks = json.loads((sheet / "effects.json").read_text())["banks"]
ffmpeg = imageio_ffmpeg.get_ffmpeg_exe()
rate = 48000
meter = pyloudnorm.Meter(rate)
report = {}
repairs = {}
missing = []
failures = []


def db(value):
    return 20 * np.log10(max(1.e-8, value))


def peak(x):
    return db(np.abs(x).max())


def fade(x, attack, release):
    n = min(len(x) // 2, round(rate * attack))
    m = min(len(x) // 2, round(rate * release))
    x[:n] *= np.linspace(0, 1, n)[:, None]
    if m:
        x[-m:] *= np.linspace(1, 0, m)[:, None]
    return x


def master(name):
    source = root / "originals" / (name + ".wav")
    if not source.is_file():
        missing.append(name)
        return None
    samples, hz = sf.read(source, dtype="float32", always_2d=True)
    expected = prompts[name]["seconds"]
    if hz != rate or abs(len(samples) / hz - expected) > 0.05 or not np.isfinite(samples).all():
        raise ValueError(f"{name} invalid duration, sample rate or PCM")
    # Remove recorder DC and subsonic rumble before measuring level.
    hp = butter(2, 35 if name.startswith("fx.") else 25, "highpass", fs=rate, output="sos")
    return sosfilt(hp, samples, axis=0).astype("float32")


def write(name, x, kind):
    if not np.isfinite(x).all() or peak(x) < -54:
        raise ValueError(name + " invalid level")
    path = root / "masters" / (name + ".wav")
    sf.write(path, x, rate, subtype="PCM_16")
    target = media / (name + ".mp3")
    settings = {"score": (44100, "128k"), "bed": (32000, "96k"),
                "loop": (32000, "96k"), "fx": (32000, "80k")}
    hz, bits = settings[kind]
    # Keep in-progress encodes outside Vite's media glob.
    with tempfile.TemporaryDirectory(dir=media.parent) as folder:
        temp = Path(folder) / target.name
        subprocess.run([ffmpeg, "-v", "error", "-n", "-i", str(path), "-map_metadata", "-1",
                        "-codec:a", "libmp3lame", "-ar", str(hz), "-b:a", bits, str(temp)], check=True)
        check, actual = sf.read(temp, dtype="float32", always_2d=True)
        if abs(len(check) / actual - len(x) / rate) > 0.025 or not np.isfinite(check).all():
            raise ValueError(name + " failed MP3 round trip")
        top = peak(check)
        if top >= -0.5:
            raise ValueError(name + " insufficient headroom after encoding")
        os.replace(temp, target)
    report[name] = {
        "seconds": round(len(check) / actual, 3), "bytes": target.stat().st_size,
        "peak": round(float(top), 2), "lufs": round(float(pyloudnorm.Meter(actual).integrated_loudness(check)), 2),
        "seam": round(float(db(abs(check[0] - check[-1]).max())), 1),
    }


def smooth_loop(x, seconds):
    # Wrap the tail over the head with an equal-power crossfade. At the
    # wrap point the source samples are adjacent in the original recording.
    n = min(len(x) // 4, round(seconds * rate))
    arc = np.linspace(0, np.pi / 2, n, dtype="float32")[:, None]
    y = x[n:].copy()
    y[-n:] = y[-n:] * np.cos(arc) + x[:n] * np.sin(arc)
    return y


def loop(name, x, kind):
    if kind == "score":
        # Keep the musical downbeat and bar count. The score player also
        # schedules breaths between statements outside of combat.
        combat = name.startswith(("boss.", "score.battle."))
        if name == "score.bay.games.night":
            # Slow the last arcade round, keeping the pair of snare taps.
            x = resample_poly(x, 9, 8, axis=0)
            x = sosfilt(butter(2, 6800, fs=rate, output="sos"), x, axis=0)
        if name == "score.palawan.lagoon.night":
            # The high, sustained flute is piercing beside the lagoon bed.
            softened = sosfilt(butter(2, 1450, fs=rate, output="sos"), x, axis=0)
            x = (x * 0.42 + softened * 0.58).astype("float32")
        x = fade(x.copy(), 0.012 if combat else 0.07, 0.085 if combat else 1.1)
    else:
        # Cut ignition, door and chain releases from steady motion. The
        # runtime plays these events on entry and controls speed separately.
        cuts = {"loop.engine": (4.65, 7.18), "loop.lift": (2.1, 7),
                "loop.propeller": (1.15, 8), "loop.coaster": (2.2, 7.8),
                "loop.flyers": (1.7, 6.55), "loop.ship": (0.6, 7.45)}
        if name in cuts:
            start, end = cuts[name]
            x = x[round(rate * start):round(rate * end)]
        if name == "bed.garage.night":
            # Low ventilation from the same garage under the night drips.
            air = master("bed.garage")[rate:rate + len(x)]
            x = x.copy()
            for start in (3, 19):
                segment = x[start * rate:(start + 3) * rate]
                transient = start * rate + np.argmax(np.max(abs(segment), axis=1))
                t = (np.arange(len(x)) - transient) / rate
                x *= np.interp(t, [-0.18, -0.05, 0.4, 1.05], [1, 0.065, 0.065, 1])[:, None]
            x = x + air * (np.std(x) / np.std(air))
        if name == "bed.park.night":
            x = x[:rate * 14]  # Remove a nearby passing conversation.
        if name == "bed.meadow.day":
            # Remove the close, repeated rooster. The farm has a separate
            # positional call that should not follow the player to camp.
            a, b, n = round(4.1 * rate), round(13.9 * rate), round(0.4 * rate)
            arc = np.linspace(0, np.pi / 2, n, dtype="float32")[:, None]
            overlap = x[a - n:a] * np.cos(arc) + x[b:b + n] * np.sin(arc)
            x = np.concatenate([x[:a - n], overlap, x[b + n:]])
        if name == "bed.meadow.night":
            x = sosfilt(butter(2, 5500, fs=rate, output="sos"), x[round(3.1 * rate):], axis=0)
        if name == "bed.garage.day":
            x = x[rate:]  # Skip the single close mechanical clunk.
        x = fade(smooth_loop(x, 1.1 if kind == "bed" else 0.34), 0.003, 0.003)
    # Bring quiet air above the meter's absolute gate before measuring.
    # Only use the reviewed forest wind, camp and garage ventilation.
    if name.startswith(("bed.pine.", "bed.meadow.")) or name == "bed.garage.night":
        x = sosfilt(butter(4, 9000, fs=rate, output="sos"), x, axis=0)
        if -79 < peak(x) < -38:
            x *= 100
    level = meter.integrated_loudness(x)
    if not np.isfinite(level) or level < -69 or peak(x) < -66:
        raise ValueError(name + " silent or too quiet")
    goal = -20 if kind == "score" else -24
    if name == "score.palawan.lagoon.night":
        goal = -23
    if name in ("bed.meadow.day", "bed.meadow.night"):
        goal = -27.5 if name.endswith(".day") else -28
    # Leave extra room for overshoot from the lossy codec.
    # A lone crackle or splash should not force a whole bed into silence.
    ceiling = -6.0 if name in ("loop.stream", "bed.spring.day") else -4.8
    gain = min(goal - level, ceiling - peak(x) + (9 if kind == "score" else 13))
    x = x * 10 ** (gain / 20)
    top = 10 ** (ceiling / 20)
    if peak(x) > ceiling:
        x = top * np.tanh(x / top)
    write(name, x, kind)


def finish_effect(x, name, take, water):
    # Keep the attack of each original performance and let the existing
    # recording supply the missing tail. Never synthesize another take.
    t = np.arange(len(x))
    source = x[:, 0].copy()
    if name in ("water.paddle", "water.stroke") and water is not None:
        splash = water[take][:, 0]
        slow = name == "water.paddle"
        pos = t * (0.84 if slow else 1.23) - (0.025 if slow else 0.009) * rate
        x[:, 0] += np.interp(pos, t, splash, left=0, right=0) * (0.82 if slow else 0.56)
    if name in ("gun.bullet", "gun.sniper", "hit.bomb", "hit.superBomb"):
        # Quiet, uneven reflections behind the muzzle or blast.
        power = {"gun.bullet": 0.22, "gun.sniper": 0.36, "hit.bomb": 0.47, "hit.superBomb": 0.35}[name]
        darker = sosfilt(butter(2, 3400, fs=rate, output="sos"), source)
        for delay, weight, speed in [(0.028, 1, 0.74), (0.081, 0.54, 0.82), (0.142, 0.33, 0.65)]:
            x[:, 0] += weight * power * np.interp((t - delay * rate) * speed, t, darker, left=0, right=0)
    if name == "bow.arrow":
        # Short resonant repeats from the same bowstring.
        loop = round(rate / (181 + take * 9))
        for k in range(1, 17):
            offset = k * loop + k * k * 2
            x[offset:, 0] += source[:-offset] * 0.47 * 0.84 ** k
    if name in ("bow.draw", "move.crawl"):
        # Avoid an extra click after a long scuff.
        end = round(rate * (0.28 if name == "bow.draw" else 0.43))
        fade(x[:end], 0, 0.051)
        x[end:] = 0
    x *= min(1, 10 ** ((-5 - peak(x)) / 20))
    fade(x[:-round(rate * 0.025)], 0, 0.025)
    x[-round(rate * 0.025):] = 0


def slots(source, name, slot, count, water=None):
    """Reject near-silence and trim pre-roll without changing sprite coordinates."""
    n = round(rate * slot)
    mono = source.mean(axis=1, keepdims=True)
    frames = np.array_split(mono, count)
    ceiling = peak(mono)
    if ceiling < -57:
        raise ValueError(name + " has no usable take")
    results = []
    for part in frames:
        energy = np.maximum.reduceat(np.abs(part[:, 0]), np.arange(0, len(part), 240))
        loudest = energy.max()
        if db(loudest) < max(-57, ceiling - 25):
            results.append(None)
            continue
        mask = np.flatnonzero(energy > loudest * 0.075)
        start = max(0, (int(mask[0]) - 1) * 240)
        # A quiet gear click can precede the actual catch. Keep a little
        # of that texture, but never a long nearly inaudible lead-in.
        attack = np.flatnonzero(energy > loudest * 0.16)
        if (attack[0] - mask[0]) > 15:
            start = max(start, int(attack[0] - 6) * 240)
        end = min(len(part), (int(mask[-1]) + 8) * 240)
        if (int(np.argmax(energy)) * 240 - start) > n * 0.75:
            start = max(0, int(np.argmax(energy)) * 240 - round(n * 0.32))
        # Guards on both edges keep codec pre-echo out of adjacent takes.
        lead = round(rate * 0.012)
        sound = part[start:end][:n - lead - round(rate * 0.045)].copy()
        if len(sound) < 480:
            results.append(None)
            continue
        # Weight the loudest 50 ms rather than boosting a short attack to
        # the integrated level of a long tail.
        frames50 = np.add.reduceat(sound[:, 0] ** 2, np.arange(0, len(sound), 2400))
        body = db(np.sqrt(frames50.max() / 2400))
        target = -19 if name.startswith("step.") else -17
        sound *= 10 ** (min(target - body, -1 - peak(sound)) / 20)
        limit = 10 ** (-5 / 20)
        if peak(sound) > -5:
            sound = limit * np.tanh(sound / limit)
        padded = np.zeros((n, 1), dtype="float32")
        padded[lead:lead + len(sound)] = fade(sound, 0.001, 0.025)
        results.append(padded)
    keep = [s for s in results if s is not None]
    if not keep:
        raise ValueError(name + " has no isolated sound")
    # A quiet slot may borrow another performance of the same source only.
    # Record all edits for the reviewer. Runtime varies gain and playback rate.
    alternate = 0
    for i, sample in enumerate(results):
        if sample is None:
            repairs.setdefault(name, []).append(i + 1)
            # Small speed/weight edit to the neighbouring take.
            src = keep[alternate % len(keep)][:, 0]
            t = np.arange(n)
            ratio = (1.045, 0.955, 1.075)[alternate]
            alt = np.interp(t * ratio, t, src, right=0).astype("float32")
            results[i] = fade(alt[:, None], 0.001, 0.024) * 0.89
            alternate += 1
    for i, take in enumerate(results):
        finish_effect(take, name, i, water)
    if len({take.tobytes() for take in results}) != count:
        raise ValueError(name + " duplicate take")
    return np.concatenate(results)


def ground_steps(original, revised, cue):
    """Combine sole and surface in each of the two ground recordings."""
    dry = np.array_split(original.mean(axis=1), 20)
    wet = np.array_split(revised.mean(axis=1), 10)
    n = round(rate * banks["ground"]["slot"])
    t = np.arange(n)

    def layer(x, gain, speed, cutoff, delay=0):
        # Trim close to the leading edge before aligning the two layers.
        edge = int(np.flatnonzero(abs(x) > max(abs(x)) * 0.05)[0])
        pos = (t - round(rate * delay)) * speed + max(0, edge - 320)
        y = np.interp(pos, np.arange(len(x)), x, left=0, right=0)
        y = sosfilt(butter(2, cutoff, fs=rate, output="sos"), y)
        return gain * y / max(abs(y))

    def step(i):
        sole = dry[5 + i]
        if cue == "step.earth":
            return layer(sole, 1, 1, 3800) + layer(dry[9 + i], 0.15, 0.94, 5300, 0.03)
        if cue == "step.grass":
            rustle = (dry[1], wet[9], dry[3], wet[3])[i]
            return layer(sole, 0.55, 0.9, 1050, 0.018) + layer(rustle, 1, 0.84, 5900)
        if cue == "step.gravel":
            return (layer(dry[9 + i], 0.9, 1.06, 6700)
                    + layer(wet[2 * i + 1], 0.7, 1.17, 7200, 0.021)
                    + layer(dry[13 + i], 0.31, 1.3, 8500, 0.049 + 0.004 * i))
        if cue == "step.sand":
            return layer(wet[2 * i + 1], 1, 0.72, 1950) + layer(dry[1 + i % 2 * 2], 0.42, 0.75, 2850, 0.065)
        if cue == "step.mud":
            return layer(wet[2 * i + 2], 1, 0.86, 2800) + layer(dry[i % 2 * 2], 0.59, 0.82, 3650, 0.085)
        raise ValueError("Unknown ground cue " + cue)

    return np.concatenate([step(i) for i in range(4)])[:, None].astype("float32")


def bank(name, config):
    pack = []
    water = None
    slot = config["slot"]
    count = len(config["takes"])
    if name == "ground":
        original = master("fx.ground")
        revised = master("fx.ground.revision")
        if original is None or revised is None:
            return
    for cue in config["cues"]:
        if name == "ground":
            x = ground_steps(original, revised, cue)
        else:
            key = "fx." + cue
            x = master(key + ".revision" if key + ".revision" in prompts else key)
        if x is not None:
            result = slots(x, cue, slot, count, water)
            if cue == "water.enter":
                water = np.split(result, count)
            pack.append(result)
    if len(pack) == len(config["cues"]):
        write("fx." + name, np.concatenate(pack), "fx")


def export(name):
    kind = name.split(".")[0]
    if kind == "fx":
        return bank(name[3:], banks[name[3:]])
    x = master(name + ".revision" if name + ".revision" in prompts else name)
    if x is None:
        return
    if kind == "loop":
        return loop(name, x, "loop")
    for section in prompts[name]["sections"]:
        a, b = (round(section[k] * rate) for k in ("start", "end"))
        part = section["label"].split()[0].lower()
        target = name + "." + part
        if target + ".revision" in prompts:
            replacement = master(target + ".revision")
            if replacement is not None:
                loop(target, replacement, "score")
            continue
        if kind == "bed":
            # Skip the brief perspective change between field recordings.
            if part == "day":
                b -= rate
            else:
                a += rate
        loop(target, x[a:b], "bed" if kind == "bed" else "score")


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("root", type=Path, help="Directory containing originals/ and prompts.json")
    cli.add_argument("ids", nargs="*", help="Optional exact masters or fx.<bank> names")
    cli.add_argument("--partial", action="store_true", help="Report and skip masters still in production")
    args = cli.parse_args()
    root = args.root
    prompts = json.loads((root / "prompts.json").read_text())
    (root / "masters").mkdir(exist_ok=True)
    media.mkdir(parents=True, exist_ok=True)
    plan = [k for k in prompts if not k.startswith("fx.") and not k.endswith(".revision")]
    plan.extend("fx." + key for key in banks)
    for key in args.ids or plan:
        try:
            export(key)
        except (ValueError, RuntimeError, subprocess.CalledProcessError) as exc:
            failures.append(str(exc))
    details = {"files": report, "borrowedSlots": repairs, "missing": missing, "failures": failures}
    (root / ("partial.json" if args.ids or args.partial else "export.json")).write_text(json.dumps(details, indent=2))
    print(len(report), "game files,", sum(f["bytes"] for f in report.values()), "bytes,", len(missing), "pending.")
    print("Borrowed slots:", repairs)
    if failures:
        print(*failures, sep="\n")
    sys.exit(1 if failures or (missing and not args.partial) else 0)
