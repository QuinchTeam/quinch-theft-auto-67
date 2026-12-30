# /// script
# requires-python = ">=3.11"
# dependencies = ["soundfile==0.14.0", "imageio-ffmpeg==0.8.2"]
# ///
"""Build a local, offline listening library from the edited game masters."""
import argparse
import json
from pathlib import Path
import shutil
import subprocess
import tempfile

import imageio_ffmpeg
import soundfile as sf

project = Path(__file__).resolve().parents[2]
sheet = project / "docs/audio/v1"
media = project / "client/src/audio/media"


def read(path):
    return json.loads(path.read_text())


def add(key, title, kind, group, version, detail, prompt, path=None, edit=False, layer=None, ambience=None):
    src = path or ("masters/" + key + ".wav")
    wav = root / src
    mp3 = root / "mp3" / (key + ".mp3")
    if path:
        with tempfile.TemporaryDirectory(dir=root) as folder:
            temp = Path(folder) / mp3.name
            subprocess.run([encoder, "-v", "error", "-n", "-i", str(wav), "-map_metadata", "-1",
                            "-codec:a", "libmp3lame", "-ar", "32000", "-b:a", "80k", str(temp)], check=True)
            temp.replace(mp3)
    else:
        shutil.copyfile(media / mp3.name, mp3)
    meta = sf.info(wav)
    entries.append(dict(id=key, title=title, kind=kind, group=group, version=version, detail=detail,
                        seconds=round(meta.frames / meta.samplerate, 1), prompt=prompt,
                        wav=src, mp3="mp3/" + mp3.name, edited=edit, layer=layer, ambience=ambience))


def library():
    score = read(sheet / "score.json")
    boss_names = {row.split("\t")[5].split(".")[0]: row.split("\t")[1]
                  for row in (sheet / "locations.tsv").read_text().splitlines() if row.startswith("Boss home (idle)\t")}
    for region, family in score["families"].items():
        for area, (title, place, day, night, bed) in family["areas"].items():
            key = f"score.{region}.{area}"
            for side, brief in [("Day", day), ("Night", night)]:
                target = key + "." + side.lower()
                src = target + ".revision" if target + ".revision" in prompts else key
                ambience = f"bed.{bed}.{side.lower()}" if bed else None
                theme = f" · {family['name']}" if title != family["name"] else ""
                add(target, title, "Score", family["region"], side,
                    f"{place}{theme} · {family['bpm']} BPM brief. {brief}", src, ambience=ambience)
    for name, boss in score["bosses"].items():
        key = "boss." + name
        for phase in ("first", "second"):
            add(key + "." + phase, boss["title"], "Boss", boss_names[boss["home"]], phase.title(),
                score["families"][boss["home"]]["region"] + " · " + boss[phase], key)
    beds = read(sheet / "ambience.json")
    bed_gains = {f"bed.{key}.{side}": gain for key, pair in beds["playbackGain"].items()
                 for side, gain in zip(("day", "night"), pair, strict=True)}
    for track in entries:
        if track["ambience"]:
            track["ambienceGain"] = bed_gains.get(track["ambience"], 1)
    for name, pair in beds["environment"].items():
        key = "bed." + name
        for side, description in zip(["Day", "Night"], pair):
            source = key + ".revision" if key + ".revision" in prompts else key
            add(key + "." + side.lower(), name.title(), "Ambience", "Environment", side, description, source)
    for name, (_, description) in beds["loops"].items():
        key = "loop." + name
        add(key, name.title(), "Loop", "Continuous", "Loop", description, key)
    effects = read(sheet / "effects.json")
    for name, bank in effects["banks"].items():
        wave, rate = sf.read(root / "masters" / ("fx." + name + ".wav"), dtype="int16")
        length = round(bank["slot"] * rate)
        pos = 0
        for cue, caption in bank["cues"].items():
            source = "fx." + ("ground" if name == "ground" else cue)
            if name != "ground" and source + ".revision" in prompts:
                source += ".revision"
            palette = [score["instruments"][k] for k in effects["pitchedAccents"].get(cue, [])]
            for i, take in enumerate(bank["takes"], 1):
                key = f"fx.{cue}.{i}"
                path = f"effects/{key}.wav"
                sf.write(root / path, wave[pos:pos + length], rate)
                pos += length
                repair = i in report["borrowedSlots"].get(cue, [])
                extra = None
                if name == "ground" and cue != "step.earth" and not (cue == "step.grass" and i in (1, 3)):
                    extra = "fx.ground.revision"
                if cue in ("water.paddle", "water.stroke"):
                    extra = "fx.water.enter"
                detail = caption + " · " + take
                if palette:
                    detail += " · " + " and ".join(palette)
                add(key, cue, "Effect", name.title(), f"Take {i}", detail,
                    source, path, repair, extra)
        assert pos == len(wave), name


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("root", type=Path)
    root = parser.parse_args().root
    report = read(root / "export.json")
    assert not report["missing"] and not report["failures"]
    assert report["borrowedSlots"] == read(sheet / "edits.json")["borrowedSlots"], "Update the alternate take list"
    prompts = read(root / "prompts.json")
    assert prompts == read(sheet / "prompts.json"), "Prompt archive changed"
    encoder = imageio_ffmpeg.get_ffmpeg_exe()
    entries = []
    for target in ("mp3", "effects"):
        (root / target).mkdir(exist_ok=True)
    library()
    assert len(set(entry["id"] for entry in entries)) == len(entries)
    for entry in entries:
        assert entry["prompt"] in prompts and (not entry["layer"] or entry["layer"] in prompts)
        for format in ("wav", "mp3"):
            audio = sf.info(root / entry[format])
            assert abs(audio.frames / audio.samplerate - entry["seconds"]) < 0.08
    pins = {}
    for row in (sheet / "locations.tsv").read_text().splitlines()[1:]:
        guide, place, _, _, _, area, bed = row.split("\t")
        for key in ("score." + area, "bed." + bed):
            pins.setdefault(key, []).append(guide + " · " + place)
    for file in ("locations.tsv", "edits.json", "mix.json"):
        shutil.copyfile(sheet / file, root / file)
    for track in entries:
        if track["ambience"]:
            assert any(t["id"] == track["ambience"] for t in entries), track["id"]
    page = Path(__file__).with_name("listen.html").read_text()
    payload = json.dumps({"tracks": entries, "prompts": prompts, "pins": pins}, ensure_ascii=False).replace("</", "<\\/")
    (root / "index.html").write_text(page.replace("/* LIBRARY */", payload))
    (root / "tracks.json").write_text(json.dumps(entries, ensure_ascii=False, indent=2))
    print(f"Verified {len(entries)} WAV and MP3 pairs in {root / 'index.html'}")
