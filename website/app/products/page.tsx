import {pageSEO} from '@/lib/seo';
import {CataloguePage} from '@/components/cwc/catalogue-page';
export default function Page(){return <CataloguePage/>}

export function generateMetadata(){return pageSEO('/products','CWC Laser Printer Catalogue | A4, A3 & Multifunction','Compare CWC A4 and A3 laser printers, monochrome and colour models, scanners and genuine supplies. Find specifications and model-specific support.')}
