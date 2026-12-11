import {requestOrigin} from '@cwc/runtime';
import {clientIp} from '@cwc/runtime';
import {extraFields} from '@/lib/form-extra';
import {getPublished} from '@/lib/cms/store';
import {queueTicket,deliverTickets} from '@/lib/hub-delivery';
import {getSupportStorage} from '@/lib/support-storage';
import {sendTicketReceipt} from '@/lib/ticket-email';
import {validateFields,validateFiles,fileSignatureMatches,MAX_TOTAL} from '@/lib/complaint-validation';
function reply(body:unknown,status=200){return Response.json(body,{status,headers:{'Cache-Control':'no-store'}})}
async function sha(s:string){return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s)))).map(x=>x.toString(16).padStart(2,'0')).join('')}
export async function POST(request:Request){
 const origin=request.headers.get('origin');if(origin&&origin!==requestOrigin(request))return reply({error:'Please submit the form from this website.'},403);
 if(!request.headers.get('content-type')?.startsWith('multipart/form-data'))return reply({error:'Use the support form to submit your request.'},415);
 if(Number(request.headers.get('content-length')||0)>MAX_TOTAL+1024*1024)return reply({error:'The upload is too large. Use 25 MB or less in total.'},413);
 let storage:ReturnType<typeof getSupportStorage>;try{storage=getSupportStorage()}catch{return reply({error:'Support requests are temporarily unavailable. Your details have not been submitted. Please call 1800 212 7110.'},503)}
 const {db,bucket}=storage;
 let form:FormData;try{let received=0;const body=request.body?.pipeThrough(new TransformStream({transform(chunk,controller){received+=chunk.byteLength;if(received>MAX_TOTAL+1024*1024)throw new Error('Upload too large');controller.enqueue(chunk)}}));if(!body)throw new Error('Empty request');form=await new Response(body,{headers:{'Content-Type':request.headers.get('content-type')!}}).formData()}catch{return reply({error:'Unable to read the upload. Please choose your files again.'},400)}
 let data:ReturnType<typeof validateFields>&{extra?:Record<string,string>;attachments?:{key:string;name:string;mime:string;size:number}[]};let files:File[];try{data=validateFields(form);data.extra=await extraFields('complaint',form);files=form.getAll('attachments').filter((f):f is File=>typeof f!=='string'&&f.size>0);validateFiles(files);for(const file of files){if(!await fileSignatureMatches(file))throw new Error('An attachment does not match its file type. Please use an original photo, video or PDF.')}}catch(e){return reply({error:(e as Error).message},400)}
 const uploaded:string[]=[];let committed=false;
 try{
  const existing=await db.prepare('SELECT ticket,payload,email_status,attachment_count FROM support_tickets WHERE request_id = ?').bind(data.requestId).first<{ticket:string;payload:string;email_status:string;attachment_count:number}>();
  if(existing){await queueTicket(db,data.requestId,existing.ticket,JSON.parse(existing.payload)).run();await deliverTickets(1,data.requestId).catch(()=>null);return reply({ticket:existing.ticket,emailStatus:existing.email_status,attachmentCount:existing.attachment_count});}
  const now=Date.now();const rateKey=await sha((clientIp(request)||data.email)+'|'+Math.floor(now/3600000));
  const rate=await db.transaction(async tx=>{await tx.prepare('INSERT INTO support_rate_limits (key,count,expires) VALUES (?,1,?) ON DUPLICATE KEY UPDATE count=count+1').bind(rateKey,now+3600000).run();return tx.prepare('SELECT count FROM support_rate_limits WHERE key=?').bind(rateKey).first<{count:number}>();});
  if(rate&&rate.count>5)return reply({error:'Too many requests. Please try again later or call CWC support.'},429);
  await db.prepare('DELETE FROM support_rate_limits WHERE expires < ?').bind(now-86400000).run();
  const ticketNumber=await db.transaction(async tx=>{const row=await tx.prepare('SELECT last_number FROM support_ticket_counter WHERE id=1 FOR UPDATE').first<{last_number:number}>();if(!row)throw new Error('Ticket counter is not initialized');const next=Number(row.last_number)+1;await tx.prepare('UPDATE support_ticket_counter SET last_number=? WHERE id=1').bind(next).run();return next;});
  const ticket=`CWC-${String(ticketNumber).padStart(3,'0')}`;
  const metadata=[];
  for(const f of files){const objectKey=`support/${data.requestId}/${crypto.randomUUID()}`;await bucket.put(objectKey,f.stream(),{httpMetadata:{contentType:f.type}});uploaded.push(objectKey);metadata.push({key:objectKey,name:f.name.replace(/[^\w.() -]/g,'_').slice(0,150),mime:f.type,size:f.size})}
  data.attachments=metadata;
  const statements=[queueTicket(db,data.requestId,ticket,data),db.prepare('INSERT INTO support_tickets (request_id,ticket,payload,status,email_status,attachment_count,created_at) VALUES (?,?,?,\'received\',\'pending\',?,?)').bind(data.requestId,ticket,JSON.stringify(data),files.length,new Date().toISOString()),...metadata.map(f=>db.prepare('INSERT INTO support_files (object_key,request_id,filename,mime,size) VALUES (?,?,?,?,?)').bind(f.key,data.requestId,f.name,f.mime,f.size))];
  await db.batch(statements);committed=true;
  if(data.noEmail)await db.prepare('UPDATE support_tickets SET email_status=? WHERE request_id=?').bind('no_email',data.requestId).run();
  const sync=await deliverTickets(1,data.requestId).catch(()=>({delivered:0}));
  let emailStatus='not_configured';
  if(data.noEmail)emailStatus='no_email';
  else {
   let bcc:string|undefined;try{bcc=(await getPublished('form:complaint'))?.recipient||undefined}catch{console.warn('Complaint email copy recipient is unavailable')}
   emailStatus=await sendTicketReceipt({name:data.name,ticket,model:data.model,subject:data.subject,city:data.city,state:data.state},data.email,bcc);
  }
  try{await db.prepare('UPDATE support_tickets SET email_status = ? WHERE request_id = ?').bind(emailStatus,data.requestId).run()}catch{console.error('Ticket email status update failed')}
  return reply({ticket,emailStatus,attachmentCount:files.length,hubStatus:sync.delivered?'delivered':'pending'},201);
 }catch{if(!committed)for(const objectKey of uploaded){try{await bucket.delete(objectKey)}catch{console.error('Attachment cleanup failed')}}
  // A simultaneous retry may lose the unique request_id insert race after the
  // first request has committed. Return that saved ticket instead of a false error.
  try{const existing=await db.prepare('SELECT ticket,email_status,attachment_count FROM support_tickets WHERE request_id=?').bind(data.requestId).first<{ticket:string;email_status:string;attachment_count:number}>();if(existing)return reply({ticket:existing.ticket,emailStatus:existing.email_status,attachmentCount:existing.attachment_count});}catch{}
  console.error('Support ticket persistence failed');return reply({error:'We could not confirm your request. Your form is preserved; please retry or call support.'},503)}
}
