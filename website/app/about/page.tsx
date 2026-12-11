import {pageSEO} from '@/lib/seo';
import AboutPage from '@/components/cwc/about-page';
export default function Page(){return <AboutPage/>}

export function generateMetadata(){return pageSEO('/about','About CWC | Indian Laser Printer Brand','Discover CWC by E-Compusell Limited: our printing products, manufacturing story, locations and service network in India.')}
