// Explicit opt-in: run only against an empty disposable website test database.
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdtemp,rm} from 'node:fs/promises';
import {build} from 'esbuild';
import os from 'node:os';
import path from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {database} from '../packages/runtime/index.mjs';
globalThis.fetch=async()=>{throw Error('External HTTP is disabled during database integration tests');};
const root=fileURLToPath(new URL('../',import.meta.url));
if(!['local','staging'].includes(process.env.CWC_ENVIRONMENT))throw Error('Use an isolated test environment');
if(!/^cwc_test_[a-z0-9_]+$/.test(process.env.WEBSITE_TEST_DB||''))throw Error('Supply a disposable cwc_test_* database; no production targets');
process.env.DB_NAME=process.env.WEBSITE_TEST_DB;
const dir=await mkdtemp(path.join(os.tmpdir(),'cwc-mysql-check-'));
const runtime=path.join(root,'packages/runtime/index.mjs');
async function compile(app,contents){const outfile=path.join(dir,app+'.mjs');await build({stdin:{contents,resolveDir:path.join(root,app),loader:'ts'},bundle:true,platform:'node',format:'esm',banner:{js:"import {createRequire} from 'node:module';const require=createRequire(import.meta.url);"},outfile,tsconfig:path.join(root,app,'tsconfig.json'),plugins:[{name:'test-server',setup(b){b.onResolve({filter:/^server-only$/},()=>({path:'server-only',namespace:'test'}));b.onLoad({filter:/.*/,namespace:'test'},()=>({contents:'export {}'}));b.onResolve({filter:/^@cwc\/runtime$/},()=>({path:runtime,external:true}));}}]});return import(pathToFileURL(outfile).href);}
function migrate(app,name){const r=spawnSync(process.execPath,['scripts/migrate.mjs'],{cwd:path.join(root,app),env:{...process.env,DB_NAME:name},encoding:'utf8'});if(r.status!==0)throw Error('Test migration failed: '+r.stderr);}
const db=database();
try{
 process.env.UPLOAD_ROOT=path.join(dir,'uploads');
 migrate('website',process.env.WEBSITE_TEST_DB);
 assert.equal((await db.prepare('SELECT COUNT(*) AS n FROM website_enquiries').first()).n,0,'Test database must start empty');
 const web=await compile('website',"export {documents,getPublished} from './lib/cms/store';export {POST} from './app/api/enquiries/route';");
 assert((await web.documents()).length>20);assert((await web.getPublished('form:quote')).fields.length>0);
 const id=crypto.randomUUID(),payload={kind:'quote',requestId:id,name:'CI Test',email:'ci@example.invalid',company:'CI',city:'Pune',quantity:1,requirement:'Disposable integration check',model:'CWC 4500s'};
 const origin=process.env.APP_URL||'https://staging.example.com';
 const request=()=>new Request(origin+'/api/enquiries',{method:'POST',headers:{origin,'Content-Type':'application/json'},body:JSON.stringify(payload)});
 const response=await web.POST(request());assert.equal(response.status,201,JSON.stringify(await response.clone().json()));
 const result=await response.json(),retry=await web.POST(request());assert.equal((await retry.json()).reference,result.reference);
 assert.equal((await db.prepare('SELECT COUNT(*) AS n FROM website_enquiries WHERE request_id=?').bind(id).first()).n,1);
 console.log('PASS MySQL CMS seeded content, real enquiry API and idempotent retry');
}finally{await db.close();await rm(dir,{recursive:true,force:true});}
