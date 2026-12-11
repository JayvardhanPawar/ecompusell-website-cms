import {requestOrigin} from '@cwc/runtime';
import {warrantyRecord} from '@/lib/cms/warranty';
import {lookupWarranty} from '@/lib/warranty-lookup';
export async function POST(req:Request){
 const origin=req.headers.get('origin');
 if(origin&&origin!==requestOrigin(req))return Response.json({error:'Invalid origin'},{status:403});
 try{
  const raw=await req.text();
  if(raw.length>1000)return Response.json({error:'Request too large'},{status:413});
  const b=JSON.parse(raw);
  if(typeof b.serial!=='string'||!b.serial.trim()||b.serial.length>100)return Response.json({error:'Enter a valid serial number'},{status:400});
  const record=await warrantyRecord(b.serial.trim().toUpperCase());
  return Response.json(lookupWarranty(b.serial,new Date(),record?[record]:[]),{headers:{'Cache-Control':'no-store'}});
 }catch{return Response.json({error:'Unable to check. Please retry.'},{status:400})}
}
