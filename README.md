# Koncertní scénáře – Studio LARS

Webová aplikace na přípravu a čtení koncertních scénářů. Data a přihlášení běží v Supabase (projekt `koncertni-scenare`), stránka na GitHub Pages.

- `index.html`, `sw.js`, `manifest.webmanifest`, ikony – hotový web
- `src/` – zdroj (`build.py` sestaví `index.html`)
- `.github/workflows/keepalive.yml` – každé 3 dny probudí Supabase, aby se free projekt neuspal
