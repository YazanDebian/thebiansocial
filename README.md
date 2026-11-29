# Thebian Marketing Studio

Content calendar, approvals and ready-to-post videos for @thebian.oils.

## How it works
- `data/studio.json` and `media/` hold the content: posts, captions, videos, calendar, plan, brand rules. Claude updates these and pushes; Cloudflare redeploys in about a minute.
- Supabase (`studio_docs`) only keeps what you do on the site: approvals, ticks, decisions and notes.

## Setup (done once)
1. Supabase SQL Editor: run `supabase/studio.sql` (and `supabase/fix_permissions.sql`).
2. `config.js`: Supabase URL and publishable key.
3. Cloudflare Pages: this repo, no build command, output `/`.
