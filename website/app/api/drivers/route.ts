import {PrivateFiles} from '@cwc/runtime';

export const runtime='nodejs';
export const dynamic='force-dynamic';

const headers={'Cache-Control':'no-store, max-age=0'};

export async function GET(){
 try{
  const files=await new PrivateFiles().listInbox();
  return Response.json({files},{headers});
 }catch{
  return Response.json({files:[],error:'Driver list is temporarily unavailable.'},{status:503,headers});
 }
}
