# LimoChat 3.0 — Telegram Web K integration

## Current architecture

LimoChat 3.0 is a branded client based on the pinned Telegram Web K source:
`9d427e76a688569596e495ab43873bf05513c45e`.

- The root GitHub Pages page routes to the full client in `/telegram/`.
- Authentication, chats, messages, file/media transport and Telegram account sessions use MTProto and Telegram's infrastructure.
- Supabase is no longer the active messenger backend for version 3.
- The previous Supabase project and its user/message/profile/storage records are left unchanged. There is no automatic conversion from a Limo username/password to a Telegram account.
- The root migration removes only the old Limo service-worker registration and the explicitly named old app-shell caches. It does not clear localStorage or IndexedDB.

## LimoChat product changes

- LimoChat title/version, Limo SVG logo, favicon and PWA identity.
- Persian (`fa`) first-run language and RTL startup.
- Default light interface uses a white/green palette; other upstream themes remain selectable.
- The top-level Contacts item in the sidebar menu is replaced by **برنامه‌های لیمو**. It lists Telegram Mini Apps whose bots are enabled for the account's side menu, and opens them through the native Web App flow.
- The existing Contacts flow for starting a private chat remains available from the new-chat action.
- A Persian source/independence notice and upstream GPL-3.0 license ship with the generated client.

## Telegram API credentials

The reproducible preview/build currently uses the public `VITE_API_ID` and `VITE_API_HASH` values present in the pinned upstream source `.env`. These are client application identifiers, not a Supabase service-role key and not a user's login credential.

For long-term, independently distributed production use, LimoChat should be registered as its own Telegram API application at [my.telegram.org/apps](https://my.telegram.org/apps), and the build should use that application's API ID/hash. This environment cannot create that registration without an authenticated Telegram developer-account session. Do not copy any account password, login code or session token into GitHub.

## Build and verification

Canonical integration workflow: `.github/workflows/telegram-web-k-preview.yml`.

It:
1. checks out the pinned Web K source and its nested submodules;
2. installs the frozen pnpm dependencies;
3. applies `scripts/prepare-telegram-web-k.mjs`;
4. runs the upstream `pnpm run build` (unit tests, TypeScript/SCSS generation/typecheck, changelog generation, optimized Vite build and bundle check);
5. packages the static app under `telegram/`, preserving the GPL license/source notice;
6. runs a Chromium smoke test against desktop and mobile viewports; and
7. commits the generated static assets to the branch that triggered the build.

An additional validation workflow runs the TypeScript/SCSS checks, optimized production build, bundle inspection, static packaging and Chromium desktop/mobile smoke test without deploying the result.

## Technical invariants

- Do not change `App.suffix = 'K'`, the Telegram DC host construction or MTProto transport paths. These are protocol identifiers/endpoints, not product labels.
- Keep the technical language-pack identifier `webk`; the user-facing initial language code is `fa`.
- Do not put Telegram user credentials, session tokens, Supabase privileged keys, or OAuth client secrets into browser code or public files.
- Keep the GPL-3.0 license and source notice in every redistributed modified build.
- Do not claim that all Telegram chats are end-to-end encrypted. Guarantees depend on Telegram's chat type and protocol.
- Do not claim that the Apps menu is a public app store: it launches only Mini Apps the account is permitted to expose in the side menu.

## Important product boundary

LimoChat is an independent, unofficial client and does not claim Telegram affiliation or endorsement. Existing LimoChat Supabase accounts are not automatically imported into Telegram; the user signs in with a Telegram account in version 3.
