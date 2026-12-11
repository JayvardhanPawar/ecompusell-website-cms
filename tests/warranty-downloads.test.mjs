import test from 'node:test';
import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {mkdtemp,rm} from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import {fileURLToPath,pathToFileURL} from 'node:url';
const root=fileURLToPath(new URL('../',import.meta.url)),dir=await mkdtemp(path.join(os.tmpdir(),'cwc-download-test-'));
const storage=path.join(root,'website/lib/support-storage.ts'),calls=[];
let row;
globalThis.__downloadFixture={getSupportStorage:()=>{calls.push('storage');throw Error('Unexpected storage access');}};
const outfile=path.join(dir,'fixture.mjs');
await build({stdin:{contents:"export {remainingWarranty} from './lib/warranty-duration';export {codeHash,correctCode,publicDownloads} from './lib/downloads';export {POST} from './app/api/downloads/route';",resolveDir:path.join(root,'website'),loader:'ts'},bundle:true,platform:'node',format:'esm',outfile,tsconfig:path.join(root,'website/tsconfig.json'),plugins:[{name:'isolated-storage',setup(b){b.onResolve({filter:/support-storage$/},()=>({path:storage,namespace:'fixture'}));b.onLoad({filter:/.*/,namespace:'fixture'},()=>({contents:'export const getSupportStorage=()=>globalThis.__downloadFixture.getSupportStorage();'}));b.onResolve({filter:/^@cwc\/runtime$/},()=>({path:path.join(root,'packages/runtime/index.mjs'),external:true}));}}]});
const {remainingWarranty,codeHash,correctCode,publicDownloads,POST}=await import(pathToFileURL(outfile).href);
test.after(async()=>{delete globalThis.__downloadFixture;await rm(dir,{recursive:true,force:true});});
test('remaining warranty uses calendar months, leap dates and expired/unverified states',()=>{
 assert.deepEqual(remainingWarranty('2028-02-15','2026-10-15'),{years:1,months:4,days:0});
 assert.deepEqual(remainingWarranty('2027-02-28','2027-01-31'),{years:0,months:1,days:0});
 assert.deepEqual(remainingWarranty('2025-02-28','2024-02-29'),{years:1,months:0,days:0});
 assert.deepEqual(remainingWarranty('2026-10-20','2026-10-15'),{years:0,months:0,days:5});
 assert.deepEqual(remainingWarranty('2026-10-14','2026-10-15'),{years:0,months:0,days:0});
 assert.deepEqual(remainingWarranty('2028-01-01','2026-10-15','2027-01-01'),{years:1,months:0,days:0});
 assert.equal(remainingWarranty('2027-02-30','2026-10-15'),null);
});
test('each file code has a salted hash; direct legacy driver links are not published',()=>{
 const a=codeHash('ManuallySharedCode12'),b=codeHash('ManuallySharedCode12');assert.notEqual(a.hash,b.hash);assert(correctCode('ManuallySharedCode12',a.salt,a.hash));assert(!correctCode('wrong',a.salt,a.hash));
 const d=publicDownloads({downloads:[{kind:'driver',url:'https://old.example/file.zip'},{kind:'guide',url:'/api/cms/media?id=old'},{kind:'driver',url:'/downloads/12345678-1234-1234-1234-123456789abc'},{kind:'brochure',url:'/brochure.pdf'}]});assert.equal(d.downloads.length,2);assert(!JSON.stringify(d).includes('old.example'));
});
test('cross-origin, malformed and throttled requests never access protected bytes',async()=>{
 const saved=process.env.APP_URL;process.env.APP_URL='https://staging.example.com';
 try{
  const request=(origin,code='TestDownloadCode12')=>new Request('https://staging.example.com/api/downloads',{method:'POST',headers:{origin,'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({id:'12345678-1234-1234-1234-123456789abc',code})});
  assert.equal((await POST(request('https://evil.invalid'))).status,403);assert.equal(calls.length,0);
  assert.equal((await POST(request('https://staging.example.com','bad'))).status,403);assert.equal(calls.length,0);
  globalThis.__downloadFixture.getSupportStorage=()=>({db:{async transaction(){return false;}}});
  assert.equal((await POST(request('https://staging.example.com'))).status,429);
  const hash=codeHash('TestDownloadCode12');row={object_key:'private',name:'driver.zip',salt:hash.salt,code_hash:hash.hash};
  let reads=0;globalThis.__downloadFixture.getSupportStorage=()=>({db:{async transaction(){return true;},prepare(){return {bind(){return this;},async first(){return row;}};}},bucket:{async get(){reads++;return {body:new Uint8Array([1,2,3]),size:3,httpMetadata:{contentType:'application/zip'}};}}});
  assert.equal((await POST(request('https://staging.example.com','WrongDownloadCode'))).status,403);assert.equal(reads,0);
  const response=await POST(request('https://staging.example.com'));assert.equal(response.status,200);assert.equal(response.headers.get('Cache-Control'),'private, no-store');assert.equal(response.headers.get('Content-Disposition'),'attachment; filename="driver.zip"');assert.deepEqual([...new Uint8Array(await response.arrayBuffer())],[1,2,3]);
 }finally{if(saved===undefined)delete process.env.APP_URL;else process.env.APP_URL=saved;}
});

test('product downloads expose a direct URL while Support keeps the code form',()=>{
 const url='/downloads/12345678-1234-1234-1234-123456789abc';
 assert.equal(publicDownloads({downloads:[{kind:'driver',url}]},true).downloads[0].productUrl,'/api/downloads/product?id=12345678-1234-1234-1234-123456789abc');
 assert.equal(publicDownloads({downloads:[{kind:'driver',url}]}).downloads[0].productUrl,undefined);
});
