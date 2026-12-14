/** Apply a multi-domain restore as one logical transaction.
 * Every attempted step is rolled back in reverse order if it rejects or throws.
 */
export type RestoreStep = { apply: () => boolean; rollback: () => void }

export function applyRestoreTransaction(steps: RestoreStep[]): boolean {
  const attempted: RestoreStep[] = []
  try {
    for (const step of steps) {
      attempted.push(step)
      if (!step.apply()) throw new Error('Restore step rejected')
    }
    return true
  } catch {
    for (let i = attempted.length - 1; i >= 0; i--) {
      try { attempted[i].rollback() } catch { /* best-effort rollback; continue restoring earlier domains */ }
    }
    return false
  }
}
