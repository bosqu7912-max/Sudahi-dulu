# Quarantined legacy tests (Checkpoint 68)

These four test files exercise the retired platformer game (floating islands, cores, drones, Rapier player, look/jump
tutorial) that was replaced by the shop simulator. They were never in the previous Vitest include list. They are kept
on disk and excluded from `vite.config.ts` (`test.exclude`), `tsconfig.json` (`exclude`) and `tools/run-all-offline.mjs`.

| File | Why it cannot pass today |
|---|---|
| level.test.ts | `ISLANDS`, `planStones`, `rng` no longer exist anywhere in the project |
| player-jump.test.ts | `player.ts` imports `../engine/physics` (path does not exist); Player/Rapier unreachable from `main.ts` |
| tuning.test.ts | imports legacy `Player`/`Physics`; only its pure `tuning` assertions are still relevant |
| game-tutorial.test.ts | targets a `Game` look/jump tutorial (`tutorial`, `cam`, `cores`, `drones`) that `game.ts` no longer has |

Owner decision needed: port (e.g. split the pure `tuning` assertions from tuning.test.ts) or retire. Unquarantine by
removing the entries from the three places above.
