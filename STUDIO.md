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
