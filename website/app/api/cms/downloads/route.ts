import {session,admin,origin,reply,fail,CmsError} from '@/lib/cms/auth';
import {getSupportStorage} from '@/lib/support-storage';
import {codeHash} from '@/lib/downloads';
export async function POST(req:Request){let key='',saved=false;try{
 origin(req);const actor=await session(req);admin(actor);
 let size=0;const stream=req.body?.pipeThrough(new TransformStream({transform(chunk,c){size+=chunk.byteLength;if(size>40*1024*1024+16000)throw Error('File too large');c.enqueue(chunk);}}));
 if(!stream)throw new CmsError('Upload a ZIP driver package or PDF user guide');
 let form:FormData;try{form=await new Response(stream,{headers:{'Content-Type':req.headers.get('content-type')||''}}).formData();}catch{throw new CmsError('Use a file up to 40 MB');}
 const file=form.get('file'),code=String(form.get('code')||''),kind=String(form.get('kind')||'');
 if(!(file instanceof File)||!file.size||file.size>40*1024*1024||!['driver','guide'].includes(kind)||code.length<8||code.length>128||code.trim()!==code)throw new CmsError('Select driver/user guide and enter a file code of 8–128 characters');
 const bytes=new Uint8Array(await file.slice(0,5).arrayBuffer());const pdf=String.fromCharCode(...bytes)==='%PDF-',zip=bytes[0]===80&&bytes[1]===75&&[[3,4],[5,6],[7,8]].some(([a,b])=>bytes[2]===a&&bytes[3]===b);
 if(kind==='guide'&&!pdf||kind==='driver'&&!zip)throw new CmsError('User guides must be PDF; package drivers as ZIP');
 const {db,bucket}=getSupportStorage(),id=crypto.randomUUID(),hash=codeHash(code);key='protected-downloads/'+id;
 await bucket.put(key,file.stream(),{httpMetadata:{contentType:pdf?'application/pdf':'application/zip'}});
 await db.prepare('INSERT INTO download_assets(id,object_key,name,kind,salt,code_hash,created_by,created_at) VALUES(?,?,?,?,?,?,?,?)').bind(id,key,file.name.replace(/[^a-zA-Z0-9._ -]/g,'_').slice(0,150),kind,hash.salt,hash.hash,actor.id,new Date().toISOString()).run();saved=true;
 return reply({url:'/downloads/'+id,message:'File saved. Publish the product/resource changes to list it. Product downloads are public; share the Support-section code manually.'},201);
 }catch(e){if(key&&!saved)await getSupportStorage().bucket.delete(key).catch(()=>{});return fail(e);}}
