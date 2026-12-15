# Studio (personal fork of Openside, MIT)

Local login replaces Clerk; every account has all features, no billing, no limits.

## Run
    cd infra && docker compose up -d          # Redis + LiveKit
    cd core && pnpm dev                       # API :4000
    cd core && pnpm worker:dev                # media workers
    cd web && pnpm dev                        # UI  :3000  (open /login, first account = owner)

## Still needed
- **Storage**: set R2_ACCOUNT_ID/R2_ACCESS_KEY_ID/R2_SECRET_ACCESS_KEY/R2_BUCKET in core/.env.local
  (Cloudflare R2, or any S3 store plus S3_ENDPOINT). Add a bucket CORS rule allowing PUT/GET and If-None-Match.
- **Transcripts/captions**: GROQ_API_KEY.
- **Public use**: LiveKit needs HTTPS/WSS + a domain; browsers only allow camera/mic on https or localhost.
- More people: ALLOW_SIGNUP=true (or share the one login).

## Create the owner account (no credentials in git)
    cd core && SEED_EMAIL=you@x.com SEED_PASSWORD=... SEED_NAME=You pnpm seed

## Vercel (UI only)
Import this repo at the repo root (the web build imports `core/src/editor-shared`; root `vercel.json` handles it), and set `VITE_API_URL=https://<your-api>/api` and
`VITE_API_SOCKET_URL=https://<your-api>`. The API, workers, Postgres, Redis and LiveKit can't run on Vercel;
the login screen only works once `VITE_API_URL` points at a running API over HTTPS.
