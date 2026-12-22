"""Encode only the standalone player's own frames and synchronized listener mix."""
import csv
import json
from pathlib import Path
import subprocess
import sys
import wave

folder = Path(sys.argv[1]).resolve()
events = [json.loads(row)["action"] for row in (folder / "route.jsonl").read_text().splitlines()]
expected = iter(events)
control = (folder / "control.wav").exists()
bounty = (folder / "bounty.wav").exists()
signal = (folder / "signal.wav").exists()
training = (folder / "training.wav").exists()
milestones = ["deploy-1", "tide-dome", "tide-swap", "tide-rally", "victory"] if control else ["deploy-0", "exit-open", "wave-2", "deflected", "break-counter",
              "exit-open", "wave-3", "break-pierce", "exit-open", "cash-west", "victory"] if bounty else ["deploy-1", "raise-dome", "shield-block", "deploy-2", "echo-dome",
              "echo-divert", "pickup", "rush", "echo-takedown", "evac-east", "victory"] if signal else (
    ["beacon-1", "beacon-2", "beacon-3", "victory", "self-left", "echo-left", "self-right", "sync", "victory",
     "conductor-1", "conductor-2", "conductor-3", "victory", "sync", "perfect", "victory"]
    if training else
    ["focus-burst", "recorded", "echo-hit", "parry", "recorded", "triple", "perfect",
     "escort-left", "escort-right", "breach", "victory"]
)
for event in milestones:
    if event not in expected:
        raise SystemExit(f"Missing milestone: {event}")
if "defeat" in events or events.count("jammer-3") != (0 if control or training or signal or bounty else 3):
    raise SystemExit("Incomplete raid")
sound = folder / ("control.wav" if control else "bounty.wav" if bounty else "signal.wav" if signal else "training.wav" if training else "skyfall.wav")
with wave.open(str(sound)) as wav:
    rate = wav.getframerate()
    duration = wav.getnframes() / rate
    if wav.getnchannels() != 2 or not (25 < duration < 59 if control else 13 < duration < 34 if signal or bounty else 28 < duration < 43 if training else 42 < duration < 57):
        raise SystemExit("Invalid stereo capture")
frames = list(csv.reader((folder / "frames.csv").read_text().splitlines()))
times = [int(sample) / rate for _, sample in frames] + [duration]
times[0] = 0
gaps = [b - a for a, b in zip(times, times[1:])]
print(f"{len(frames)} frames, {duration:.3f}s, longest gap {max(gaps):.3f}s")
if max(gaps) > 0.25 or min(gaps) < 0 or len(frames) / duration < 20:
    raise SystemExit("Unstable capture")
# Use the actual audio clock even when a frame was skipped by the GPU.
timeline = folder / "list.ffconcat"
with timeline.open("w") as target:
    target.write("ffconcat version 1.0\n")
    for i, ((name, _), gap) in enumerate(zip(frames, gaps)):
        if name != f"f{i:05}.jpg":
            raise SystemExit("Invalid frame name")
        target.write(f"file {name}\noption framerate 1000\nduration {gap:.6f}\n")
    target.write(f"file {name}\noption framerate 1000\n")
movie = folder.parent / ("Control.mp4" if control else "CashOut.mp4" if bounty else "Signal.mp4" if signal else "Training.mp4" if training else "Skyfall.mp4")
subprocess.run(["ffmpeg", "-nostdin", "-n", "-loglevel", "error", "-f", "concat", "-safe", "0",
                "-i", timeline, "-i", sound, "-vf", "fps=30", "-pix_fmt", "yuv420p",
                "-c:v", "libx264", "-crf", "17", "-preset", "fast", "-c:a", "aac",
                "-b:a", "192k", "-movflags", "+faststart", movie], check=True)
streams = json.loads(subprocess.check_output(["ffprobe", "-v", "error", "-show_streams",
                                              "-of", "json", movie]))["streams"]
if ([s["codec_name"] for s in streams] != ["h264", "aac"] or
        any(abs(float(s["duration"]) - duration) > 0.05 for s in streams)):
    raise SystemExit("Stream check failed")
print(movie)
