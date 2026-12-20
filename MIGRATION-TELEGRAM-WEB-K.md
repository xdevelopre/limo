# Telegram Web K migration — LimoChat

This branch prepares a reproducible preview build from Telegram Web K.

## Pinned upstream source

- Repository: https://github.com/TelegramOrg/Telegram-web-k
- Revision: `9d427e76a688569596e495ab43873bf05513c45e`
- License: GPL-3.0-only (the upstream license and notices remain in the build source).

## What the preview patch changes

- LimoChat title, metadata, PWA manifest and app icons.
- The sidebar Contacts action is replaced with an Apps submenu.
- The Apps submenu lists bot Mini Apps that have `show_in_side_menu` enabled.
- The Telegram Web K source itself remains in a separate checkout during CI; it is not copied into or mixed with the existing Supabase client.

## Build

Run the GitHub Actions workflow **Telegram Web K preview build** manually.

Required repository Actions secrets:
- `TELEGRAM_API_ID`
- `TELEGRAM_API_HASH`

Optional:
- `TELEGRAM_PUSH_SERVER_KEY`

The workflow installs the pinned upstream dependencies, applies the patch, runs the upstream test suite and typecheck through `pnpm build`, and uploads a seven-day preview artifact. It does not publish to the production GitHub Pages site.

## Important integration boundary

Telegram Web K authenticates with Telegram's MTProto API and stores Telegram sessions locally. It does not authenticate against the existing LimoChat Supabase profiles, and its messages are not stored in LimoChat's Supabase tables. No existing LimoChat user, message, profile or database record is migrated, deleted or overwritten by this branch.

A production cutover must not happen until an explicit identity/data integration design and a working credentialed preview are verified. The current Supabase application remains the production site.
