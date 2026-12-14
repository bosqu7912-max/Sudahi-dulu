# V4.0 verification gates

## Stage 1 — Development and integration (run during every checkpoint)

1. Run `npm run test:checkpoint59` to execute the cumulative offline regression harness, including economy, market, save migration, branches, districts, auctions, trading, NPC life, tournament/championship, and endgame tests.
2. Run `npm run qa:stage1` to execute the consolidated source-level QA suite for Android inputs, V4.0 city systems, integration/save safety, endgame, landscape/touch, PC and rack purchasing, business, NPC, staff, competitors, empire, global trading, card polish, and visual effects.
3. Fix any failing check before adding another feature or creating the next checkpoint.
4. Keep each checkpoint as a complete project archive. Preserve the existing save format unless a migration is explicitly tested.

These checks are intentionally usable without installing the full npm dependency tree. They validate source contracts and deterministic simulation tests; they do not prove the rendered game runs in a browser or on Android.

## Stage 2 — Final release verification (deferred until feature development is complete)

1. Install dependencies in GitHub Actions.
2. Run the complete TypeScript typecheck and dependency-backed test suite.
3. Create and inspect the Vite production build, then run the built-app smoke test.
4. Sync the Capacitor Android wrapper and build a debug APK.
5. Install the APK on a physical Android device and verify launch, landscape layout, touch controls, save/load, shop transactions, card systems, NPC interactions, battles, and a sustained performance session.

A successful Stage 1 run is not a substitute for Stage 2. Until Stage 2 passes, the project must remain labeled a source checkpoint rather than a certified release.
