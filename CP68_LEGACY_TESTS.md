# Quarantined legacy tests (reviewed at Checkpoint 69)

These four test files exercise the retired platformer game (floating islands, cores, drones, Rapier player, look/jump
tutorial) that was replaced by the shop simulator. They remain on disk and are explicitly excluded from
`vite.config.ts` (`test.exclude`) and `tsconfig.json` (`exclude`).

| File | Why it cannot pass today |
|---|---|
| level.test.ts | `ISLANDS`, `planStones`, `rng` no longer exist anywhere in the project |
| player-jump.test.ts | `player.ts` imports `../engine/physics` (path does not exist); Player/Rapier unreachable from `main.ts` |
| tuning.test.ts | imports legacy `Player`/`Physics`; only its pure `tuning` assertions are still relevant |
| game-tutorial.test.ts | targets a `Game` look/jump tutorial (`tutorial`, `cam`, `cores`, `drones`) that `game.ts` no longer has |

Checkpoint 69 keeps these files intact and quarantined. They target a retired platformer rather than the current
offline card-shop game; re-enabling them would require restoring or porting removed platformer systems, not repairing
the current simulator. No game systems were reintroduced to make these historical tests pass. The current native
Vitest suite runs every non-quarantined project test.
