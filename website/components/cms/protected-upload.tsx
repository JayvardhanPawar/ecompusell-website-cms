'use client';
import {useEffect,useState} from 'react';
export default function ProtectedUpload({kind,value,onChange,onError}:{kind:string;value:string;onChange:(url:string)=>void;onError:(message:string)=>void}){
 const[code,setCode]=useState(''),[file,setFile]=useState<File|null>(null),[busy,setBusy]=useState(false),[notice,setNotice]=useState(''),[inbox,setInbox]=useState<{name:string;size:number}[]>([]),[selected,setSelected]=useState('');
 const protectedFile=/^\/downloads\/[a-f0-9-]{36}$/i.test(value);
 async function refresh(){try{const r=await fetch('/api/cms/downloads/inbox',{cache:'no-store'}),d=await r.json();if(!r.ok)throw Error(d.error||'Could not read private driver inbox');setInbox(d.files||[]);setNotice(d.files?.length?'Private inbox refreshed.':'No ZIP files found in the private inbox yet.');}catch(e){onError((e as Error).message);}}
 useEffect(()=>{if(kind==='driver')void refresh();},[kind]);
 async function saveLocal(){if(!file)return;setBusy(true);setNotice('');try{const form=new FormData();form.set('file',file);form.set('kind',kind);form.set('code',kind==='driver'?file.name:code);const response=await fetch('/api/cms/downloads',{method:'POST',body:form}),data=await response.json();if(!response.ok)throw Error(data.error||'Upload failed');onChange(data.url);setCode('');setFile(null);setNotice('File saved. Product pages download directly; the Support section asks for its code. Publish when ready.');}catch(e){onError((e as Error).message);}finally{setBusy(false);}}
 async function registerPrivate(){setBusy(true);setNotice('');try{const response=await fetch('/api/cms/downloads/import',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({filename:selected})}),data=await response.json();if(!response.ok)throw Error(data.error||'Could not register driver');onChange(data.url);setCode('');setSelected('');setNotice('Driver registered. Enter its title and OS, select compatible models, and publish when ready.');await refresh();}catch(e){onError((e as Error).message);}finally{setBusy(false);}}
 return <div className="cms-box">
  <p>{protectedFile?'File registered. The saved code cannot be retrieved. Register a replacement to set a new code.':'Upload a small file here, or place a large ZIP in Hostinger File Manager and register it from the private inbox below.'}</p>
  <label className="cms-field"><span>File · {kind==='guide'?'PDF':'ZIP'} · up to 40 MB</span><input type="file" accept={kind==='guide'?'.pdf':'.zip'} disabled={busy} onChange={e=>{setFile(e.target.files?.[0]||null);setNotice('');}}/></label>
  {kind!=='driver'&&<label className="cms-field"><span>New file-specific code · 8–128 characters · share manually</span><input type="password" value={code} minLength={8} maxLength={128} autoComplete="new-password" disabled={busy} onChange={e=>setCode(e.target.value)}/></label>}
  <button type="button" disabled={busy||!file||(kind!=='driver'&&code.length<8)} onClick={()=>void saveLocal()}>{busy?'Working…':'Upload small file'}</button>
  {kind==='driver'&&<section className="cms-box"><h3>Large driver · private Hostinger storage</h3><p>Upload a ZIP to <code>private_uploads/driver-inbox</code> in Hostinger File Manager. Refresh the list, choose the ZIP, then register it here. Its exact filename, including <code>.zip</code>, becomes the Support download code. Files up to 2 GB each are supported.</p><button type="button" disabled={busy} onClick={()=>void refresh()}>Refresh private files</button>
   <label className="cms-field"><span>ZIP package in private inbox</span><select value={selected} disabled={busy} onChange={e=>setSelected(e.target.value)}><option value="">Choose a driver ZIP</option>{inbox.map(x=><option key={x.name} value={x.name}>{x.name} · {(x.size/1024/1024).toFixed(1)} MB</option>)}</select></label>
   <button type="button" disabled={busy||!selected} onClick={()=>void registerPrivate()}>{busy?'Registering…':'Register selected driver'}</button>
  </section>}
  {protectedFile&&<p>Download page: {value}</p>}{notice&&<p role="status">{notice}</p>}
 </div>;
}
