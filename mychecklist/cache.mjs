import {readdirSync,readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {VERSION,BUILD} from '../docs/mychecklist/model.js';
import {fileURLToPath} from 'node:url';
const dir=fileURLToPath(new URL('../docs/mychecklist/',import.meta.url));
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
const assets=Object.fromEntries(readdirSync(dir,{recursive:true}).filter(f=>/\.(?:js|ttf|svg|png|webp|webmanifest|html|css)$/.test(f)&&f!=='sw.js').sort().map(f=>[f,hash(readFileSync(dir+f))]));
const template=readFileSync(new URL('offline-worker.js',import.meta.url),'utf8');
const version=hash(JSON.stringify(assets)+template).slice(0,15);
const meta={version:VERSION,build:BUILD,notes:readFileSync(new URL('notes.txt',import.meta.url),'utf8').trim()};
const code='const HASHES='+JSON.stringify(assets)+', META='+JSON.stringify(meta)+', KEY="mychecklist-cache-'+version+'";\n'+template;
if(process.argv.includes('--check')){if(readFileSync(dir+'sw.js','utf8')!==code)throw Error('Rebuild the service worker with node mychecklist/cache.mjs')}
else writeFileSync(dir+'sw.js',code);

