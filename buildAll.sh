#!/bin/bash

set -e

for dir in enum mb-fs2 mb-shell mb-win; do
  echo "Building $dir..."
  pushd "$dir" > /dev/null
  pnpm i && pnpm build
  popd > /dev/null
done

echo "finished!"