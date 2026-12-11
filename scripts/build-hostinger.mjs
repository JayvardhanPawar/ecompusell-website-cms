import {spawnSync} from 'node:child_process';
import {existsSync} from 'node:fs';
import path from 'node:path';

const app='website';

const candidates=[
 path.resolve(app,'node_modules/next/dist/bin/next'),
 path.resolve('node_modules/next/dist/bin/next')
];
const nextBin=candidates.find(existsSync);
if(!nextBin)throw Error('Next.js is not installed. Install workspace dependencies before building.');

for(const [args,cwd] of [
 [[nextBin,'build','--webpack'],path.resolve(app)],
 [[path.resolve('scripts/package-hostinger.mjs')],process.cwd()]
]){
 const result=spawnSync(process.execPath,args,{cwd,stdio:'inherit',env:process.env});
 if(result.error)throw result.error;
 if(result.status!==0)process.exit(result.status??1);
}
