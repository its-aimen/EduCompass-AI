# EduCompass AI — what changed (session 1) and what is left

## Palette (one palette, every page)
| Role | Hex |
|---|---|
| Background (ink) | `#0B0F14` |
| Text (mint-white) | `#F4FFF6` |
| Primary accent (lime) | `#C0FF3E` — buttons, highlights, numbers |
| Secondary accent (royal blue) | `#4361EE` — active nav, borders on hover, badges |
Light mode flips the accent to blue so it stays readable. Fonts: Space Grotesk (headings), Inter (body).

## Done
- Palette applied in `static/style.css`, `auth.css`, `script.js` canvas, all templates (old navy/gold fully removed).
- Tailwind (CDN, preflight OFF so it does not fight style.css) loaded via `templates/_assets.html`; used for the language switcher and the new dashboard welcome banner.
- Languages: English, اردو (RTL), हिन्दी, বাংলা — switcher on landing, login, signup, dashboard/settings top bar and profile.
  - Engine: `static/i18n.js`; dictionary: `static/translations.js` (English text -> translation, 230 strings).
  - Urdu switches the page to right-to-left and uses Noto Nastaliq Urdu.
  - Form values (education level etc.) always stay English in the database.
  - AI results (careers, universities, scholarships, roadmap) are written by Gemma in the chosen language: `/recommendation?lang=ur` -> `ai_service.language_instruction()`. Results are cached 30 min per user+language.
- Dashboard: welcome banner with real profile data, numbered recommendation cards, accent section titles, blue active sidebar item.

## Left to do (give this file to the next Claude)
1. Native-speaker review of Urdu/Hindi/Bengali wording (edit `static/translations.js` directly).
2. Flash messages built in Python (e.g. "That email is already registered", "Invalid email or password") are not translated; wrap in templates.
3. Strings inside `static/script.js` (form validation toasts, notification text) — check which are not covered.
4. Chips (interests/skills) and country names are intentionally untranslated because their text is saved to the DB; add a `data-value` attribute + display label if wanted.
5. Convert remaining legacy CSS to Tailwind classes page by page (landing hero first); then replace the CDN with a Tailwind CLI build for production.
6. Optional more languages: Arabic, Punjabi (Shahmukhi), Pashto, Sindhi, Persian (RTL); Tamil, Marathi, Gujarati. Steps are at the top of `static/i18n.js`.
7. Visual QA on a real browser (this session had no browser): mobile sidebar in RTL, light mode, landing hero animation colours.
8. `app.secret_key` is hard-coded — move it to `key.env` before deploying.
