import {pageSEO} from '@/lib/seo';
import {CmsSection} from '@/components/cms/public';

import {CmsRegion} from '@/components/cms/public';
import {published} from '@/lib/cms/store';
export const dynamic='force-dynamic';
export default async function Blogs(){const blogs=(await published()).filter(d=>d.kind==='blog'&&d.data.visible!==false).map(d=>d.data);return <CmsRegion>{<main><CmsSection cmsKey="app-blogs-page-1" className="section journal-heading"><div className="eyebrow">THE CWC JOURNAL</div><h1>A little knowledge.<br/><span className="blue-text">A better print.</span></h1><p>Ideas, buying guides and practical help for your working day.</p></CmsSection><CmsSection cmsKey="app-blogs-page-2" className="section journal-grid">{blogs.map(b=><a className="journal-card" key={b.slug} href={'/blogs/'+b.slug}><div><img src={b.image} alt="CWC printer"/></div><span>{b.category} · {b.readTime}</span><h2>{b.title}</h2><p>{b.excerpt}</p><small>{new Date(b.date).toLocaleDateString('en-IN',{day:'numeric',month:'long',year:'numeric'})}</small><span className="textlink">Read article</span></a>)}</CmsSection></main>}</CmsRegion>}

export function generateMetadata(){return pageSEO('/blogs','CWC Printing Guides | Laser Printer Buying & Setup','Read CWC printer buying guides, setup advice, maintenance tips and practical printing help for offices and businesses.')}
