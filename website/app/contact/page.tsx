import {pageSEO} from '@/lib/seo';
import ContactPage from '@/components/cwc/contact-page';
export default function Page(){return <ContactPage/>}

export function generateMetadata(){return pageSEO('/contact','Contact CWC | Printer Sales, Support & Careers','Contact CWC for laser printer quotes, service complaints, partnerships and careers. Find the Pune office and support contact details.')}
