import {session,admin,origin,reply,fail,CmsError} from '@/lib/cms/auth';
import {getSupportStorage} from '@/lib/support-storage';
import {codeHash} from '@/lib/downloads';
import {log} from '@/lib/cms/store';
const osFrom=(name:string)=>/(?:^|[_. -])(?:win|windows)\.zip$/i.test(name)?'Windows':/(?:^|[_. -])(?:mac|macos|osx)\.zip$/i.test(name)?'macOS':/(?:^|[_. -])linux\.zip$/i.test(name)?'Linux':'';
export async function POST(req:Request){let key='',filename='',moved=false,saved=false;try{
 origin(req);const actor=await session(req);admin(actor);
 const body=await req.json();filename=String(body.filename||'');const os=String(body.os||osFrom(filename));
 if(!/^[A-Za-z0-9][A-Za-z0-9._ -]{0,180}\.zip$/i.test(filename)||filename.length>128)throw new CmsError('Choose a ZIP with a filename of 128 characters or fewer');
 if(!['Windows','macOS','Linux'].includes(os))throw new CmsError('Rename the ZIP with a _Windows, _Mac or _Linux suffix first');
 const {db,bucket}=getSupportStorage(),id=crypto.randomUUID(),hash=codeHash(filename),now=new Date().toISOString(),name=filename;
 const existing=await db.prepare("SELECT id FROM download_assets WHERE kind='driver' AND name=? LIMIT 1").bind(name).first();
 if(existing)throw new CmsError('This ZIP filename is already registered. Use a new versioned filename for a replacement.');
 key='driver-binaries/'+id+'.zip';
 const imported=await bucket.importInbox(filename,key);moved=true;
 const resource={id,name:filename,category:'support',type:'',format:'',color:'',function:'',speed:'',description:'',image:'',gallery:[],highlights:[],specSummary:[],details:{},downloads:[{title:filename,kind:'driver',os,url:'/downloads/'+id}],videos:[],compatibleModels:[],visible:true};
 const docKey='resource:'+id,payload=JSON.stringify(resource);
 await db.transaction(async tx=>{
  await tx.prepare('INSERT INTO download_assets(id,object_key,name,kind,salt,code_hash,created_by,created_at) VALUES(?,?,?,?,?,?,?,?)').bind(id,key,name,'driver',hash.salt,hash.hash,actor.id,now).run();
  await tx.prepare("INSERT INTO cms_documents(`key`,kind,label,draft,published,version,status,updated_at) VALUES(?,?,?,?,?,1,'Published',?)").bind(docKey,'resource',filename,payload,payload,now).run();
  await tx.prepare('INSERT INTO cms_revisions(id,document_key,payload,actor,created_at) VALUES(?,?,?,?,?)').bind(crypto.randomUUID(),docKey,payload,actor.username,now).run();
 });
 saved=true;await log(actor.username,'published',docKey).catch(()=>{});
 return reply({url:'/downloads/'+id,size:imported.size,message:'Driver registered and published. Its exact ZIP filename is the required download code.'},201);
 }catch(e){if(key&&moved&&!saved)await getSupportStorage().bucket.restoreInbox(filename,key).catch(()=>{});return fail(e);}}
