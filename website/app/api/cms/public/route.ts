import {published} from '@/lib/cms/store';
export async function GET(){try{return Response.json(await published(),{headers:{'Cache-Control':'no-store'}})}catch{return Response.json({error:'Content unavailable'},{status:503,headers:{'Cache-Control':'no-store'}})}}
