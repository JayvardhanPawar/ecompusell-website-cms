import {database} from './store';
import {getSupportStorage} from '../support-storage';

type LegacyRecord={purchaseDate:string|null;warrantyDate:string|null;rawPurchase?:string;rawExpiry?:string};
type WarrantyRow={serial:string;draft_purchase_date:string|null;draft_warranty_date:string|null;published_purchase_date:string|null;published_warranty_date:string|null};

let importOnce:Promise<void>|undefined;
function parseRef(value:string|null){try{return value?JSON.parse(value):null}catch{return null}}
function dateOnly(value:string|Date){return value instanceof Date?value.toISOString().slice(0,10):String(value).slice(0,10)}
function validDate(value:unknown):value is string{return typeof value==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(value)&&!Number.isNaN(Date.parse(value))&&new Date(value).toISOString().slice(0,10)===value}

/** Imports any pre-table CMS warranty file once, then all reads come from MySQL. */
export async function ensureWarrantyDatabase(){
 if(!importOnce)importOnce=(async()=>{
  const db=database(),marker='website-warranty-records-002';
  if(await db.prepare('SELECT id FROM cwc_migrations WHERE id=?').bind(marker).first())return;
  const legacy=await db.prepare('SELECT draft,published FROM cms_documents WHERE `key`=?').bind('warranty-file').first<{draft:string;published:string|null}>();
  const storage=getSupportStorage();
  const load=async(value:string|null):Promise<Record<string,LegacyRecord[]>>=>{const ref=parseRef(value);if(!ref?.object)return {};const file=await storage.bucket.get(ref.object);return file?file.json<Record<string,LegacyRecord[]>>():{}}
  const draft=await load(legacy?.draft||null),published=await load(legacy?.published||null);
  const serials=new Set([...Object.keys(draft),...Object.keys(published)]);
  await db.transaction(async tx=>{
   for(const raw of serials){const serial=raw.trim().toUpperCase();if(!/^[A-Z0-9_-]{3,100}$/.test(serial))continue;
    const one=(list:LegacyRecord[]|undefined)=>{if(!Array.isArray(list)||!list.length)return null;const pairs=new Set(list.map(r=>`${r?.purchaseDate||''}|${r?.warrantyDate||''}`));if(pairs.size!==1)return null;const r=list[0];return validDate(r.purchaseDate)&&validDate(r.warrantyDate)&&r.warrantyDate>=r.purchaseDate?r:null};
    const d=one(draft[raw]),p=one(published[raw]);if(!d&&!p)continue;
    await tx.prepare('INSERT INTO warranty_records(serial,draft_purchase_date,draft_warranty_date,published_purchase_date,published_warranty_date,updated_by,updated_at) VALUES(?,?,?,?,?,?,?) ON DUPLICATE KEY UPDATE draft_purchase_date=COALESCE(warranty_records.draft_purchase_date,VALUES(draft_purchase_date)),draft_warranty_date=COALESCE(warranty_records.draft_warranty_date,VALUES(draft_warranty_date)),published_purchase_date=COALESCE(warranty_records.published_purchase_date,VALUES(published_purchase_date)),published_warranty_date=COALESCE(warranty_records.published_warranty_date,VALUES(published_warranty_date))').bind(serial,d?.purchaseDate||null,d?.warrantyDate||null,p?.purchaseDate||null,p?.warrantyDate||null,'legacy CMS import',new Date().toISOString()).run();
   }
   await tx.prepare('INSERT IGNORE INTO cwc_migrations(id,checksum) VALUES(?,?)').bind(marker,'legacy warranty file imported to warranty_records').run();
  });
 })().catch(e=>{importOnce=undefined;throw e});
 await importOnce;
}

export async function warrantyFile(draft=false){
 await ensureWarrantyDatabase();
 const db=database(),meta=await db.prepare('SELECT version,status FROM cms_documents WHERE `key`=?').bind('warranty-file').first<{version:number;status:string}>();
 const rows=await db.prepare('SELECT serial,draft_purchase_date,draft_warranty_date,published_purchase_date,published_warranty_date FROM warranty_records ORDER BY serial').all<WarrantyRow>();
 const overrides:Record<string,LegacyRecord[]>={};
 for(const row of rows.results){const purchase=draft?(row.draft_purchase_date||row.published_purchase_date):row.published_purchase_date,expiry=draft?(row.draft_warranty_date||row.published_warranty_date):row.published_warranty_date;if(purchase&&expiry){const purchaseDate=dateOnly(purchase),warrantyDate=dateOnly(expiry);overrides[row.serial]=[{purchaseDate,warrantyDate,rawPurchase:purchaseDate,rawExpiry:warrantyDate}]}}
 return {overrides,version:Number(meta?.version||0),status:meta?.status||'Published'};
}

export async function warrantyRecord(serial:string){
 await ensureWarrantyDatabase();
 const row=await database().prepare('SELECT published_purchase_date,published_warranty_date FROM warranty_records WHERE serial=?').bind(serial.trim().toUpperCase()).first<{published_purchase_date:string|null;published_warranty_date:string|null}>();
 if(!row?.published_purchase_date||!row.published_warranty_date)return undefined;
 const purchaseDate=dateOnly(row.published_purchase_date),warrantyDate=dateOnly(row.published_warranty_date);
 return {purchaseDate,warrantyDate,rawPurchase:purchaseDate,rawExpiry:warrantyDate};
}
