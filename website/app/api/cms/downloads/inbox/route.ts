import {session,admin,reply,fail} from '@/lib/cms/auth';
import {getSupportStorage} from '@/lib/support-storage';
export async function GET(req:Request){try{
 admin(await session(req));
 const files=await getSupportStorage().bucket.listInbox();
 return reply({files});
 }catch(e){return fail(e);}}
