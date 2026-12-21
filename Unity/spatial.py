"""Measure the built player's stereo mix at sample-indexed gameplay events."""
from array import array
import csv
import math
from pathlib import Path
import sys
import wave

folder = Path(sys.argv[1])
with (folder / "mix.csv").open() as log:
    events = {row["event"]: int(row["sample"]) for row in csv.DictReader(log)}
with wave.open(str(folder / "mix.wav")) as wav:
    if wav.getnchannels() != 2 or wav.getsampwidth() != 2:
        raise SystemExit("Expected PCM16 stereo")
    hz = wav.getframerate()
    pcm = array("h", wav.readframes(wav.getnframes()))
    if sys.byteorder == "big":
        pcm.byteswap()


def measure(name, length, delay=0):
    start = events[name] + round(hz * delay)
    stop = start + round(hz * length)
    if not (0 <= start < stop <= len(pcm) // 2):
        raise SystemExit(f"Invalid event range: {name}")
    def rms_db(channel):
        samples = pcm[2 * start + channel:2 * stop:2]
        power = sum(x * x for x in samples) / (len(samples) * 32768**2)
        return 10 * math.log10(max(1e-12, power))
    return rms_db(0), rms_db(1)


levels = {name: measure(name, 1.35) for name in ("left", "right", "far")}
for key, span, delay in [
    ("score-on", .45, 0), ("score-off", .35, .08),
    ("live-shot", .35, 0), ("echo-shot", .35, 0),
    ("paused", .36, .15), ("resumed", .42, 0), ("after-reset", .85, .1)
]:
    levels[key] = measure(key, span, delay)

with (folder / "levels.csv").open("w") as output:
    print("event,left_dBFS,right_dBFS", file=output)
    for key, (left, right) in levels.items():
        line = f"{key},{left:.2f},{right:.2f}"
        print(line)
        print(line, file=output)
if not all([
    levels["left"][0] - levels["left"][1] >= 3,
    levels["right"][1] - levels["right"][0] >= 3,
    levels["right"][1] - levels["far"][1] >= 3,
    levels["echo-shot"][0] - levels["echo-shot"][1] >= 3,
    all(max(levels[k]) > -60 for k in ("left", "right", "far", "live-shot", "echo-shot", "score-on", "resumed")),
    all(max(levels[k]) < -75 for k in ("score-off", "paused", "after-reset")),
]):
    raise SystemExit("Spatial audio gate failed")
