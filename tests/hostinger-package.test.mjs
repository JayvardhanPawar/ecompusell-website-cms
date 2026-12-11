import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,mkdir,writeFile,symlink,rm,readFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {execFileSync} from 'node:child_process';

const name='website';
test('Hostinger root entry preserves dependencies and assets for '+name,async()=>{
  const dir=await mkdtemp(path.join(tmpdir(),'cwc-package-'));
  try{
    const output=path.join(dir,name+'/.next/standalone');
    const app=path.join(output,name);
    const store=path.join(output,'node_modules/.pnpm/next/node_modules');
    for(const directory of [app+'/node_modules',app+'/.next',store+'/next',store+'/helper',dir+'/'+name+'/scripts',dir+'/'+name+'/public',dir+'/'+name+'/.next/static'])await mkdir(directory,{recursive:true});
    await writeFile(dir+'/'+name+'/scripts/cron.mjs',"console.log('worker-ready')");
    await writeFile(app+'/package.json',JSON.stringify({type:'commonjs'}));
    await writeFile(app+'/server.js',"console.log(require('next'))");
    await writeFile(store+'/next/index.js',"module.exports=require('helper')");
    await writeFile(store+'/helper/index.js','module.exports=42');
    await symlink('../../node_modules/.pnpm/next/node_modules/next',app+'/node_modules/next');
    await writeFile(dir+'/'+name+'/public/logo.svg','logo');
    await writeFile(dir+'/'+name+'/.next/static/test.js','asset');
    execFileSync(process.execPath,[path.resolve('scripts/package-hostinger.mjs')],{cwd:dir});
    assert.equal(execFileSync(process.execPath,[output+'/server.js'],{encoding:'utf8'}).trim(),'42');
    assert.equal(execFileSync(process.execPath,[output+'/cron.mjs'],{encoding:'utf8'}).trim(),'worker-ready');
    assert.equal(await readFile(app+'/public/logo.svg','utf8'),'logo');
    assert.equal(await readFile(app+'/.next/static/test.js','utf8'),'asset');
  }finally{await rm(dir,{recursive:true,force:true});}
});
