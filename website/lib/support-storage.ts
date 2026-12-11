import 'server-only';
import {database,PrivateFiles,env} from '@cwc/runtime';
const bucket=new PrivateFiles();
export function getSupportStorage(){const e=env as any;return {db:database(),bucket,key:e.RESEND_API_KEY,from:e.CWC_FROM_EMAIL};}
