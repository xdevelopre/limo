# LimoChat — project context
Version: 3.0.0
Updated: 2026-12-21

## Product identity
LimoChat is an independent Persian-first Telegram Web K client with Limo branding, a white-and-lime default theme and a Persian RTL startup. It is not an official Telegram application and must not imply Telegram endorsement.

## Active architecture
- `index.html`: a root handoff page. It unregisters the legacy root Limo Service Worker, removes only named legacy app-shell caches, then opens `./telegram/`.
- `telegram/`: generated static production bundle of Telegram Web K, published below the GitHub Pages project root.
- `vendor/telegram-web-k`: pinned upstream source submodule.
- `scripts/prepare-telegram-web-k.mjs`: repeatable branding, Persian RTL, white/green theme, Apps menu, manifest and regression-test patches.
- `scripts/package-telegram-web-k.mjs`: copies the production bundle, Limo assets, upstream GPL license and user-visible source notice into `telegram/`.
- `scripts/validate-telegram-web-k.mjs`: desktop and mobile Chromium smoke tests for the generated bundle.
- Telegram authentication, chats, messages and Telegram media use MTProto and Telegram infrastructure.

## Legacy Supabase state
The former 2.x frontend used Supabase Auth, Postgres, Realtime, Storage and Edge Functions. LimoChat 3.0 does not use Supabase as its primary messenger backend. The connected Supabase project and its existing users/messages are not deleted or rewritten, but they are not automatically mapped to Telegram accounts. Legacy Supabase source files and SQL migrations are retained for historical reference only.

## Limo-specific changes
- Brand title, in-app version label, logos, favicon and PWA names identify LimoChat.
- Persian is the first-run language and the document starts in RTL.
- The factory light theme is white with a green/lime accent. Other upstream themes remain selectable.
- The top-level Contacts action in the side menu is replaced by “برنامه‌های لیمو”. It lists Mini Apps that the signed-in Telegram account has enabled for the side menu and opens them through the native Web App flow.
- PWA scope is relative to `/telegram/`, avoiding root-path assumptions on GitHub Pages.

## Technical invariants
- Do not change `App.suffix = 'K'`, Telegram data-centre host construction or MTProto transport paths to make the app appear more branded; these are protocol endpoints, not user-facing labels.
- Keep `langPack = 'webk'`; the default interface language code is `fa`.
- Never add a Supabase service-role key, Telegram account credential, OAuth secret or server secret to browser code.
- Do not claim that all chats are end-to-end encrypted. Encryption guarantees depend on Telegram's chat type and protocol.
- Mini Apps are third-party bot web applications. Their data access and privacy depend on the bot and the permissions shown by Telegram.

## Build and verification
GitHub Actions uses Node.js 24 and pnpm 11.16.0 to install the pinned submodule, run the repeatable Limo patch, execute unit tests and type checks, build and check the optimized bundle, package the static output, and run desktop/mobile Chromium validation. The root static validator checks the redirect, legacy-cache cleanup and deployment contract.

## AI status
The old Limo AI assistant and its Supabase/Cloudflare gateway belong to the legacy 2.x frontend. They are not represented as an active in-client AI assistant in 3.0 until a Telegram-compatible implementation is separately built and tested.
