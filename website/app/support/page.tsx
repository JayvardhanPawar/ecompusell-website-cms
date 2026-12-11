import {pageSEO} from '@/lib/seo';
import SupportPage from '@/components/cwc/support-page';
export default function Page(){return <SupportPage/>}

export function generateMetadata(){return pageSEO('/support','CWC Printer Support | Drivers, Guides & Service','Find CWC laser printer drivers, user guides, videos, warranty information and service contacts by model.')}
