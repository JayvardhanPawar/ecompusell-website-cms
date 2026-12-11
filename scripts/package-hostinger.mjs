import {cp, readdir, writeFile} from 'node:fs/promises';
import path from 'node:path';

// Hostinger starts server.js at the standalone root, while Next traces this
// workspace with the application one directory below that root.
const name='website';
const app=path.resolve(name);
const output=path.join(app,'.next/standalone');
const nested=path.join(output,name);
for(const name of await readdir(nested)){
  if(name==='node_modules'||name==='server.js')continue;
  await cp(path.join(nested,name),path.join(output,name),{recursive:true,force:true});
}
// Keep the original nested server and pnpm dependency graph together.
await writeFile(path.join(output,'server.js'),`import './${name}/server.js';\n`);
await writeFile(path.join(output,'package.json'),JSON.stringify({type:'module'}));
await cp(path.join(app,'public'),path.join(output,'public'),{recursive:true,force:true});
await cp(path.join(app,'.next/static'),path.join(output,'.next/static'),{recursive:true,force:true});

await cp(path.join(app,'public'),path.join(nested,'public'),{recursive:true,force:true});
await cp(path.join(app,'.next/static'),path.join(nested,'.next/static'),{recursive:true,force:true});

// Native-only worker survives redeploys and does not depend on removed source/node_modules.
await cp(path.join(app,'scripts/cron.mjs'),path.join(output,'cron.mjs'));
