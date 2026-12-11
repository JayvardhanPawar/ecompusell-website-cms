import test from 'node:test';
import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {mkdtemp,rm,readFile} from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import {fileURLToPath,pathToFileURL} from 'node:url';
test('fresh CMS and website contain no driver or user-guide files',async()=>{
 const root=fileURLToPath(new URL('../',import.meta.url)),dir=await mkdtemp(path.join(os.tmpdir(),'cwc-empty-resources-'));
 try{
  const outfile=path.join(dir,'seeds.mjs');await build({stdin:{contents:"export {seeds} from './lib/cms/data';export {driverFor} from './lib/resource-tools';",resolveDir:path.join(root,'website'),loader:'ts'},bundle:true,platform:'node',format:'esm',outfile});
  const {seeds,driverFor}=await import(pathToFileURL(outfile).href);const docs=seeds().filter(d=>['product','resource'].includes(d.kind));assert(docs.length>0);assert(docs.every(d=>d.draft.downloads.length===0&&d.published.downloads.length===0));
  const legacy=JSON.parse(await readFile(path.join(root,'website/lib/support-models.json'),'utf8'));assert(legacy.every(row=>!row.manual&&Object.values(row.drivers).every(v=>!v)));
  for(const name of ['full-catalogue.json','featured-products.json']){const rows=JSON.parse(await readFile(path.join(root,'website/lib',name),'utf8'));assert(rows.every(row=>Object.values(row.drivers||{}).every(v=>!v)&&!row.manual));}
  assert.equal(driverFor([],'Windows'),undefined);assert.equal(driverFor([{kind:'driver',os:'Windows',title:'Printer package'}],'macOS'),undefined);
 }finally{await rm(dir,{recursive:true,force:true});}
});
