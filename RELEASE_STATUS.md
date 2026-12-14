# Release status — Hacker Card Market Simulator V4.0 (work in progress)

Current artifact: source-code checkpoint ZIP (Checkpoint 63 — Nexus Printworks Card Manufacturing & Publishing). It is not yet a verified web or Android release.

## Checkpoint 63 update — Nexus Printworks
- Added the missing Card Manufacturing & Publishing foundation: purchasable print facility, separately purchased printer/finishing machines, material-consuming print runs, rarity-based costs and time, bounded concurrent queue, quality, limited edition numbering, explicit production advancement, and publication into the collection as individually serialized card copies with provenance.
- Added backward-compatible manufacturing save defaults, dedicated UI/home/CYBERCORE entry, six focused tests, eight source QA checks, and GitHub workflow gates.
- Custom player-designed booster packs, physical 3D factory interior and pack retail integration remain future work; this system is intentionally marked PARTIAL in the roadmap.
- `manufacturing.test.ts`: 6/6 passed; `qa:manufacturing`: 8/8 passed; previous Checkpoint 62 regression suite passed. Stage 1 cumulative QA: 31 audit scripts plus package-script integrity passed.
- Typecheck, production build, browser/WebGL runtime, APK compilation, and physical Android QA remain deferred to Stage 2.

## Checkpoint 62 update — Atomic V4.0 Backup Restore
- Fixed a partial-import risk in V4.0 bundle restore: Market, Expedition, City Pulse, Black Market, and Auction are now restored as one logical transaction.
- Captures all five pre-import snapshots and rolls back attempted domains in reverse order if an importer rejects the payload or throws.
- Legacy single-market save import remains unchanged; no save schema or migration changes were made.
- Added three focused transaction regression tests and five source-level backup QA assertions.
- `npm run test:checkpoint62`: 3 focused tests plus the Checkpoint 59 cumulative suite passed (244 total test assertions across the two suites).
- `npm run qa:backup62`: 5/5 passed; `npm run qa:stage1`: all 30 audit scripts and package-script integrity passed.
- Typecheck, production build, browser/WebGL runtime, APK compilation, and physical Android QA remain deferred to Stage 2.

## Checkpoint 61 update — Development QA Integration
- Added `npm run qa:stage1`, a single repeatable source-level QA gate that runs the existing checkpoint audits across the V4.0 city, save/integration safety, endgame, landscape/touch, PC/rack expansion, business operations, NPCs, staff, competitors, empire, global trading, card presentation, and cinematic effects.
- The gate first verifies that every registered `node` QA script points to an existing file, preventing silent gaps caused by stale package scripts.
- Updated GitHub Actions to run the cumulative Checkpoint 59 regression suite and the consolidated Stage 1 QA gate before later release-build steps.
- Corrected the README's current project identity to V4.0 / Checkpoint 61 and clarified the separate development and final-release verification stages.
- No gameplay systems, save fields, or save migration behavior were changed.
- Local Stage 1 regression tests and all included source QA checks passed in this environment. Dependency-backed typecheck, production build, browser/WebGL runtime, APK compilation, and physical-device QA remain deferred and unverified.

## Checkpoint 60 update — Integration repair
- Corrected the browser document title from the stale V3.3 label to Hacker Card Market Simulator V4.0.
- Fixed a TypeScript control-flow narrowing issue in NPC championship bracket completion: once the final is resolved, the function now reports completion directly rather than re-reading a value TypeScript has narrowed to `active`.
- Added a regression assertion to the integration audit for the V4.0 document title.
- Re-ran the Checkpoint 59 cumulative suite: 241/241 passed. Checkpoint 53 focused suite: 30/30 passed. Integration QA: 18/18 passed before the title assertion was added; it will be re-run for the final artifact.
- Ran source QA for V4.0 city (41), landscape, touch, PC/rack expansion, business, world, NPC, events, loyalty, staff, finance, reputation, shopping, competitor and empire checks; all passed.
- Dependency installation timed out. Typecheck was attempted and exposed missing `three`/`vitest` declarations plus the championship narrowing issue now fixed. Production build, browser/WebGL runtime, APK build and physical-device QA remain unverified.

## Current V4.0 source scope
- Expanded walkable Neon District with side streets, physical kiosks, hidden Signal Room, patrol NPCs, branching contact dialogue, themed walkable 3D interiors, hovercar traffic, security drones, a day/night cycle and clear/rain/data-storm weather.
- First-/third-person Operator camera, Android camera toggle, customer negotiation and animated shop/city characters.
- CYBERCORE OS multi-window desktop with draggable/resizable/minimizable/maximizable app windows.
- Offline Auction Network with multiple timed NPC bids, bid history, offline catch-up and once-only settlement.
- Dynamic daily Black Market, City Pulse events that modify market index, Collector Club reputation/secret Mythic reward, Card Research Lab, Legendary Vault, card condition/provenance, repair, favorites and locks.
- Shop theme customization, Operator Skill Tree, campaign/league/boss systems from the base project, and five-sector Nexus Expedition using local AI duels.
- Portable V4.0 backup bundle includes Market, Auction, Expedition, City Pulse and Black Market state; legacy V1/V2/V3 market save imports remain supported.
- Source-level QA: `npm run qa:v40` passes 41 checks, including daily faction jobs, individual card-copy identity, three multi-chapter faction storylines and ten distinct interior dressing sets. Targeted automated tests are exposed as `npm run test:v40`.

## Checkpoint 54 update
- Expanded the 3D Championship Arena with a holographic final scoreboard, entrance arch, podium, audience seating, animated ring and stadium lights.
- Expanded the Trophy Room to 24 physical earned-only trophy displays, with inspect interactions and a UI archive retaining records beyond display capacity.
- Added Checkpoint 54 endgame and save-round-trip tests; no save schema change was required.
- Focused Checkpoint 54 suite: 33 passed; offline regression suite: 190 passed. TypeScript syntax checks passed.
- Full dependency-backed typecheck/build, browser/WebGL runtime, Android APK and device QA remain unverified because Three.js/Vitest dependencies and Android toolchain are unavailable.

## Checkpoint 52 update
- Added persistent three-stage tournament bracket path, season tiers and one-time seasonal reward settlement, peak rating, rival win-rate leaderboard, season history, and a Grand Championship final against Overclock.
- Added migration-safe bracket and season fields to the existing tournament save state and repaired the explicit `MarketState.tournament` type contract.
- Targeted Checkpoint 52 tournament tests pass 9/9; selected offline regression suites pass 190/190. Full dependency-backed typecheck/build and Android APK verification remain blocked by missing `three`, `vitest`, and Android toolchain dependencies.

## Checkpoint 22 update
- GitHub Actions Android workflow now runs the V4.0 source-level integration QA (`npm run qa:v40`) before the production build and APK packaging.
- Local source-level QA passed 41 checks. This does not replace runtime or device QA.

## Checkpoint 57 update — Card Album, Trading & Holographic Polish
- Added album ownership scopes (all, owned, undiscovered and favorites), result counts, empty states and accessible card labels while retaining existing search, rarity/type filters and sorting.
- Restricted ambient holographic foil effects to Legendary/Mythic cards and wired the persisted Reduced Motion preference to suppress foil/reveal/pulse effects.
- Added faction filtering across both Global Card Exchange seller offers and NPC buy orders without changing settlement logic or save data.
- `npm run qa:cards57`: 11/11 passed; `npm run test:checkpoint57`: 43/43 passed; `npm run test:offline`: 190/190 passed. Existing `qa:global56` (8/8), `qa:npc55`, and Node syntax checks passed.
- Full typecheck remains blocked by missing `three` and `vitest` dependencies; production build, browser/WebGL runtime and Android APK/device QA remain unverified. No save schema change was required.

## Not yet verified
- `npm install` timed out / registry access was unavailable; Three.js and Vitest dependencies are not installed in this working environment.
- Full TypeScript project check cannot complete until external declarations are installed.
- Official Vitest suite, Vite production build, browser/WebGL smoke test, APK build and physical Android device QA have not been completed.
- Therefore this artifact must remain labeled a work-in-progress checkpoint, not a final V4.0 release.

## Remaining work
- Further playtesting and balance tuning of the newly added faction storylines and individual-copy card economy; additional optional secret spaces and device-level performance tuning.
- Install dependencies, run all tests, fix any runtime/build failures, then verify browser/WebGL and Android APK/device behavior.

## Checkpoint 55 update — Advanced NPC Life Simulation
- Added a migration-safe `npcLife` save domain for the six named Neon District contacts (Rin, Kairo, Vexa, Milo, Sable and Nyx), including affinity, trust, meeting count, last topic/day, activity and mood.
- Added deterministic daily activity schedules driven by the existing in-game operations clock; the system updates at coarse simulation intervals rather than every render frame.
- Connected schedule state to the existing 3D city residents: movement cadence, idle/work gestures and floating marker colors reflect each NPC's activity and mood.
- Expanded contact profiles with live activity, mood, affinity, trust and meeting history. Existing one-time contact rewards remain unchanged; interactions now also progress persistent relationships.
- Existing saves without `npcLife` safely receive defaults. No destructive migration or save version bump was required.
- `npm run test:checkpoint55`: 38 passed, 0 failed. `npm run qa:npc55`: passed. `npm run test:offline`: 190 passed, 0 failed. Node TypeScript syntax checks passed for all changed TypeScript files.
- Full dependency-backed TypeScript typecheck/build, browser/WebGL runtime and Android APK/device QA remain unverified; dependencies/toolchain are not installed in this environment.

## Checkpoint 56 update — Global Card Trading Ecosystem
- Added a migration-safe `globalTrade` save domain with saved reputation, trade volume, daily claimed offers, fulfilled order quantities and settlement history.
- Added 12 deterministic daily NPC seller offers and 10 NPC buy orders across six factions. Purchases add an individually serialized card copy with Global Trade provenance; sales settle a selected serial against an NPC buy order.
- Added 3% seller fees, condition-adjusted proceeds, once-only offer claims, daily order quantities, and protections for deck-reserved, locked and sole-favorite copies.
- Integrated the exchange into the main menu, CYBERCORE app launcher, existing MarketState save/import/export path, and world collection display refresh. No save version bump; older saves receive default exchange state.
- `npm run test:checkpoint56`: 43 passed, 0 failed. `npm run qa:global56`: 8/8 checks passed. `npm run qa:npc55`: passed. `npm run test:offline`: 190 passed, 0 failed. Node TypeScript syntax checks passed for changed `.ts` files.
- `npm run typecheck` remains blocked by missing external `vitest` and `three` dependencies. Production build, browser/WebGL runtime and Android APK/device QA are not verified.

## Checkpoint 57 update — Card Album, Trading & Holographic Polish
- Expanded the collection album with ownership scopes (all, owned, undiscovered and favorites), visible result counts, and a clear empty-filter state while preserving rarity/category/search/sort filters.
- Added accessible card labels including rarity and copy count. Premium foil shimmer/idle effects now apply only to Legendary and Mythic cards instead of every card.
- Connected the saved Reduced Motion setting to the UI root so foil shimmer, pack reveal motion and pack pulse effects are suppressed when enabled; the OS-level `prefers-reduced-motion` fallback remains active.
- Added a faction filter for both NPC seller offers and buy orders in Global Card Exchange; the filter changes only the displayed rows and does not alter order state or settlement logic.
- Added `card-polish-qa.mjs`, `npm run qa:cards57`, and a focused regression script `npm run test:checkpoint57`. No save schema changes or migration required.
- Verification results are recorded in `V4.0_IMPLEMENTATION_CHECKPOINT_57.md`. Full dependency-backed typecheck/build, browser/WebGL runtime and Android APK/device QA remain unverified.


## Checkpoint 58 update — Integration QA & Exploit Audit
- Hardened `parseMarketSave` with a global unique-serial sanitizer for individual card copies. Valid first-use serials are preserved; duplicate or blank serials are replaced with deterministic unique legacy serials.
- Added regression coverage for duplicate serials across card types during save migration.
- Added consolidated `qa:integration58` assertions for migration, trading settlement guards, per-copy identity, reduced-motion/faction filtering, graphics quality caps, WebGL context recovery, backup domains and Android inputs.
- Added `test:checkpoint58` to run offline regression plus Checkpoint 55–57 targeted suites. Android CI runs both new commands before the existing V4.0, Web and APK steps.
- Verified `test:checkpoint58`, `qa:integration58`, all legacy source QA (after updating one stale Checkpoint 45 assertion), and Android CI preflight. `npm run typecheck` and `npm run build` remain blocked by missing `vitest` and `three` packages in this environment. Android APK build, browser/WebGL runtime and physical-device QA were not run.


## Checkpoint 59 update — Endgame Expansion: Nexus Ascension
- Added a five-stage endgame gauntlet unlocked after The Overlord is defeated in the World Championship. The gauntlet reuses the existing duel engine and NPC boss roster; no duplicate battle system was introduced.
- Added sequential boss stages (Null Princess, Packet Queen, Dark Matter, Overclock, and The Overlord rematch), escalating boss modifiers, per-stage cash/EXP/fragment rewards, resumable progress, and loss handling that preserves best-stage progress and earned rewards.
- Completing all five stages awards the Nexus Ascendant title and a persistent trophy. Repeated completions cannot duplicate the title or trophy.
- Added migration-safe `endgame` save state. Existing World Champion victories unlock Ascension automatically; no save version bump or reset.
- `npm run test:checkpoint59`: 241 passed, 0 failed (191 offline regression + 44 Checkpoint 55–57 focused + 6 endgame tests). `npm run qa:endgame59`: 12/12 passed.
- Full dependency-backed typecheck/build, browser/WebGL runtime, Android APK and physical-device QA remain unverified unless separately completed in this environment.


## Final audit — Checkpoint 53 specification completed in cumulative Checkpoint 59 source
- Rechecked the attached Checkpoint 53 master specification against the current cumulative source, preserving all later Checkpoint 54–59 features.
- Closed the identified bracket gap: NPC 4/8/16/32 single-elimination circuits now include a final and a third-place bronze match, both simulated through the shared duel rules.
- Regression and QA: Checkpoint 59 cumulative tests 241/241; Checkpoint 53 focused tests 30/30; Endgame QA 12/12; Integration QA 18/18; NPC life QA passed; Global Trading QA 8/8; Card Polish QA 11/11; Android CI preflight passed.
- TypeScript typecheck and production build attempted but blocked by missing installed dependencies (`three`, `vitest`, and related type declarations). Browser/WebGL runtime, APK build, and physical Android testing remain unverified. This ZIP is a complete source checkpoint, not a certified production release.

## Checkpoint 64 — Manufacturing integrity and production safety

- Print runs now validate owned master-card inventory in the simulation layer, not only through UI filtering.
- Rejected print runs leave cash, materials, and production queues unchanged.
- Manufacturing save sanitization enforces the supported machine counts (3 printers, 1 foil press, 1 cutter).
- Publishing validates quantity and edition fields before issuing copies.
- Verification: `npm run test:checkpoint64` passed (63 deterministic offline assertions across the focused and cumulative harness); `npm run qa:manufacturing` passed (11/11); `npm run qa:stage1` passed (31 audit scripts).
- Stage 2 remains pending: full TypeScript typecheck, dependency-backed Vitest, Vite production build, browser/WebGL runtime, Capacitor Android build, and physical-device testing.
