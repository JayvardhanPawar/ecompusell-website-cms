export const CATEGORIES=['A4 Multifunction','A4 Colour Printer','A4 Single Function','A3 Printer','Scanner','Consumables / Accessories','Other'];
export const ISSUE_TYPES=['Installation','Repair','Warranty','Print quality','Connectivity / Drivers','Consumables','Other'];
export const PRIORITIES=['Normal','High — work affected','Urgent — printer unavailable'];
export const MAX_FILE=10*1024*1024,MAX_TOTAL=25*1024*1024,MAX_FILES=5;
export function validateFields(form:FormData){
 const get=(key:string,max=200)=>String(form.get(key)||'').trim().slice(0,max);
 if(get('website'))throw new Error('Unable to submit. Please contact CWC support.');
 const name=get('name'),noEmail=get('noEmail')==='true',email=noEmail?'':get('email'),phone=get('phone'),company=get('company'),category=get('category'),model=get('model'),serial=get('serial'),unknown=get('unknownSerial')==='true',address=get('address',1000),city=get('city'),state=get('state'),pin=get('pin'),issue=get('issue'),priority=get('priority'),subject=get('subject'),description=get('description',5000),requestId=get('requestId');
 if(!name||(!noEmail&&!email)||!phone||!model||!address||!city||!state||!subject||!description)throw new Error('Please complete all required fields.');
 if(!noEmail&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))throw new Error('Enter a valid email address.');
 if(!/^\+?[0-9 ()-]{10,18}$/.test(phone)||phone.replace(/\D/g,'').length<10)throw new Error('Enter a valid phone number.');
 if(!/^[1-9]\d{5}$/.test(pin))throw new Error('Enter a valid six-digit Indian PIN code.');
 if(!unknown&&!serial)throw new Error('Enter the serial number or select “I don’t know”.');
 if(!CATEGORIES.includes(category)||!ISSUE_TYPES.includes(issue)||!PRIORITIES.includes(priority))throw new Error('Choose a product category, issue type and priority.');
 if(!/^[a-f0-9-]{36}$/i.test(requestId))throw new Error('Please reopen the form and try again.');
 if(get('consent')!=='true')throw new Error('Please agree to use of your details for this support request.');
 return {name,email,noEmail,phone,company,category,model,serial:unknown?'Unknown':serial,address,city,state,pin,issue,priority,subject,description,requestId};
}
export function validateFiles(files:File[]){
 if(files.length>MAX_FILES)throw new Error('Attach up to 5 files.');
 if(files.some(f=>f.size>MAX_FILE))throw new Error('Each file must be 10 MB or smaller.');
 if(files.reduce((n,f)=>n+f.size,0)>MAX_TOTAL)throw new Error('Attachments must total 25 MB or less.');
 const types=['image/jpeg','image/png','image/webp','video/mp4','video/webm','application/pdf'];
 if(files.some(f=>!types.includes(f.type)))throw new Error('Use JPG, PNG, WebP, MP4, WebM or PDF files.');
}
export async function fileSignatureMatches(file:File){
 const b=new Uint8Array(await file.slice(0,16).arrayBuffer());const text=new TextDecoder().decode(b);
 switch(file.type){case 'image/jpeg':return b[0]===255&&b[1]===216&&b[2]===255;case 'image/png':return b[0]===137&&text.slice(1,4)==='PNG';case 'image/webp':return text.startsWith('RIFF')&&text.slice(8,12)==='WEBP';case 'application/pdf':return text.startsWith('%PDF-');case 'video/mp4':return text.slice(4,8)==='ftyp';case 'video/webm':return b[0]===26&&b[1]===69&&b[2]===223&&b[3]===163;default:return false}
}
