import {session,origin,reply,fail,admin,body,CmsError,rate} from '@/lib/cms/auth';
import {warrantyFile} from '@/lib/cms/warranty';
import {database,log} from '@/lib/cms/store';

const validDate=(d:unknown)=>typeof d==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(d)&&!Number.isNaN(Date.parse(d))&&new Date(d).toISOString().slice(0,10)===d;

export async function GET(req:Request){try{
 await session(req);const f=await warrantyFile(true),q=(new URL(req.url).searchParams.get('q')||'').trim().toUpperCase();
 const all=Object.entries(f.overrides).filter(([serial])=>!q||serial.includes(q));
 return reply({version:f.version,status:f.status,total:all.length,rows:all.slice(0,40).map(([serial,entries])=>({serial,entries}))});
}catch(e){return fail(e)}}

export async function POST(req:Request){try{
 origin(req);const actor=await session(req);await rate('warranty:'+actor.id,60);const b=await body(req,2000000);
 if(!['save','publish'].includes(b.action))throw new CmsError('Invalid action');if(b.action==='publish')admin(actor);
 const before=await warrantyFile(true);if(before.version!==b.version)throw new CmsError('Warranty records changed; reload first',409);
 if(!Array.isArray(b.rows)||b.rows.length>5000)throw new CmsError('Use at most 5,000 rows per batch');
 const ignoreDuplicates=b.ignoreDuplicates===true,incoming=new Map<string,{purchaseDate:string;warrantyDate:string}>();let skippedDuplicates=0;
 for(const r of b.rows){const serial=String(r.serial||'').trim().toUpperCase();if(!/^[A-Z0-9_-]{3,100}$/.test(serial)||!validDate(r.purchaseDate)||!validDate(r.warrantyDate)||r.warrantyDate<r.purchaseDate)throw new CmsError('Each row needs a serial and valid purchase/expiry dates (YYYY-MM-DD)');if(incoming.has(serial)){if(ignoreDuplicates){skippedDuplicates++;continue}throw new CmsError('Duplicate serial in batch: '+serial)}incoming.set(serial,{purchaseDate:r.purchaseDate,warrantyDate:r.warrantyDate})}
 const db=database(),at=new Date().toISOString(),version=before.version+1,status=b.action==='publish'?'Published':'Draft';
 await db.transaction(async tx=>{
  const current=await tx.prepare('SELECT version FROM cms_documents WHERE `key`=? FOR UPDATE').bind('warranty-file').first<{version:number}>();
  if(Number(current?.version||0)!==before.version)throw new CmsError('Warranty records changed; reload first',409);
  if(ignoreDuplicates&&incoming.size){const serials=[...incoming.keys()];for(let i=0;i<serials.length;i+=500){const part=serials.slice(i,i+500),marks=part.map(()=>'?').join(',');const existing=await tx.prepare('SELECT serial FROM warranty_records WHERE serial IN ('+marks+')').bind(...part).all<{serial:string}>();for(const row of existing.results){incoming.delete(row.serial);skippedDuplicates++}}}
  for(const [serial,r] of incoming){const sql=ignoreDuplicates?'INSERT IGNORE INTO warranty_records(serial,draft_purchase_date,draft_warranty_date,published_purchase_date,published_warranty_date,updated_by,updated_at) VALUES(?,?,?,?,?,?,?)':'INSERT INTO warranty_records(serial,draft_purchase_date,draft_warranty_date,published_purchase_date,published_warranty_date,updated_by,updated_at) VALUES(?,?,?,?,?,?,?) ON DUPLICATE KEY UPDATE draft_purchase_date=VALUES(draft_purchase_date),draft_warranty_date=VALUES(draft_warranty_date),published_purchase_date=IF(?,VALUES(draft_purchase_date),published_purchase_date),published_warranty_date=IF(?,VALUES(draft_warranty_date),published_warranty_date),updated_by=VALUES(updated_by),updated_at=VALUES(updated_at)';const values=[serial,r.purchaseDate,r.warrantyDate,b.action==='publish'?r.purchaseDate:null,b.action==='publish'?r.warrantyDate:null,actor.username,at,...(!ignoreDuplicates?[b.action==='publish',b.action==='publish']:[])];await tx.prepare(sql).bind(...values).run();}
  if(b.action==='publish')await tx.prepare('UPDATE warranty_records SET published_purchase_date=draft_purchase_date,published_warranty_date=draft_warranty_date WHERE draft_purchase_date IS NOT NULL AND draft_warranty_date IS NOT NULL').run();
  const json='{}';await tx.prepare("INSERT INTO cms_documents(`key`,kind,label,draft,published,version,status,updated_at) VALUES('warranty-file','warranty','Warranty records',?,?,?,?,?) ON DUPLICATE KEY UPDATE draft=VALUES(draft),published=VALUES(published),version=VALUES(version),status=VALUES(status),updated_at=VALUES(updated_at)").bind(json,b.action==='publish'?json:current?json:null,version,status,at).run();
 });
 await log(actor.username,b.action==='publish'?'warranty_published':'warranty_draft',incoming.size+' records');
 return reply({ok:true,version,status,saved:incoming.size,skippedDuplicates});
}catch(e){return fail(e)}}
