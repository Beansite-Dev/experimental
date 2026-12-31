// tsdown.config.ts
import { defineConfig } from 'tsdown'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, resolve } from 'node:path'
const __dirname=dirname(fileURLToPath(import.meta.url));
const bpkgSource=readFileSync(resolve(__dirname,'../bpkg/repo/bpkg/src/bpkg.js'),'utf8');
const bpkgPkg=readFileSync(resolve(__dirname,'../bpkg/repo/bpkg/src/pkg.json'),'utf8');
const wmStyle=readFileSync(resolve(__dirname,'../mb-win/src/style.scss'),'utf8');
export default defineConfig({
  entry:'src/index.ts',
  format:'esm',dts:true,
  inputOptions: {
    moduleTypes: {
      '.txt': 'text',
    },
  },
  define: {
    __BPKG_SOURCE__:JSON.stringify(bpkgSource),
    __BPKG_PKG__:JSON.stringify(bpkgPkg),
    __WM_STYLE__:JSON.stringify(wmStyle),
  },
  external:['react','react-dom','react/jsx-runtime','jotai'],
});