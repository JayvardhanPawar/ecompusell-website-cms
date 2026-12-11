import {database,env} from '@cwc/runtime';
import {randomBytes,scryptSync} from 'node:crypto';
const name=env.BOOTSTRAP_NAME||'Administrator',username=env.BOOTSTRAP_USERNAME,password=env.BOOTSTRAP_PASSWORD;
if(!username||!/^[a-z0-9._-]{4,60}$/.test(username)||!password||password.length<12||password.length>128)throw Error('Set private BOOTSTRAP_USERNAME and a 12–128 character BOOTSTRAP_PASSWORD');
const salt=randomBytes(16).toString('hex'),hash=scryptSync(password,salt,32,{N:32768,r:8,p:3,maxmem:67108864}).toString('hex'),db=database();
try{const r=await db.prepare("INSERT INTO cms_accounts(id,username,name,role,salt,hash,must_change,disabled,revision) SELECT 'admin',?,?,'admin',?,?,1,0,0 WHERE NOT EXISTS(SELECT 1 FROM cms_accounts)").bind(username,name,salt,hash).run();if(!r.meta.changes)throw Error('CMS already initialized');console.log('CMS administrator created. Remove BOOTSTRAP_* secrets and change the temporary password after login.');}finally{await db.close();}
