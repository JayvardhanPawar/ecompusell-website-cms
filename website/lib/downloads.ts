import {createHash} from 'node:crypto';
import {getSupportStorage} from './support-storage';
import {hashPassword,verifyPassword} from './cms/passwords';
export const protectedDownload=(url:unknown)=>typeof url==='string'&&/^\/downloads\/[a-f0-9-]{36}$/i.test(url);
export function publicDownloads(data:any,product=false){return data?{...data,downloads:(data.downloads||[]).filter((item:any)=>!['driver','guide'].includes(item.kind)||protectedDownload(item.url)).map((item:any)=>({...item,...(product&&protectedDownload(item.url)?{productUrl:'/api/downloads/product?id='+item.url.split('/').at(-1)}:{})}))}:data;}
export const codeHash=(value:string)=>hashPassword(value);
export const correctCode=(value:string,salt:string,hash:string)=>verifyPassword(value,salt,hash);
export async function downloadRate(id:string,ip:string){
 const db=getSupportStorage().db,now=Date.now(),key='download:'+createHash('sha256').update(id+'|'+ip+'|'+Math.floor(now/900000)).digest('hex');
 return db.transaction(async tx=>{await tx.prepare('INSERT INTO support_rate_limits(key,count,expires) VALUES(?,1,?) ON DUPLICATE KEY UPDATE count=count+1').bind(key,now+900000).run();const row=await tx.prepare('SELECT count FROM support_rate_limits WHERE key=?').bind(key).first<{count:number}>();return Number(row?.count||0)<=8;});
}
