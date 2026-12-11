import {published} from '@/lib/cms/store';
import {getSupportStorage} from '@/lib/support-storage';
import {serveDownload} from '@/lib/download-asset-response';
// Product-page downloads are intentionally public. The Support section uses the separate code form.
export async function GET(req:Request){try{
 const id=new URL(req.url).searchParams.get('id')||'';
 if(!/^[a-f0-9-]{36}$/i.test(id))return new Response('Not found',{status:404});
 const listed=(await published()).some(d=>d.data.visible!==false&&((d.kind==='product'&&(d.data.downloads||[]).some((item:any)=>item.url==='/downloads/'+id))||(d.kind==='resource'&&d.data.category==='support'&&(d.data.downloads||[]).some((item:any)=>item.url==='/downloads/'+id))));
 if(!listed)return new Response('Not available',{status:404});
 const {db,bucket}=getSupportStorage(),row=await db.prepare('SELECT object_key,name,kind FROM download_assets WHERE id=?').bind(id).first<{object_key:string;name:string;kind:string}>();
 if(!row)return new Response('Not available',{status:404});
 // Older production driver ZIPs live in public_html/drivers. A database import can
 // survive a deploy even when its separate private binary did not, so fall back to
 // that exact, filename-validated public asset. Guides never use this fallback.
 if(row.kind==='driver'){
  const filename=row.name;
  if(/^[A-Za-z0-9][A-Za-z0-9._ -]{0,180}\.zip$/i.test(filename)&&!filename.includes('..')){
   let privateFile=false;
   try{privateFile=!!(await bucket.binaryInfo?.(row.object_key));}catch{}
   if(!privateFile){
    const location=new URL('/drivers/'+encodeURIComponent(filename),req.url);
    return new Response(null,{status:302,headers:{Location:location.toString(),'Cache-Control':'no-store'}});
   }
  }
 }
 return await serveDownload(bucket,row.object_key,row.name,req,row.kind==='guide'?'application/pdf':'application/zip');
 }catch{return new Response('Download unavailable',{status:503});}}
