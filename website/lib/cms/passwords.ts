import {randomBytes,scryptSync,timingSafeEqual,createHash} from 'node:crypto';
export const randomPassword=()=>'Cwc!'+randomBytes(15).toString('base64url');
export function hashPassword(password:string,salt=randomBytes(16).toString('hex')){return {salt,hash:scryptSync(password,salt,32,{N:32768,r:8,p:3,maxmem:67108864}).toString('hex')}}
export function verifyPassword(password:string,salt:string,hash:string){const result=hashPassword(password,salt).hash;return hash.length===64&&timingSafeEqual(Buffer.from(result,'hex'),Buffer.from(hash,'hex'))}
export function passwordRules(password:unknown){if(typeof password!=='string'||password.length<12||password.length>128)throw Error('Use a password between 12 and 128 characters');return password}
export const tokenHash=(s:string)=>createHash('sha256').update(s).digest('hex');
