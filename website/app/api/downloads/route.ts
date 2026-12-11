import {requestOrigin,clientIp} from '@cwc/runtime';
import {getSupportStorage} from '@/lib/support-storage';
import {correctCode,downloadRate} from '@/lib/downloads';
import {serveDownload} from '@/lib/download-asset-response';
const response=(error:string,status:number)=>Response.json({error},{status,headers:{'Cache-Control':'no-store'}});
export async function POST(req:Request){try{
 if(req.headers.get('origin')!==requestOrigin(req))return response('Use the download form on this website',403);
 let bytes=0;const stream=req.body?.pipeThrough(new TransformStream({transform(chunk,c){bytes+=chunk.byteLength;if(bytes>2000)throw Error('Too large');c.enqueue(chunk);}}));if(!stream)return response('Enter your download code',400);
 const form=await new Response(stream,{headers:{'Content-Type':req.headers.get('content-type')||''}}).formData();const id=String(form.get('id')||''),code=String(form.get('code')||'');
 if(!/^[a-f0-9-]{36}$/i.test(id)||code.length<8||code.length>128)return response('Invalid download code',403);
 if(!await downloadRate(id,clientIp(req)||'unverified'))return response('Too many attempts. Try again in 15 minutes.',429);
 const {db,bucket}=getSupportStorage(),row=await db.prepare('SELECT object_key,name,kind,salt,code_hash FROM download_assets WHERE id=?').bind(id).first<{object_key:string;name:string;kind:string;salt:string;code_hash:string}>();
 if(!row||!correctCode(code,row.salt,row.code_hash))return response('Invalid download code',403);
 return await serveDownload(bucket,row.object_key,row.name,req,row.kind==='guide'?'application/pdf':'application/zip');
 }catch{return response('Unable to download. Please retry or contact support.',503);}}
