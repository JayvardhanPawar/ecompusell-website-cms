import DownloadForm from '@/components/cwc/download-form';
import {notFound,redirect} from 'next/navigation';
import {getSupportStorage} from '@/lib/support-storage';
export const metadata={title:'Protected download | CWC',robots:{index:false,follow:false}};
export default async function Download({params}:{params:Promise<{id:string}>}){
 const {id}=await params;if(!/^[a-f0-9-]{36}$/i.test(id))notFound();
 const row=await getSupportStorage().db.prepare('SELECT name,kind FROM download_assets WHERE id=?').bind(id).first<{name:string;kind:string}>();if(!row)notFound();if(row.kind==='driver')redirect('/api/downloads/product?id='+encodeURIComponent(id));
 return <main className="section"><div className="eyebrow">CWC · DOWNLOAD</div><h1>{row.kind==='driver'?'Printer driver':'User guide'}</h1><p>{row.name}</p><DownloadForm id={id} name={row.name}/></main>;
}
