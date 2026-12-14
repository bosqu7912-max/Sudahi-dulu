#!/bin/sh
# Offline test runner (Node type-transform + vitest shim). Real Vitest remains the authoritative runner.
cd "$(dirname "$0")/.." && exec node --experimental-transform-types --disable-warning=ExperimentalWarning --import ./tools/register.mjs tools/run-tests.mjs "$@"
