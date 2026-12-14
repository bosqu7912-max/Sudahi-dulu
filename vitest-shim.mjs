// Minimal vitest-compatible shim (describe/it/test/expect/vi/beforeEach/afterEach). NOT a replacement for real Vitest.
const suites = []; let current = { name: '', tests: [], before: [], after: [] }; const root = current; suites.push(root)
export function describe(name, fn) { const prev = current; current = { name: (prev.name ? prev.name + ' > ' : '') + name, tests: [], before: [...prev.before], after: [...prev.after] }; suites.push(current); fn(); current = prev }
export function it(name, fn) { current.tests.push({ name, fn, suite: current }) }
export const test = it
it.skip = test.skip = () => {}
it.each = test.each = (rows) => (name, fn) => { for (const r of rows) it(name.replace(/%[sdij]/g, () => String(Array.isArray(r) ? r[0] : r)), () => fn(...(Array.isArray(r) ? r : [r]))) }
export function beforeEach(fn) { current.before.push(fn) }
export function afterEach(fn) { current.after.push(fn) }
const allMocks = new Set(); const stubbed = new Map()
function makeMock(impl) {
  let current = impl; let once = []
  const f = function (...a) { f.mock.calls.push(a); const r = once.length ? once.shift()(...a) : (current ? current.apply(this, a) : undefined); f.mock.results.push(r); return r }
  f.mock = { calls: [], results: [] }
  f.mockImplementation = fn => { current = fn; return f }
  f.mockImplementationOnce = fn => { once.push(fn); return f }
  f.mockReturnValue = v => { current = () => v; return f }
  f.mockClear = () => { f.mock.calls.length = 0; f.mock.results.length = 0; return f }
  f.mockReset = () => { f.mockClear(); current = undefined; once = []; return f }
  f.__restore = () => {}
  f.mockRestore = () => { f.__restore(); return f }
  allMocks.add(f); return f
}
export const vi = {
  fn: (impl) => makeMock(impl),
  spyOn(obj, key) {
    const orig = obj[key]; const m = makeMock(function (...a) { return orig.apply(this, a) })
    Object.defineProperty(obj, key, { value: m, configurable: true, writable: true })
    m.__restore = () => Object.defineProperty(obj, key, { value: orig, configurable: true, writable: true })
    return m
  },
  stubGlobal(k, v) {
    if (!stubbed.has(k)) stubbed.set(k, Object.getOwnPropertyDescriptor(globalThis, k))
    Object.defineProperty(globalThis, k, { value: v, configurable: true, writable: true, enumerable: true })
  },
  unstubAllGlobals() { for (const [k, d] of stubbed) { if (d) Object.defineProperty(globalThis, k, d); else delete globalThis[k] } stubbed.clear() },
  restoreAllMocks() { for (const m of allMocks) m.mockRestore() },
  useFakeTimers() {}, useRealTimers() {}, resetModules() {},
}
const eq = (a, b) => { if (Object.is(a, b)) return true; if (typeof a !== typeof b || a === null || b === null || typeof a !== 'object') return false; if (Array.isArray(a) !== Array.isArray(b)) return false; const ka = Object.keys(a), kb = Object.keys(b); if (ka.length !== kb.length) return false; return ka.every(k => eq(a[k], b[k])) }
const fmt = v => { try { return JSON.stringify(v) } catch { return String(v) } }
function matchers(actual, neg) {
  const chk = (ok, msg) => { if (neg ? ok : !ok) throw new Error((neg ? 'NOT ' : '') + msg) }
  return {
    toBe: e => chk(Object.is(actual, e), `expected ${fmt(actual)} toBe ${fmt(e)}`),
    toEqual: e => chk(eq(actual, e), `expected ${fmt(actual)} toEqual ${fmt(e)}`),
    toStrictEqual: e => chk(eq(actual, e), `expected ${fmt(actual)} toStrictEqual ${fmt(e)}`),
    toBeTruthy: () => chk(!!actual, `expected ${fmt(actual)} truthy`),
    toBeFalsy: () => chk(!actual, `expected ${fmt(actual)} falsy`),
    toBeNull: () => chk(actual === null, `expected ${fmt(actual)} null`),
    toBeUndefined: () => chk(actual === undefined, `expected ${fmt(actual)} undefined`),
    toBeDefined: () => chk(actual !== undefined, `expected defined`),
    toBeGreaterThan: e => chk(actual > e, `expected ${actual} > ${e}`),
    toBeGreaterThanOrEqual: e => chk(actual >= e, `expected ${actual} >= ${e}`),
    toBeLessThan: e => chk(actual < e, `expected ${actual} < ${e}`),
    toBeLessThanOrEqual: e => chk(actual <= e, `expected ${actual} <= ${e}`),
    toBeCloseTo: (e, d = 2) => chk(Math.abs(actual - e) < Math.pow(10, -d) / 2, `expected ${actual} close to ${e}`),
    toContain: e => chk(actual.includes(e), `expected ${fmt(actual)} to contain ${fmt(e)}`),
    toHaveLength: e => chk(actual.length === e, `expected length ${actual?.length} toHaveLength ${e}`),
    toHaveProperty: (k, ...v) => chk(actual != null && k in Object(actual) && (v.length === 0 || eq(actual[k], v[0])), `expected property ${k}${v.length ? ' = ' + fmt(v[0]) : ''}`),
    toMatch: r => chk(r.test(actual), `expected ${fmt(actual)} toMatch ${r}`),
    toBeInstanceOf: c => chk(actual instanceof c, `expected instanceof ${c?.name}`),
    toThrow: (exp) => { let threw = false, err; try { actual() } catch (e) { threw = true; err = e } const msg = err && err.message; const ok = threw && (exp === undefined || (typeof exp === 'string' ? String(msg).includes(exp) : exp instanceof RegExp ? exp.test(msg) : typeof exp === 'function' ? err instanceof exp : true)); chk(ok, `expected function to throw${exp !== undefined ? ' ' + String(exp) : ''}`) },
    toHaveBeenCalled: () => chk(actual.mock.calls.length > 0, 'expected mock to have been called'),
    toHaveBeenCalledOnce: () => chk(actual.mock.calls.length === 1, `expected 1 call, got ${actual.mock.calls.length}`),
    toHaveBeenCalledTimes: n => chk(actual.mock.calls.length === n, `expected ${n} calls, got ${actual.mock.calls.length}`),
    toHaveBeenCalledWith: (...args) => chk(actual.mock.calls.some(c => eq(c, args)), `expected a call with ${fmt(args)}`),
    toHaveBeenCalledExactlyOnceWith: (...args) => chk(actual.mock.calls.length === 1 && eq(actual.mock.calls[0], args), `expected exactly one call with ${fmt(args)}, calls=${fmt(actual.mock.calls)}`),
    toMatchObject: e => chk(Object.keys(e).every(k => eq(actual?.[k], e[k])), `expected ${fmt(actual)} toMatchObject ${fmt(e)}`),
  }
}
export function expect(actual) { const m = matchers(actual, false); m.not = matchers(actual, true); return m }
export async function runAll(label) {
  let pass = 0, fail = 0; const failures = []
  for (const s of suites) for (const t of s.tests) {
    try { for (const b of t.suite.before) await b(); await t.fn(); for (const a of t.suite.after) await a(); pass++ }
    catch (e) { fail++; failures.push(`${t.suite.name ? t.suite.name + ' > ' : ''}${t.name}: ${e.message}`) }
  }
  console.log(`[${label}] ${pass} passed, ${fail} failed`); failures.forEach(f => console.log('  FAIL', f))
  suites.length = 0; root.tests.length = 0; root.before.length = 0; root.after.length = 0; suites.push(root); current = root
  return fail
}
