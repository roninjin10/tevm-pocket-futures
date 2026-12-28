import { build } from 'esbuild'
import {cpSync,rmSync} from 'node:fs'
rmSync('dist',{recursive:true,force:true})
cpSync('public','dist',{recursive:true})
cpSync('node_modules/@fontsource-variable/dm-sans/files/dm-sans-latin-wght-normal.woff2','dist/dm.woff2')
await build({entryPoints:['src/app.mjs','src/worker.mjs'],bundle:true,outdir:'dist',platform:'browser',
  format:'esm',target:'es2022',inject:['./scripts/globals.js'],define:{global:'globalThis'},minify:true,logLevel:'info',legalComments:'linked'})
