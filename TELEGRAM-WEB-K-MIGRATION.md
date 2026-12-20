# LimoChat Web K migration preview

This branch evaluates **TelegramOrg/Telegram-web-k** as the next UI/client base.

- Upstream: https://github.com/TelegramOrg/Telegram-web-k
- Pinned upstream commit: 9d427e76a688569596e495ab43873bf05513c45e
- Upstream license: GPL-3.0-only (retain notices and provide corresponding source for distributed derivatives).
- Preview output is built as a static Vite bundle with relative paths for the LimoChat GitHub Pages subpath.

## Important architecture boundary

This Web K client authenticates and synchronizes against Telegram's MTProto services. It does **not** use LimoChat's Supabase Auth, Postgres, Realtime, Storage, profiles, or message tables. It cannot transparently sign existing LimoChat accounts in or read existing LimoChat conversations. Publishing it as the root app would therefore replace the current LimoChat product and strand its existing users/data from this client.

This branch intentionally does not alter the production root app or Supabase schema. The build workflow uploads a review artifact only; it does not deploy to GitHub Pages.

## Telegram API credentials

The preview workflow accepts repository Actions secrets `TELEGRAM_API_ID` and `TELEGRAM_API_HASH`. If absent, it falls back to the public legacy Webogram credentials already present in the upstream source solely to verify compilation. Before a public release, register a LimoChat application at https://my.telegram.org and configure its own credentials as Actions secrets. Never commit private credentials.

## Next integration decision

A true LimoChat/Supabase product needs an explicit bridge architecture. Telegram MTProto message history is not a Supabase data source. The options are to keep the current Supabase messenger and port Web K's UI components selectively, or to make a Telegram-network client and treat it as a separate product with a clear migration/login flow. Existing accounts cannot be silently mapped between these identity systems.
