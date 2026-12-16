#!/usr/bin/env bash
# One-time setup for LiveScript live captions (fork of oscurprof/Realtime-Subtitles-Generator-using-Python, MIT).
# macOS has no speaker loopback, so it listens to your microphone (or LIVESCRIPT_INPUT=<device name>, e.g. BlackHole).
set -euo pipefail
cd "$(dirname "$0")"
PYBIN=$(command -v python3.14 || command -v python3.13 || command -v python3.12 || command -v python3.11 || command -v python3)
"$PYBIN" -c "import tkinter" 2>/dev/null || { echo "Python needs tkinter: brew install python-tk@3.14 (match your python)"; exit 1; }
[ -d .venv ] || "$PYBIN" -m venv .venv
. .venv/bin/activate
pip install -q -r requirements.txt
if [ ! -d vosk-model-small-en-us-0.15 ]; then
  curl -L -o m.zip https://alphacephei.com/vosk/models/vosk-model-small-en-us-0.15.zip && unzip -q m.zip && rm m.zip
fi
echo "LiveScript ready."
