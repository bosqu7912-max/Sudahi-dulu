
import { loadEnv } from 'vite'
import { defineConfig } from 'vitest/config'

// Relative base keeps production output portable; the Session owns preview HOST/PORT.
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, '.', ['HOST', 'PORT'])
  const port = Number(env.PORT ?? 3000)
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('Invalid PORT')
  return {
    base: './',
    plugins: [],
    server: {
      host: env.HOST ?? '127.0.0.1', port, strictPort: true,
      allowedHosts: ['.manuspre.computer', '.manus.computer', '.manus-asia.computer', '.manuscomputer.ai', '.manusvm.computer', 'localhost', '127.0.0.1'],
    },
    build: { target: 'es2022', assetsInlineLimit: 0, chunkSizeWarningLimit: 4600, sourcemap: false },
    // Run every test file in the project (previously a hand-maintained whitelist silently skipped ~20 files).
    // level/game-tutorial/player-jump/tuning tests target the retired platformer (islands, cores, drones, Rapier
    // player, look/jump tutorial) whose modules no longer exist or are unreachable from main.ts. They are preserved
    // on disk, NOT deleted, but excluded until the owner ports or retires them. See CP68_LEGACY_TESTS.md.
    test: { environment: 'node', include: ['*.test.{ts,mjs}', 'tests/**/*.test.{ts,mjs}'], exclude: ['node_modules/**', 'dist/**', 'android/**', 'level.test.ts', 'game-tutorial.test.ts', 'player-jump.test.ts', 'tuning.test.ts'] },
  }
})
