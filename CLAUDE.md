# Thebian Marketing Studio: instructions for Claude

## UI/UX design tasks: UI UX Pro Max is required

Every UI or UX design task in this repository must use the `ui-ux-pro-max` skill in `.claude/skills/ui-ux-pro-max/`. That covers designing, building, restyling, reviewing or fixing any page, screen, component, layout, colour, typography, icon, chart, animation, form, navigation or responsive behaviour, and any accessibility or usability review.

Before writing or changing any UI:

1. Load the skill (`.claude/skills/ui-ux-pro-max/SKILL.md`) and follow its workflow.
2. Run its search script from the repository root. It needs only Python 3 and makes no network calls:
   - Design system: `python3 .claude/skills/ui-ux-pro-max/scripts/search.py "<product> <industry> <keywords>" --design-system -p "Thebian Marketing Studio"`
   - UX rules: `python3 .claude/skills/ui-ux-pro-max/scripts/search.py "<topic>" --domain ux`
   - Stack rules (this site is plain HTML, CSS and JS): `python3 .claude/skills/ui-ux-pro-max/scripts/search.py "<topic>" --stack html-tailwind`
3. Go through the skill's pre-delivery checklist before delivering.

The companion skills that the installer added (`design`, `design-system`, `ui-styling`, `brand`, `banner-design`, `slides`) are used whenever `ui-ux-pro-max` sends you to them.

## Brand comes first

The skill's recommendations are generic. Where they conflict with Thebian's own brand and the owner's preferences, the brand wins:

- Keep the existing Thebian identity: the logo, colours and type already used on the site and in `data/studio.json`.
- No emojis in the UI. Use clean text or simple line icons.
- Keep the look neat, aligned and elegant.
- Use proper, professional English for all UI wording.

## Do not break the site

- This repo is deployed by Cloudflare Pages with no build step and output `/`. Every push to `main` goes live in about a minute.
- Never change how the site works (`index.html`, `config.js`, `studio-data.js`, `data/`, `media/`, `supabase/`) unless the task asks for it.
- Installing, updating or using the skill must not change the app's behaviour or interface.

## Updating the skill

To update it, install `ui-ux-pro-max-cli` from npm, then run `uipro init --ai claude --force` from the repository root (or `uipro update`). Commit the changed files under `.claude/skills/`.
