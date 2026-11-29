import { defineConfig } from 'tsdown'
export default defineConfig({
  entry:['src/index.ts'],
  format:['esm'],
  platform:'neutral',
  dts:true,
  clean:true,
  deps:{
    neverBundle:['react','motion','react-rnd','zod','react-dom','react/jsx-runtime','jotai',/^jotai\//,/^sass/],
    dts:{
      neverBundle:['zod'],
    },
  },
})