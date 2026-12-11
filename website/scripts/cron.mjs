const env=process.env;
import {createHmac} from 'node:crypto';
const base=new URL(env.APP_URL||'');if(base.protocol!=='https:'||base.username||base.password||base.pathname!=='/'||base.search||base.hash)throw Error('Canonical HTTPS APP_URL required');
const secret=env.CWC_WEBSITE_WEBHOOK_SECRET;if(!secret||secret.length<32)throw Error('Website integration secret is missing');
const timestamp=String(Date.now()),signature=createHmac('sha256',secret).update(timestamp+'.sync').digest('hex');
const response=await fetch(new URL('/api/integrations/hub',base),{method:'POST',headers:{'x-cwc-timestamp':timestamp,'x-cwc-signature':signature},redirect:'error',signal:AbortSignal.timeout(30000)});
if(!response.ok)throw Error('Website delivery retry failed: HTTP '+response.status);console.log('Website delivery retry completed.');
