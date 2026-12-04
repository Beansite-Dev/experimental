#!/bin/bash
cd mb-fs2
corepack use pnpm@latest
pnpm up
cd ../mb-shell
corepack use pnpm@latest
pnpm up
cd ../mb-win
corepack use pnpm@latest
pnpm up
cd ../mb-test
corepack use pnpm@latest
pnpm up
./buildAll.sh