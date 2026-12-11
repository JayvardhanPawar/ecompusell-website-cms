function safeName(name:string){return name.replace(/[^a-zA-Z0-9._ -]/g,'_').slice(0,150)||'download.zip';}
function headers(name:string,size:number,type:string,range?:string){
 const safe=safeName(name).replace(/["\\]/g,'_');
 const out:Record<string,string>={'Content-Type':type,'Content-Disposition':`attachment; filename="${safe}"`,'Content-Length':String(size),'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff','Accept-Ranges':'bytes'};
 if(range)out['Content-Range']=range;
 return out;
}
export async function serveDownload(bucket:any,key:string,name:string,request:Request,type:string){
 const info=typeof bucket.binaryInfo==='function'?await bucket.binaryInfo(key):null;
 if(!info){
  const object=await bucket.get(key);if(!object)return new Response('File unavailable',{status:503});
  return new Response(object.body,{headers:headers(name,object.size,object.httpMetadata.contentType||type)});
 }
 const total=info.size,raw=request.headers.get('range');
 if(!raw)return new Response(info.stream(0,Math.max(0,total-1)) as ReadableStream,{headers:headers(name,total,type)});
 const match=/^bytes=(\d*)-(\d*)$/.exec(raw.trim());
 if(!match||(!match[1]&&!match[2]))return new Response(null,{status:416,headers:{'Content-Range':`bytes */${total}`,'Cache-Control':'no-store'}});
 let start:number,end:number;
 if(!match[1]){const suffix=Number(match[2]);if(!Number.isSafeInteger(suffix)||suffix<=0)return new Response(null,{status:416,headers:{'Content-Range':`bytes */${total}`}});start=Math.max(0,total-suffix);end=total-1;}
 else{start=Number(match[1]);end=match[2]?Number(match[2]):total-1;}
 if(!Number.isSafeInteger(start)||!Number.isSafeInteger(end)||start<0||start>=total||end<start)return new Response(null,{status:416,headers:{'Content-Range':`bytes */${total}`,'Cache-Control':'no-store'}});
 end=Math.min(end,total-1);
 return new Response(info.stream(start,end) as ReadableStream,{status:206,headers:headers(name,end-start+1,type,`bytes ${start}-${end}/${total}`)});
}
