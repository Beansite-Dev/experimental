// tsdown.config.ts
import { defineConfig } from 'tsdown'
export default defineConfig({
  entry:'src/index.ts',
  format:'esm',dts:true,
  inputOptions: {
    moduleTypes: {
      '.txt': 'text',
    },
  },
  external:['react','react-dom','react/jsx-runtime','jotai'],
});