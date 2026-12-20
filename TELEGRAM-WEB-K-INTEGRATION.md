# LimoChat + Telegram Web K integration

This branch vendors the upstream Telegram Web K source as a pinned Git submodule:

- Upstream: https://github.com/TelegramOrg/Telegram-web-k
- Pinned source commit: 9d427e76a688569596e495ab43873bf05513c45e
- License: GPL-3.0; the upstream LICENSE and copyright notices are retained.
- Output path: `/telegram/`; the existing LimoChat root site and Supabase project are not overwritten by this preview build.

The preparation script applies a repeatable patch: LimoChat branding, Persian RTL startup, and an Apps submenu that lists Telegram Mini Apps whose bots permit display in the side menu. Settings contains a visible GPL source notice; the static package includes the pinned upstream LICENSE and a Persian source-attribution page. The upstream Contacts screen remains in the source for contact-selection flows elsewhere in Telegram Web K.

## Important backend boundary

Telegram Web K is a Telegram MTProto client. It authenticates Telegram accounts against Telegram and stores its Telegram client state locally. It does not use the LimoChat Supabase Auth/Postgres/Realtime schema for Telegram messages. This integration therefore does **not** migrate LimoChat accounts, chats, messages, or sessions into Telegram and must not be presented as a Supabase-backed replacement. The existing LimoChat application remains at the site root while this integration is validated at `/telegram/`.

The upstream repository currently includes public build-time `VITE_API_ID` and `VITE_API_HASH` values in its own tracked `.env`. These values are used only to make the preview build reproducible. Before a production launch under LimoChat's identity, register an app at Telegram's official developer portal and provide its own API ID/hash through protected build configuration. Do not copy any bot token, user session, refresh token, or Supabase service-role key into this client bundle.

## Build and verification

The GitHub Actions workflow installs the pinned upstream dependencies, applies the integration patch, runs the upstream test/typecheck/build pipeline, packages the static app under `telegram/`, runs a Chromium smoke test, and commits the generated static output to this branch for review. It does not reset or modify the LimoChat Supabase database.
