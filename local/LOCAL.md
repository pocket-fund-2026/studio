# Run Studio on your own computer

    cd local && ./start.sh          # needs Docker; first build takes a few minutes

Open http://localhost:3000, create the owner account, press **Record**, copy the invite link
from the room and send it to guests. Guests need no account.

- **Share link**: a free Cloudflare quick-tunnel URL (changes each start). `./start.sh --no-share` = local only.
- **Recordings** live on your disk in `local/data/garage`, never on a cloud. Download finished files from the app.
- **Calls through a public LiveKit server** (no router setup): add `REMOTE_LIVEKIT_URL=wss://...`, `LK_KEY=` and
  `LK_SECRET=` for that server to the end of `local/.env`, then run `./start.sh`. Recordings still save on this computer.
- **Video/audio between people** travels over ports **7881/tcp and 7882/udp**, not the tunnel. Guests on your
  Wi-Fi work as-is. Guests elsewhere need those two ports forwarded on your router to this computer
  (or point `LIVEKIT_URL`/keys at a LiveKit server on a public machine).
- AI captions: add `GROQ_API_KEY=` to `local/.env`. Livestreaming to YouTube/Twitch needs LiveKit Egress, not included.
- Not yet tested end to end on a clean laptop; built and checked on a Linux server only.

## Live captions (LiveScript) and network changes
- `local/livescript/` is LiveScript (MIT, from oscurprof/Realtime-Subtitles-Generator-using-Python) patched for macOS:
  it listens to the microphone (or `LIVESCRIPT_INPUT=<device name>`, e.g. BlackHole). Run `local/livescript/setup.sh` once.
  `captionwatch.sh` (started by `start.sh`) opens it while any space is LIVE and closes it when none is.
  It is an on-screen overlay only: not saved to recordings and not shown to guests.
- `ipwatch.sh` restarts LiveKit if this computer's IP changes, so media keeps connecting after a network switch.
- Guests anywhere: put a LiveKit Cloud URL/key/secret in `local/.env` as `REMOTE_LIVEKIT_URL`, `LK_KEY`, `LK_SECRET`, and add a
  webhook in the LiveKit dashboard pointing at `<share link>/api/livekit/webhook` (the share link changes each start).
