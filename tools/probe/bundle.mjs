// npm ci && npm run build here only when changing scene.js or the pinned dependencies.
import { build } from 'esbuild';
import { gzipSync } from 'node:zlib';
import { readFileSync, writeFileSync } from 'node:fs';
const r = await build({entryPoints:['scene.js'],bundle:true,format:'esm',write:false,minify:true,target:'es2020',legalComments:'inline'});
const license=readFileSync('node_modules/three/LICENSE','utf8');
const code=gzipSync(r.outputFiles[0].contents,{level:9}).toString('base64');
writeFileSync('../../src/3a6-probedata.js','/* Generated from tools/probe/scene.js. Three.js r180\n'+license+'*/\nconst CITY_PROBE_DATA = "' + code + '";\n');
