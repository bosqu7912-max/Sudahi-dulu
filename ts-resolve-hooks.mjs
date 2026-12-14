// Offline test harness hooks: resolve extensionless relative imports to .ts / .json so
// Node's built-in type stripping can execute pure-logic modules without vite/vitest.
import { existsSync } from 'node:fs'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { dirname, resolve as pathResolve } from 'node:path'

export async function resolve(specifier, context, nextResolve) {
  if (specifier === 'vitest') {
    return { url: pathToFileURL(pathResolve(dirname(fileURLToPath(import.meta.url)), 'vitest-shim.mjs')).href, shortCircuit: true }
  }
  if ((specifier.startsWith('./') || specifier.startsWith('../')) && context.parentURL?.startsWith('file:')) {
    const base = dirname(fileURLToPath(context.parentURL))
    const full = pathResolve(base, specifier)
    for (const ext of ['', '.ts', '.mjs', '.js', '.json']) {
      if (ext && existsSync(full + ext)) return nextResolve(pathToFileURL(full + ext).href, context)
    }
  }
  return nextResolve(specifier, context)
}

// Vite imports JSON natively; Node requires import attributes. Emulate Vite's default-export JSON.
import { readFileSync } from 'node:fs'
export async function load(url, context, nextLoad) {
  if (url.startsWith('file:') && url.endsWith('.json')) {
    return { format: 'module', source: `export default ${readFileSync(fileURLToPath(url), 'utf8')}`, shortCircuit: true }
  }
  return nextLoad(url, context)
}
