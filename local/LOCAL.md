# Run Studio on your own computer

    cd local && ./start.sh          # needs Docker; first build takes a few minutes

Open http://localhost:3000, create the owner account, press **Record**, copy the invite link
from the room and send it to guests. Guests need no account.

- **Share link**: a free Cloudflare quick-tunnel URL (changes each start). `./start.sh --no-share` = local only.
- **Recordings** live on your disk in `local/data/garage`, never on a cloud. Download finished files from the app.
- **Video/audio between people** travels over ports **7881/tcp and 7882/udp**, not the tunnel. Guests on your
  Wi-Fi work as-is. Guests elsewhere need those two ports forwarded on your router to this computer
  (or point `LIVEKIT_URL`/keys at a LiveKit server on a public machine).
- AI captions: add `GROQ_API_KEY=` to `local/.env`. Livestreaming to YouTube/Twitch needs LiveKit Egress, not included.
- Not yet tested end to end on a clean laptop; built and checked on a Linux server only.
