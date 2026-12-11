import {pageSEO} from '@/lib/seo';
import {notFound} from 'next/navigation';
import {CmsSupportResources} from '@/components/cms/public';
import SupportPage from '@/components/cwc/support-page';
const topics=['drivers','guides','tutorials','showcase','app','after-sales','warranty','centres','policy','faq'];
export async function generateMetadata({params}:{params:Promise<{topic:string}>}){const {topic}=await params;const names:Record<string,string>={drivers:'Printer Drivers & Downloads',guides:'Printer User Guides',tutorials:'Printer Videos & Tutorials',showcase:'Printer Videos & Tutorials',app:'Printing Apps','after-sales':'After-Sales Printer Support',warranty:'Printer Warranty',centres:'Printer Service Centres',policy:'Printer Service Policy',faq:'Printer FAQs & Help'};if(!names[topic])notFound();return pageSEO('/support/'+(topic==='showcase'?'tutorials':topic),names[topic]+' | CWC','Find CWC '+names[topic].toLowerCase()+', model-specific resources and practical laser printer help.');}
export default async function Page({params}:{params:Promise<{topic:string}>}){const {topic}=await params;if(!topics.includes(topic))notFound();return ['drivers','guides','tutorials','showcase'].includes(topic)?<main><CmsSupportResources topic={topic}/></main>:<SupportPage topic={topic}/>}
