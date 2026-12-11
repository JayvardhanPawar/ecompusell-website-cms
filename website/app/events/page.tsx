import {pageSEO} from '@/lib/seo';
import {EventCards} from '@/components/cwc/events';
export default function Page(){return <main><EventCards full/></main>}

export function generateMetadata(){return pageSEO('/events','CWC Events & Product Stories','Explore CWC event stories, product experiences, photographs and videos from the team.')}
