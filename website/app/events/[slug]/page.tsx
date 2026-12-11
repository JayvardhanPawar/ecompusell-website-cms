import {pageSEO} from '@/lib/seo';
import {notFound} from 'next/navigation';
import {getPublished} from '@/lib/cms/store';
import {EventArticle} from '@/components/cwc/events';
export const dynamic='force-dynamic';
export async function generateMetadata({params}:{params:Promise<{slug:string}>}){const {slug}=await params;const e=await getPublished('event:'+slug);if(!e||e.visible===false)notFound();return pageSEO('/events/'+slug,e.title+' | CWC',e.excerpt||'Read '+e.title+' and explore photographs and stories from CWC.',e.image,true)}
export default async function Page({params}:{params:Promise<{slug:string}>}){const {slug}=await params;const e=await getPublished('event:'+slug);if(!e||e.visible===false)notFound();return <EventArticle event={e}/>}
