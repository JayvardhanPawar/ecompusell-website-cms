import Home from '@/components/cwc/home-page';
import {pageSEO} from '@/lib/seo';
export const dynamic='force-dynamic';
export function generateMetadata(){return pageSEO('/','CWC Laser Printers in India | A4 & A3 Office Printers','Explore CWC laser printers: A4 and A3, monochrome and colour, single-function and multifunction models. Compare specifications, drivers and support.')}
export default function Page(){return <Home/>}
