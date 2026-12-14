> **Current source checkpoint: V4.0 Checkpoint 63 — Nexus Printworks Card Manufacturing & Publishing.** This remains an offline/local work-in-progress source build; see `V4.0_IMPLEMENTATION_CHECKPOINT_52.md` and `RELEASE_STATUS.md` for verified scope and environment limitations.

# Hacker Card Market Simulator V4.0 — Cyberpunk 3D Single-Player Edition

## Checkpoint 69 — Reproducible Android build

The project now includes a committed npm lockfile, a checked-in Capacitor Android wrapper, and a GitHub Actions
workflow at `.github/workflows/android-apk.yml`. Run `npm ci`, `npx tsc --noEmit`, `npx vitest run`, and
`npm run build` for local verification. The workflow additionally syncs Capacitor, builds a debug APK, verifies
the `com.hackmart.simulator` package ID, and uploads the APK artifact. Four historical platformer tests remain
quarantined because their removed gameplay modules are not part of this simulator; see `CP68_LEGACY_TESTS.md`.

## Optional multiplayer development

The Supabase-backed multiplayer prototype has guest identities, cryptographically random room codes, server-
validated four-player rooms, ready/start/leave/kick, host migration, heartbeat/reconnection, predefined realtime
messages, and a separate server-owned business ledger. Start a room to provision separate multiplayer balances
and inventories; PostgreSQL validates wholesale purchases, stock sales, markup changes, shared supply/demand,
business projections, and transaction idempotency. Active friend projections feed the rival pressure/pricing
hooks. These multiplayer values never replace or upload the existing offline save.

Apply migrations in `supabase/migrations/` and enable Supabase anonymous sign-in. Set
`VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` from `.env.example` for local builds. Never put a service-role
key in the client. With no configuration, multiplayer is unavailable and offline single-player AI rivals remain
enabled. The Android workflow builds without a configured backend; to package an online-configured APK, add the
public URL and anon key as repository Actions secrets.

This remains a **multiplayer prototype, not full parity with the offline simulator**. Its server economy is
limited to five shared wholesale SKUs and per-player cash, inventory, markup, revenue, profit, units sold, and
reputation. The existing offline save economy, racks/PCs/staff/facilities, card ownership and player-to-player
card trades, auctions, business progression, league ranking, and profit integration are not synchronized into
that ledger. Local Supabase integration testing uses five independent guest sessions through
`npm run test:multiplayer:integration`; the Android Actions workflow includes a job to run this against local
Supabase services. Do not treat a configured room as proof of full in-game economy synchronization until that
integration job passes and two separate clients have been verified.

V4.0 is the cumulative cyberpunk 3D single-player project built on the existing source. It combines the original shop and card simulator with the expanded city, NPC life, auction, trading, business, tournament, corporate, and Nexus Ascension systems. It retains the procedural Three.js shop, NPCs, furniture placement, card collection/evolution, business simulator, local AI duels, Campaign, Boss challenges, leagues, achievements, missions, and local progression.

## V3.1 Modern 3D changes

- **Studio environment lighting:** procedural PMREM room environment adds image-based reflections to physically based materials without downloading HDR files.
- **Modern retail architecture:** layered wall panels, metal skirting, ceiling coffers, display bays with glass, wayfinding strips, and decorative plants add depth to the shop.
- **Enhanced NPC models:** procedural humanoids now include layered clothing, segmented limbs, detailed facial features, wearable accessories, shoes, and articulated elbow/leg animation.
- **Premium duel arena:** added concentric holographic rings, illuminated pylons, improved metallic surfaces, and more dramatic arena lighting.
- **Material and camera pass:** refined floor response, ACES exposure, environment reflections, shadow bias, and a narrower first-person field of view.
- **Android-aware quality presets:** the existing Low/Medium/High presets remain in place to control shadows, bloom, and render resolution.

## Retained V3.0 release-hardening changes

- **Graphics budget:** Low/Medium/High presets remain available; renderer resolution is now capped by a pixel budget to reduce render-target memory pressure on high-DPI devices and large displays.
- **Reduced motion:** the setting now suppresses cosmetic bobbing, rotation, and attack/reveal motion while allowing gameplay timers and outcomes to complete.
- **Background lifecycle:** simulation pauses while the document is hidden and resets its fixed-step accumulator when visibility changes, avoiding catch-up spikes after app switching.
- **WebGL lifecycle:** context loss is handled without repeatedly rendering into a lost context; post-processing is rebuilt after context restoration.
- **Resource cleanup:** world geometry, materials, textures, renderer resources, event listeners, and audio context are disposed during page teardown.
- **Save recovery:** corrupt/missing primary saves can be recovered from a validated backup and the primary record repaired. Storage failures are exposed in Settings while gameplay remains available in memory.
- **Save portability:** Settings now supports JSON export and validated JSON import. Imports pass through the existing versioned sanitizer; V1/V2/V3 saves normalize to the current V3 schema.
- **Regression coverage:** added tests for backup recovery, save export/import, storage quota failure, and corrected the V1 migration assertion to expect the current V3 schema.

## Retained systems

- 3D shop world, interactive NPCs, furniture, customers, cashier, collection cabinet, deck forge, and touch controls.
- Card collection, upgrade, fusion, evolution, crafting, themed packs, and card trading.
- Campaign, ranked league, four Boss challenges, tournament, achievements, daily/weekly missions, and local AI duels.
- Staff, payroll, business expansion, pricing, rentals, warehouse, and stock management.
- Android-oriented touch controls, adjustable graphics quality, local save and backup.

## Run and verify

During feature development (Stage 1), run the dependency-light regression and source QA gates after each checkpoint:

```bash
npm run test:checkpoint63
npm run qa:stage1
npm run qa:backup62
npm run qa:manufacturing
```

After feature development is complete (Stage 2), install dependencies and run the release checks:

```bash
npm install
npm run typecheck
npm test
npm run build
npm run smoke
```

For Android, run the build workflow or build the web app before syncing the Capacitor Android wrapper. Physical Android testing is still required for FPS, thermal behavior, touch controls, WebGL context restoration, audio lifecycle, and save import/export.

## Modern 3D scope and limitations

This upgrade keeps the game fully 3D and improves the procedural art direction. Characters and props are still generated from Three.js geometry; this package does not include externally authored high-detail GLB/FBX character assets, 4K texture sets, facial motion capture, or a full skeletal animation library. Those require dedicated art assets and a separate asset-production/integration pass. The visual direction is stylized modern 3D, not photorealistic AAA.

## Release status

Source implementation and regression tests are included. This environment could not complete dependency installation from the npm registry, so typecheck, Vitest, production build, smoke test, APK compilation, and physical-device QA remain unverified. V3.1 is packaged as a modern-3D upgrade candidate, not certified as production-ready.

## V3.3 Cyberpunk Complete changes

- Holographic rarity-tinted cards with animated foil and scanline effects retained from V3.2.2.
- Cyberpunk NPC wearable details and upgraded store presentation.
- Duel particle bursts, shield-like energy effects, and restrained cinematic camera shake.
- Premium inventory vault summary and Nexus Exchange market terminal.
- Hourly dynamic card prices influenced by rarity, local supply, and transaction momentum.
- NPC shoppers react to budgets and product prices.
- Existing V3 save data remains compatible.

See `V3.3_CYBERPUNK_COMPLETE_CHANGELOG.md` and `V3.3_QA_STATUS.md` for details and verification limits.


## V3.2.1 — 3D Store, NPC & Character Upgrade

The complete V3.2.1 visual stage adds an animated holographic store marker, enhanced cyberpunk architectural lighting, state-aware NPC poses, expanded character accessories, and articulated player limbs. See `V3.2.1_CHANGELOG.md`, `V3.2.1_3D_STORE_NPC_CHARACTER_COMPLETE.md`, and `V3.2.1_QA_CHECKLIST.md`. The project package version remains on its existing 3.3.0 baseline so this visual-stage delivery does not downgrade the newer market/save work.

### V3.2.3 Cinematic Duel Update
- Cinematic anticipation/strike/recoil animation with target-aware motion.
- Camera transitions, synchronized player/AI 3D actor lunges, holographic slash impacts, and pooled particles.
- Expanded skill, victory, and defeat visual sequences.
- Reduced-motion support and transient GPU resource cleanup.
- Run static update checks with `npm run qa:v323`.


## V3.2.4 Premium Inventory & Marketplace

- Premium collection vault with ownership, unique-card, active-deck, and crafting-material summaries.
- Search, rarity/type filters, and sorting by owned-first, duplicate count, rarity, or name.
- Card lab actions, booster inventory/reveal, and responsive vault layout.
- Nexus Exchange lists the complete owned and unowned card catalog rather than a shortened preview.
- Card copies reserved in any saved deck are protected from sale.

## V3.3.1 final integration pass

The final integration package includes the complete V3.2.1–V3.3 roadmap, local market/economy systems, and the V3.2.4 inventory improvements. No save schema bump is introduced. See `V3.2.4_PREMIUM_INVENTORY_MARKETPLACE.md`, `V3.3_FINAL_RELEASE_NOTES.md`, and `V3.3_RELEASE_QA.md`.

## V4.0 Checkpoint 3 — Neon District

The V4.0 work-in-progress now includes a walkable outdoor neon commercial district connected to the shop, with four physical 3D kiosks linked to the existing Auction Network, Campaign & League, Battle Arena and CYBERCORE OS. Ambient residents, hover taxis, high-rise façades, street lighting and a plaza are included. See `V4.0_IMPLEMENTATION_CHECKPOINT_3.md` for scope and validation limits.

Run `npm run qa:v40-city` for source-level district checks. A successful source check is not a substitute for a full dependency install, production build, browser/WebGL test or Android device test.

### V4.0 Checkpoint 4 — Operator Camera & CYBERCORE Desktop

Adds first/third-person camera switching with a visible Operator avatar, an Android camera-toggle control, basic camera obstruction handling, and a draggable/resizable multi-window CYBERCORE desktop. See `V4.0_IMPLEMENTATION_CHECKPOINT_4.md` for the scope and QA limits.

### V4.0 Checkpoint 5 — District Contracts & Auction Bidding

Six persistent city contacts now offer one-time intel contracts, with progress shown in Missions. Auction NPCs can place up to three timed bids with a saved bid history; legacy auction listings are normalized on load. See `V4.0_IMPLEMENTATION_CHECKPOINT_5.md` for the scope and validation limits.

### V4.0 Checkpoint 6 — Vault, Card Condition & Nexus Expedition

Adds card provenance and average condition metadata while preserving save version 3, card repair, Vault locks/favorites, multi-round auction bidding, city resident patrols, and a persistent five-sector offline roguelite expedition connected to the existing AI duel system. See `V4.0_IMPLEMENTATION_CHECKPOINT_6.md` for scope and QA limits.

### V4.0 Checkpoint 7 — Expanded District & City Pulse

Adds side-street branches and four additional 3D locations, plus five rotating daily City Pulse events that award local rewards and modify the card-market index. The event board is accessible from the main menu, quick navigation, CYBERCORE OS and the district kiosk. See `V4.0_IMPLEMENTATION_CHECKPOINT_7.md` for scope and validation limits.

### V4.0 Checkpoint 8 — Collector Club, Research, Black Market & Skill Tree

Adds the Underground Collector Club with reputation and a sealed Mythic reward, a three-stage card authentication lab, rotating limited Black Market offers, the Legendary Collection Vault, four recolorable shop themes, and five passive Operator skills. Dedicated 3D city kiosks lead to the new systems. See `V4.0_IMPLEMENTATION_CHECKPOINT_8.md` for scope and QA limits.

### V4.0 Checkpoint 9 — Customer Negotiation & Operator Specialization

Adds personality/patience-based customer negotiation at checkout and a five-node persistent Operator skill tree with passive gameplay effects. The source QA script now performs 30 checks. See `V4.0_IMPLEMENTATION_CHECKPOINT_9.md` for remaining work and validation limits.

### V4.0 Checkpoint 10 — Hidden Signal Room & Complete Backup Bundle

Adds a reputation-gated hidden city cache and portable V4.0 backup/restore for Market, Auction, Expedition, City Pulse and Black Market while preserving import support for legacy market saves. See `V4.0_IMPLEMENTATION_CHECKPOINT_10.md` for validation limits.

### V4.0 Checkpoint 11 — Branching City Contacts

Six city contacts now have three distinct saved dialogue choices with different rewards and completion bonuses. The Missions screen tracks each contact's dialogue progress. See `V4.0_IMPLEMENTATION_CHECKPOINT_11.md` for remaining work and validation limits.

V4.0 targeted automated tests can be run with `npm run test:v40` after dependencies install; source-only checks are available with `npm run qa:v40`.

### V4.0 Checkpoint 12 — Offline Auction Settlement

Auction NPC bid rounds now catch up from elapsed local time when the player returns after leaving the Auction Network closed. Expired listings receive scheduled bid rounds before settlement. A targeted `npm run test:v40` script is available after dependency installation.

### V4.0 Checkpoint 13 — Walkable 3D Interiors

City kiosks now transition the Operator into themed walkable 3D interiors with holographic pedestals, neon lighting, a terminal and an exit portal. Players can close the UI and explore the room before returning to the Neon District. See `V4.0_IMPLEMENTATION_CHECKPOINT_13.md` for scope and QA limits.

### V4.0 Checkpoint 14 — Living City Traffic

Adds animated hovercars and floating security drones to make the Neon District feel more alive. The source QA suite now contains 35 checks. See `V4.0_IMPLEMENTATION_CHECKPOINT_14.md` for validation limits.

### V4.0 Checkpoint 15 — Day/Night & Dynamic Weather

Adds a local day/night lighting cycle and clear/rain/data-storm weather changes to the Neon District. No network or server is required. Source QA now contains 37 checks. See `V4.0_IMPLEMENTATION_CHECKPOINT_15.md` for limitations.


### V4.0 follow-up — Daily faction contracts
City Pulse now includes four repeatable daily jobs (arena wins, restocking, shop sales and booster recovery). Rewards are once per local day and grant credits, fragments, EXP and Collector Reputation. Progress and claims use the existing local save.

### V4.0 Checkpoint 17 — Card Identity, Faction Storylines & Interior Architecture

Every card copy now receives a serial, its own condition and provenance record, with automatic backfill for legacy saves. Missions now include three sequential multi-chapter faction storylines. Ten walkable city interiors receive distinct faction-themed 3D dressing. Source QA now performs 41 checks. See `V4.0_IMPLEMENTATION_CHECKPOINT_17.md` for exact validation limits.


## V4.0 Checkpoint 54 — World Championship Complete & 3D Endgame Expansion

The Championship Arena now has a dedicated holographic final scoreboard, entrance arch, podium, animated energy ring, audience seating and stadium lighting. The Trophy Room now displays up to 24 earned trophies as physical 3D models, supports in-world trophy inspection, and preserves the full trophy archive in the UI/save. No save schema change was required. See `V4.0_IMPLEMENTATION_CHECKPOINT_54.md` for exact scope and QA limitations.

## Checkpoint 55 — Advanced NPC Life Simulation

Checkpoint 55 adds persistent daily routines and relationship progression for the six named Neon District contacts. NPC activity and mood are driven by the existing operations clock and reflected in the 3D residents and contact UI. Existing saves migrate safely with default NPC records. See `V4.0_IMPLEMENTATION_CHECKPOINT_55.md` and `RELEASE_STATUS.md` for scope and verification limits.


## V4.0 Checkpoint 56 — Global Card Trading Ecosystem

Adds a local cross-faction card exchange with 12 daily NPC seller offers and 10 daily NPC buy orders, deterministic daily refresh, per-copy serial settlement, card-condition-adjusted sale values, a 3% seller fee, once-only offer purchases, order quantity limits, deck/lock/favorite protections, saved reputation, trade volume and transaction history. The module is integrated into the existing MarketState save sanitizer and exposed from the main menu and CYBERCORE launcher. This is an offline NPC market simulation, not online multiplayer or real-money trading.

Run `npm run test:checkpoint56` and `npm run qa:global56` for focused verification. Full dependency-backed typecheck/build, browser/WebGL and Android device QA remain environment-dependent; see `RELEASE_STATUS.md`.


## Checkpoint 58 — Integration QA & Exploit Audit
- Added a migration-time uniqueness repair for per-copy card serials, preventing duplicate serial identities in imported or legacy saves while preserving the first valid serial.
- Added a consolidated source-level integration audit for save migration, global trading settlement guards, copy identity, reduced-motion wiring, graphics profiles, backup domains and Android build inputs.
- Added `npm run test:checkpoint58` and `npm run qa:integration58`; Android CI now runs both before packaging.
- Fixed the V4.0 source QA assertion to recognize the centralized card-copy sanitizer.
- Verified offline regression, checkpoint 57 targeted tests, 15+ integration assertions, legacy source QA and Android CI preflight. Full dependency-backed typecheck/build and Android APK/device runtime remain environment-blocked/unverified.

## V4.0 Checkpoint 59 — Nexus Ascension Endgame
- Five-stage offline boss gauntlet unlocked after defeating The Overlord in the World Championship.
- Reuses the existing duel engine and NPC roster; rewards, run state, best stage, title and trophy persist through migration-safe MarketState.
- A failed run resets only its active sequence; previous rewards and best-stage record remain intact.
- Verification: `npm run test:checkpoint59` (241 passed), `npm run qa:endgame59` (12/12), `npm run qa:integration58` (18/18), Android preflight passed. Full typecheck/build and runtime/device QA remain environment-dependent.


## V4.0 Checkpoint 62 — Atomic Backup Restore

- Consolidates the existing source-level QA scripts into `npm run qa:stage1` so every development checkpoint can run the same regression gate.
- GitHub Actions runs the cumulative Checkpoint 59 regression suite and the consolidated QA gate before attempting the deferred typecheck/build and Android packaging stages.
- The full project source and existing save format are retained. No gameplay save migration is introduced by this checkpoint.

For the development-stage gate, run `npm run test:checkpoint59` and `npm run qa:stage1`. These checks do not replace the later dependency-backed typecheck, production build, browser/WebGL, or Android device verification.


## Checkpoint 63 — Nexus Printworks
Card manufacturing and limited-edition publishing are available through the Nexus Printworks menu and CYBERCORE OS. Existing saves migrate safely with the feature locked until the facility is purchased. See `V4.0_IMPLEMENTATION_CHECKPOINT_63.md` for scope and QA.
