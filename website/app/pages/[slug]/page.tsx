import {pageSEO} from '@/lib/seo';
import {CmsSection} from '@/components/cms/public';
import {notFound} from 'next/navigation';
import {getPublished} from '@/lib/cms/store';
export const dynamic='force-dynamic';
export async function generateMetadata({params}:{params:Promise<{slug:string}>}){const{slug}=await params;const p=await getPublished('page:/pages/'+slug);if(!p)notFound();return pageSEO('/pages/'+slug,p.title+' | CWC',p.description)}
export default async function Page({params}:{params:Promise<{slug:string}>}){const{slug}=await params;const p=await getPublished('page:/pages/'+slug);if(!p)notFound();return <CmsSection as="main" cmsKey="custom-page-heading" cmsLabel="Page heading" className="section"><h1>{p.title}</h1><p>{p.description}</p></CmsSection>}
