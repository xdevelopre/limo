# LimoChat — Telegram Web K migration

## Scope
This integration pins Telegram Web K at `9d427e76a688569596e495ab43873bf05513c45e` and applies a repeatable LimoChat branding overlay. It does not replace the current production site or mutate the existing Supabase schema/data.

## Included in this stage
- LimoChat page title, PWA name and manifest metadata.
- Persian (`fa`) as the initial Telegram language pack, with RTL support provided by upstream.
- Vazir font loaded locally from the existing LimoChat font asset.
- Limo green theme tokens and theme-color metadata.
- A reproducible GitHub Actions build that runs upstream tests, typecheck, Vite build and bundle checks.
- Preview artifact only; no automatic production deployment.

## Telegram connectivity
Telegram Web K uses MTProto and requires a dedicated application `api_id` and `api_hash`. Configure these in the LimoChat GitHub repository under Settings → Secrets and variables → Actions:
- `LIMO_TELEGRAM_API_ID`
- `LIMO_TELEGRAM_API_HASH`
- optional `LIMO_TELEGRAM_PUSH_SERVER_KEY`

Never put these values in source files or public Git history. Without valid credentials, the workflow deliberately stops before build. The Telegram app credentials are separate from Supabase URL/anon key and do not provide access to LimoChat's existing Supabase accounts.

## Important product boundary
Telegram Web K authenticates Telegram accounts and stores its Telegram client state locally. It does not automatically migrate or authenticate LimoChat/Supabase accounts, and it does not read LimoChat conversations. Existing LimoChat data remains untouched. A future unified identity/messaging layer requires a separately designed and security-reviewed backend; this migration does not claim that Supabase is Telegram's server.

## Current limitations
The current overlay does not yet implement the requested four-item mobile bottom navigation (Chats, Apps, Settings, Profile), nor a full Persian translation of every upstream Telegram string. It sets Persian as the initial language pack; coverage depends on the Telegram Web K `webk` language pack. A complete four-tab navigation requires changes inside the SolidJS navigation layer and dedicated UI/e2e tests, not a cosmetic CSS-only bar.

## Upstream attribution and license
Based on Telegram Web K, Copyright (c) Telegram and contributors, licensed under GPL-3.0-only. Preserve the upstream license and notices when redistributing modified builds. LimoChat is an independent client and is not an official Telegram product.
