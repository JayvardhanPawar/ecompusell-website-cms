import {pageSEO} from '@/lib/seo';
import {CataloguePage} from '@/components/cwc/catalogue-page';
export default function Page(){return <CataloguePage consumables/>}

export function generateMetadata(){return pageSEO('/consumables','CWC Toner, Drums & Printer Accessories','Find genuine CWC toner cartridges, drum units, waste toner containers and optional paper trays. Check compatibility with your printer model.')}
