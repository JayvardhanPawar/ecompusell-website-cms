import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,rm,symlink,stat} from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import {SqlDatabase,nativeSql,PrivateFiles,clientIp,requestOrigin,acquireLease} from '../packages/runtime/index.mjs';

test('parameters stay separate from SQL; duplicate no-ops do not swallow other errors',async()=>{
 const calls=[];const db=new SqlDatabase({execute:async(sql,values)=>{calls.push({sql,values});return [{affectedRows:1,insertId:2}];}});
 const hostile="x'); DROP TABLE tickets;--";
 await db.prepare('INSERT INTO records(key,payload) VALUES(?,?)').bind('key',hostile).run();
 assert.deepEqual(calls[0].values,['key',hostile]);assert(!calls[0].sql.includes(hostile));assert.match(calls[0].sql,/`key`/);
 const sql=nativeSql('INSERT IGNORE INTO worker_locks(id,token) VALUES(?,?)');
 assert.match(sql,/ON DUPLICATE KEY UPDATE `id`=`id`$/);assert(!sql.includes('IGNORE'));
 for(const sql of ['SELECT rowid FROM x','PRAGMA table_info(x)','INSERT INTO x VALUES(?) RETURNING id','INSERT INTO x VALUES(?) ON CONFLICT(id) DO NOTHING'])assert.throws(()=>nativeSql(sql));
 assert.equal(nativeSql("SELECT 'key',`key` FROM x"),"SELECT 'key',`key` FROM x");
});
function transactionalPool({commitError=false}={}){
 const events=[];let balance=0;
 const connection={async beginTransaction(){events.push('begin');},async execute(sql,values){events.push(sql);balance+=Number(values[0]||0);return [{affectedRows:1}];},async commit(){events.push('commit');if(commitError)throw Object.assign(Error('connection lost'),{code:'PROTOCOL_CONNECTION_LOST'});},async rollback(){events.push('rollback');balance=0;},release(){events.push('release');}};
 return {events,get balance(){return balance;},pool:{getConnection:async()=>connection}};
}
test('conflicts roll back all writes and release the connection',async()=>{
 const fixture=transactionalPool(),db=new SqlDatabase(null,()=>fixture.pool);
 await assert.rejects(()=>db.transaction(async tx=>{await tx.prepare('write').bind(9).run();throw Error('version conflict');}),/version conflict/);
 assert.equal(fixture.balance,0);assert.deepEqual(fixture.events,['begin','write','rollback','release']);
});
test('nested batches use the same transaction and commit once',async()=>{
 const fixture=transactionalPool(),db=new SqlDatabase(null,()=>fixture.pool);
 await db.transaction(async tx=>{await tx.batch([tx.prepare('a').bind(2),tx.prepare('b').bind(3)]);});
 assert.equal(fixture.balance,5);assert.deepEqual(fixture.events,['begin','a','b','commit','release']);
});
test('ambiguous commit is not blindly retried',async()=>{
 const fixture=transactionalPool({commitError:true}),db=new SqlDatabase(null,()=>fixture.pool);
 await assert.rejects(()=>db.batch([db.prepare('write').bind(1)]),/connection lost/);
 assert.equal(fixture.events.filter(x=>x==='begin').length,1);
});
test('only deadlocks are retried, with bounded attempts',async()=>{
 let attempts=0;const events=[];const db=new SqlDatabase(null,()=>({getConnection:async()=>({beginTransaction:async()=>{attempts++;},execute:async()=>{throw Object.assign(Error('deadlock'),{code:'ER_LOCK_DEADLOCK'});},rollback:async()=>events.push('rollback'),release:()=>events.push('release')})}));
 await assert.rejects(()=>db.batch([db.prepare('write')]),/deadlock/);assert.equal(attempts,3);assert.equal(events.length,6);
});
test('lease acquisition depends on conditional changed-row count',async()=>{
 for(const changes of [0,1]){
  const db={prepare(sql){return {sql,bind(...values){this.values=values;return this;}};},async batch(statements){assert.match(statements[1].sql,/expires_at<=\?/);assert.deepEqual(statements[1].values,['owner',200,'worker',100]);return [{meta:{changes:0}},{meta:{changes}}];}};
  assert.equal(await acquireLease(db,'worker','owner',200,100),Boolean(changes));
 }
});
test('private upload storage round-trips streams, atomically replaces and rejects public paths',async()=>{
 const dir=await mkdtemp(path.join(os.tmpdir(),'cwc-private-test-'));
 try{
  const files=new PrivateFiles(dir),key='receipt/test-id';
  await files.put(key,new ReadableStream({start(c){c.enqueue(new Uint8Array([1,2,3]));c.close();}}),{httpMetadata:{contentType:'image/png'}});
  const object=await files.get(key);assert.deepEqual([...object.body],[1,2,3]);assert.equal(object.httpMetadata.contentType,'image/png');
  assert.equal((await stat(await files.filename(key))).mode&0o777,0o600);
  await files.put(key,'replacement');assert.equal(await(await files.get(key)).text(),'replacement');
  for(const key of ['../private','/absolute','x\\bad','a\0b'])await assert.rejects(()=>files.get(key),/Invalid file key/);
  const target=await files.filename('symlink');await symlink(await files.filename(key),target);await assert.rejects(()=>files.get('symlink'),/Invalid storage object/);
  for(const name of ['public_html','hbuilds','.next'])await assert.rejects(()=>new PrivateFiles(path.join(dir,name)).directory(),/outside/);
  await assert.rejects(()=>new PrivateFiles(process.cwd()).directory(),/outside/);
  await files.delete(key);assert.equal(await files.get(key),null);
 }finally{await rm(dir,{recursive:true,force:true});}
});
test('trusted IP headers and canonical origin fail closed',()=>{
 const saved={...process.env};
 try{
  delete process.env.TRUSTED_CLIENT_IP_HEADER;
  const req=new Request('https://spoof.invalid',{headers:{'x-real-ip':'192.0.2.1','x-forwarded-for':'192.0.2.1, 192.0.2.2'}});
  assert.equal(clientIp(req),'');process.env.TRUSTED_CLIENT_IP_HEADER='x-real-ip';assert.equal(clientIp(req),'192.0.2.1');process.env.TRUSTED_CLIENT_IP_HEADER='x-forwarded-for';assert.equal(clientIp(req),'');
  process.env.CWC_ENVIRONMENT='staging';process.env.APP_URL='https://service.example.com';assert.equal(requestOrigin(req),'https://service.example.com');
  for(const value of ['http://service.example.com','https://user:password@service.example.com','https://service.example.com/path','https://service.example.com/?x=1']){process.env.APP_URL=value;assert.throws(()=>requestOrigin(req));}
  delete process.env.APP_URL;assert.throws(()=>requestOrigin(req));
 }finally{for(const key of ['APP_URL','CWC_ENVIRONMENT','TRUSTED_CLIENT_IP_HEADER'])if(saved[key]===undefined)delete process.env[key];else process.env[key]=saved[key];}
});
