#!/usr/bin/env bash
set -e

for d in enum mb-fs2 mb-shell mb-win mb-test; do
  (cd "$d" && corepack use pnpm@latest && pnpm up)
done

(cd mb-test && ./buildAll.sh)