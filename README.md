# Questfall

**Live demo:** https://questfall-pi.vercel.app/

Questfall is a gamified task manager. Completing real-world tasks is the only way to progress in an RPG layer of levels, classes, boss battles, gear and pets. It has no paywall and no penalties.

## Highlights

- **Zero dependencies.** Plain JavaScript, HTML and CSS with no npm packages; only Node.js is needed to build and test.
- **Custom build tool.** `Code/build.js` bundles the modular source into a single self-contained HTML file, in an online PWA build and an offline build. It also generates a service worker whose cache version is a SHA-256 hash of the built page.
- **Layered architecture.** `data/` holds static constants only, `systems/` holds game and domain logic with no DOM access, and `ui/` talks to systems only through their APIs and a small pub/sub event bus.
- **Persistence.** Saves are stored locally with migrations for older save formats, multiple character slots, and optional cloud sync via Supabase (PostgreSQL).
- **Tests.** 32 headless test suites (712 assertions) run in isolated Node processes against a built-in DOM shim.
- **i18n.** Traditional Chinese, Simplified Chinese and English.

## Build & test

```bash
cd Code
node build.js      # writes dist/*.html and the deployed index.html, questfall-offline.html, sw.js
node test/run.js   # runs all test suites
```

Commit `index.html`, `questfall-offline.html` and `sw.js` together: the service worker's version hash is derived from `index.html`.

## Repository layout

```
Code/
  build.js          build script (bundles src/ into one HTML file + service worker)
  src/
    core/           state, save/load, migrations, utilities, event bus
    data/           static game data and config (no logic)
    systems/        domain logic: tasks, progression, combat, gacha, forge, sync...
    ui/             router, shared components, pages
  test/             test runner, DOM shim harness, test cases
  supabase/         database schema for cloud sync
Spec/               design spec and the detailed (Chinese) code-architecture README
```

For the full module map and development phases, see [`Spec/README.md`](Spec/README.md) (in Chinese).

## License

MIT
