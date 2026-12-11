import {PrivateFiles} from '@cwc/runtime';

export const runtime='nodejs';
export const dynamic='force-dynamic';

type Context={params:Promise<{filename:string}>};
export async function GET(req:Request,context:Context){
 try{
  const {filename}=await context.params;
  const file=await new PrivateFiles().inboxInfo(filename);
  if(!file)return new Response('File unavailable',{status:404,headers:{'Cache-Control':'no-store'}});
  const range=req.headers.get('range');
  let start=0,end=file.size-1,partial=false;
  if(range){
   const match=range.match(/^bytes=(\d*)-(\d*)$/);
   if(!match||(!match[1]&&!match[2]))return new Response(null,{status:416,headers:{'Content-Range':`bytes */${file.size}`,'Accept-Ranges':'bytes'}});
   if(!match[1]){
    const suffix=Number(match[2]);
    if(!Number.isSafeInteger(suffix)||suffix<=0)return new Response(null,{status:416,headers:{'Content-Range':`bytes */${file.size}`,'Accept-Ranges':'bytes'}});
    start=Math.max(0,file.size-suffix);
   }else{
    start=Number(match[1]);
    end=match[2]?Number(match[2]):file.size-1;
   }
   if(!Number.isSafeInteger(start)||!Number.isSafeInteger(end)||start<0||start>=file.size||end<start)return new Response(null,{status:416,headers:{'Content-Range':`bytes */${file.size}`,'Accept-Ranges':'bytes'}});
   end=Math.min(end,file.size-1);
   partial=true;
  }
  const headers=new Headers({
   'Accept-Ranges':'bytes',
   'Cache-Control':'private, no-store, max-age=0',
   'Content-Disposition':`attachment; filename="${filename}"; filename*=UTF-8''${encodeURIComponent(filename)}`,
   'Content-Length':String(end-start+1),
   'Content-Type':'application/zip',
   'X-Content-Type-Options':'nosniff'
  });
  if(partial)headers.set('Content-Range',`bytes ${start}-${end}/${file.size}`);
  return new Response(file.stream(start,end),{status:partial?206:200,headers});
 }catch{
  return new Response('Download unavailable',{status:503,headers:{'Cache-Control':'no-store'}});
 }
}
