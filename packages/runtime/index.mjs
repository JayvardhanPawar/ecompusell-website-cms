import mysql from 'mysql2/promise';
import {mkdir,readFile,writeFile,rename,realpath,unlink,lstat,readdir,open} from 'node:fs/promises';
import {createReadStream} from 'node:fs';
import {Readable} from 'node:stream';
import path from 'node:path';
import {createHash,randomUUID} from 'node:crypto';
import {isIP} from 'node:net';

export const env=process.env;
const poolRegistry=Symbol.for('cwc.mysql.pools');
const pools=globalThis[poolRegistry]??=new Map();
function integer(value,fallback,min,max){const n=Number(value??fallback);if(!Number.isInteger(n)||n<min||n>max)throw Error('Invalid server resource limit');return n;}
function pool(){
 const required=['DB_HOST','DB_NAME','DB_USER','DB_PASSWORD'];
 if(required.some(k=>!env[k]))throw Error('MySQL server configuration is missing');
 const name=env.DB_HOST+'|'+env.DB_NAME+'|'+env.DB_USER;
 if(!pools.has(name))pools.set(name,mysql.createPool({host:env.DB_HOST,port:integer(env.DB_PORT,3306,1,65535),user:env.DB_USER,password:env.DB_PASSWORD,database:env.DB_NAME,connectionLimit:integer(env.DB_POOL_LIMIT,5,1,15),maxIdle:2,idleTimeout:60000,waitForConnections:true,queueLimit:50,connectTimeout:10000,charset:'utf8mb4',timezone:'Z',supportBigNumbers:true,multipleStatements:false,flags:'-FOUND_ROWS',...(env.DB_SSL==='true'?{ssl:{rejectUnauthorized:true}}:{})}));
 return pools.get(name);
}
// Preserve the small prepared-query API while executing native MySQL statements.
// INSERT IGNORE is restricted to duplicate-key no-ops; other data errors must fail.
export function nativeSql(sql){
 if(/\bON\s+CONFLICT\b|\bRETURNING\b|\bPRAGMA\b|\browid\b/i.test(sql))throw Error('Non-MySQL statement in application');
 let query=sql;
 if(/^\s*INSERT IGNORE INTO\s+\w+\s*\(/i.test(query)){
  const column=query.match(/^\s*INSERT IGNORE INTO\s+\w+\s*\(\s*([a-z_]+)/i)?.[1];
  query=query.replace('INSERT IGNORE INTO','INSERT INTO')+` ON DUPLICATE KEY UPDATE \`${column}\`=\`${column}\``;
 }
 return query.replace(/'(?:[^'\\]|\\.|'')*'|`[^`]*`|\bkey\b/gi,(t,offset)=>t.toLowerCase()==='key'&&!/\b(?:DUPLICATE|PRIMARY|FOREIGN|UNIQUE)\s+$/i.test(query.slice(0,offset))?'`key`':t);
}
export class SqlStatement{
 constructor(db,sql,values=[]){this.db=db;this.sql=nativeSql(sql);this.values=values;}
 bind(...values){return new SqlStatement(this.db,this.sql,values.map(v=>v===undefined?null:typeof v==='boolean'?Number(v):v));}
 async all(){return this.db.execute(this.sql,this.values);}
 async first(column){const {results}=await this.all();const row=results[0]??null;return column&&row?row[column]:row;}
 async run(){return this.all();}
}
export class SqlDatabase{
 constructor(connection=null,poolFactory=pool){this.connection=connection;this.poolFactory=poolFactory;}
 prepare(sql){return new SqlStatement(this,sql);}
 async execute(sql,values=[]){const executor=this.connection||this.poolFactory();const [rows]=await executor.execute(sql,values);return {results:Array.isArray(rows)?rows:[],meta:{changes:Array.isArray(rows)?0:rows.affectedRows,last_row_id:Array.isArray(rows)?0:rows.insertId},success:true};}
 async transaction(work){
  if(this.connection)return work(this);
  for(let attempt=0;;attempt++){
   const connection=await this.poolFactory().getConnection();
   try{await connection.beginTransaction();const result=await work(new SqlDatabase(connection,this.poolFactory));await connection.commit();return result;}
   catch(e){await connection.rollback().catch(()=>{});if(!['ER_LOCK_DEADLOCK','CWC_INITIALIZATION_RACE'].includes(e.code)||attempt>=2)throw e;}
   finally{connection.release();}
  }
 }
 async batch(statements){return this.transaction(async tx=>{const results=[];for(const statement of statements)results.push(await tx.execute(statement.sql,statement.values));return results;});}
 async close(){if(this.connection)return;await this.poolFactory().end();}
}
let singleton;
export const database=()=>singleton??=new SqlDatabase();
export async function acquireLease(db,id,token,expires,now=Date.now()){
 const r=await db.batch([db.prepare('INSERT IGNORE INTO worker_locks(id,token,expires_at) VALUES(?,?,0)').bind(id,''),db.prepare('UPDATE worker_locks SET token=?,expires_at=? WHERE id=? AND expires_at<=?').bind(token,expires,id,now)]);return !!r.at(-1).meta.changes;
}

export class PrivateFiles{
 constructor(root=env.UPLOAD_ROOT){this.root=root;}
 async directory(){
  if(!this.root||!path.isAbsolute(this.root))throw Error('Set an absolute private UPLOAD_ROOT outside the deployment directory');
  await mkdir(this.root,{recursive:true,mode:0o700});const root=await realpath(this.root);const cwd=await realpath(process.cwd());
  if(root===cwd||root.startsWith(cwd+path.sep)||root.split(path.sep).some(part=>['public_html','hbuilds','.next'].includes(part)))throw Error('Uploads must be outside the app and public document roots');
  return root;
 }
 async filename(key){if(typeof key!=='string'||!key||key.length>500||key.includes('..')||key.includes('\\')||key.startsWith('/')||/[\x00-\x1f]/.test(key))throw Error('Invalid file key');return path.join(await this.directory(),createHash('sha256').update(key).digest('hex')+'.json');}
 async inboxDirectory(){
  const root=await this.directory(),inbox=path.join(root,'driver-inbox');
  await mkdir(inbox,{recursive:true,mode:0o700});
  const resolved=await realpath(inbox);
  if(!resolved.startsWith(root+path.sep))throw Error('Invalid private driver inbox');
  return resolved;
 }
 async listInbox(){
  const dir=await this.inboxDirectory(),items=[];
  for(const entry of await readdir(dir,{withFileTypes:true})){
   if(!entry.isFile()||!entry.name.toLowerCase().endsWith('.zip')||!/^[A-Za-z0-9][A-Za-z0-9._ -]{0,180}\.zip$/i.test(entry.name))continue;
   const file=path.join(dir,entry.name),meta=await lstat(file);
   if(meta.isFile()&&!meta.isSymbolicLink()&&meta.size>0&&meta.size<=2*1024*1024*1024)items.push({name:entry.name,size:meta.size});
  }
  return items.sort((a,b)=>a.name.localeCompare(b.name));
 }
 async inboxInfo(name){
  if(typeof name!=='string'||!/^[A-Za-z0-9][A-Za-z0-9._ -]{0,180}\.zip$/i.test(name))return null;
  const filename=path.join(await this.inboxDirectory(),name);
  let meta;
  try{meta=await lstat(filename);}catch(e){if(e?.code==='ENOENT')return null;throw e;}
  if(!meta.isFile()||meta.isSymbolicLink()||meta.size<=0||meta.size>2*1024*1024*1024)return null;
  return {name,size:meta.size,stream:(start=0,end=meta.size-1)=>Readable.toWeb(createReadStream(filename,{start,end}))};
 }
 async binaryFilename(key){
  if(typeof key!=='string'||!/^driver-binaries\/[a-f0-9-]{36}\.zip$/i.test(key))throw Error('Invalid driver package key');
  return path.join(await this.directory(),createHash('sha256').update(key).digest('hex')+'.bin');
 }
 async importInbox(name,key){
  if(typeof name!=='string'||!/^[A-Za-z0-9][A-Za-z0-9._ -]{0,180}\.zip$/i.test(name))throw Error('Invalid driver filename');
  const dir=await this.inboxDirectory(),source=path.join(dir,name),meta=await lstat(source);
  if(!meta.isFile()||meta.isSymbolicLink()||meta.size<=0||meta.size>2*1024*1024*1024)throw Error('Driver must be a ZIP file up to 2 GB');
  const handle=await open(source,'r');
  try{const magic=Buffer.alloc(4);const {bytesRead}=await handle.read(magic,0,4,0);if(bytesRead<4||magic[0]!==80||magic[1]!==75||![[3,4],[5,6],[7,8]].some(([a,b])=>magic[2]===a&&magic[3]===b))throw Error('Driver package must be a valid ZIP file');}
  finally{await handle.close();}
  const target=await this.binaryFilename(key);
  await rename(source,target);
  return {size:meta.size};
 }
 async binaryInfo(key){
  if(typeof key!=='string'||!key.startsWith('driver-binaries/'))return null;
  const filename=await this.binaryFilename(key);
  let meta;try{meta=await lstat(filename);}catch(e){if(e.code==='ENOENT')return null;throw e;}
  if(!meta.isFile()||meta.isSymbolicLink())throw Error('Invalid private driver object');
  return {size:meta.size,stream:(start,end)=>Readable.toWeb(createReadStream(filename,{start,end}))};
 }
 async restoreInbox(name,key){
  if(typeof name!=='string'||!/^[A-Za-z0-9][A-Za-z0-9._ -]{0,180}\.zip$/i.test(name))throw Error('Invalid driver filename');
  const source=path.join(await this.inboxDirectory(),name),target=await this.binaryFilename(key);
  try{await lstat(source);throw Error('Inbox already contains a file with that name');}catch(e){if(e.code!=='ENOENT')throw e;}
  await rename(target,source);
 }
 async deleteBinary(key){await unlink(await this.binaryFilename(key)).catch(e=>{if(e.code!=='ENOENT')throw e;});}
 async put(key,input,options={}){
  const filename=await this.filename(key);let bytes;if(input instanceof ReadableStream){const reader=input.getReader(),chunks=[];let size=0;try{for(;;){const {value,done}=await reader.read();if(done)break;size+=value.byteLength;if(size>40*1024*1024){await reader.cancel();throw Error('File exceeds storage limit');}chunks.push(Buffer.from(value));}bytes=Buffer.concat(chunks);}finally{reader.releaseLock();}}else bytes=input instanceof ArrayBuffer?Buffer.from(input):typeof input==='string'?Buffer.from(input):Buffer.from(input);
  if(bytes.length>40*1024*1024)throw Error('File exceeds storage limit');
  const value=JSON.stringify({key,type:options.httpMetadata?.contentType||'application/octet-stream',body:bytes.toString('base64')});
  const temp=filename+'.'+randomUUID()+'.tmp';try{await writeFile(temp,value,{mode:0o600,flag:'wx'});await rename(temp,filename);}finally{await unlink(temp).catch(e=>{if(e.code!=='ENOENT')throw e;});}
 }
 async get(key){
  const filename=await this.filename(key);let raw;try{const stat=await lstat(filename);if(!stat.isFile()||stat.isSymbolicLink())throw Error('Invalid storage object');raw=await readFile(filename,'utf8');}catch(e){if(e.code==='ENOENT')return null;throw e;}
  const object=JSON.parse(raw);if(object.key!==key)throw Error('Storage key mismatch');const bytes=Buffer.from(object.body,'base64');
  return {body:new Uint8Array(bytes),size:bytes.length,httpMetadata:{contentType:object.type},async arrayBuffer(){return bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength);},async text(){return bytes.toString('utf8');},async json(){return JSON.parse(bytes.toString('utf8'));}};
 }
 async delete(key){await unlink(await this.filename(key)).catch(e=>{if(e.code!=='ENOENT')throw e;});}
}
// Only trust the exact single-IP header confirmed for the deployed reverse proxy.
// Unverified headers are not used to fabricate an end-user IP.
export function clientIp(req){const header=env.TRUSTED_CLIENT_IP_HEADER;if(!header||!['x-real-ip','cf-connecting-ip','x-forwarded-for'].includes(header))return '';const value=req.headers.get(header)?.trim()||'';return isIP(value)?value:'';}
export function requestOrigin(req){
 const configured=env.APP_URL;
 if(configured){const url=new URL(configured);if(url.username||url.password||url.search||url.hash||url.pathname!=='/'||(url.protocol!=='https:'&&!(env.CWC_ENVIRONMENT==='local'&&url.protocol==='http:'&&['localhost','127.0.0.1'].includes(url.hostname))))throw Error('Invalid APP_URL');return url.origin;}
 if(env.CWC_ENVIRONMENT==='local')return new URL(req.url).origin;
 throw Error('Set the canonical HTTPS APP_URL for this application');
}
