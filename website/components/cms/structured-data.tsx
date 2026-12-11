import {jsonLd} from '@/lib/seo';
export default function StructuredData({data}:{data:any}){return <script type="application/ld+json" dangerouslySetInnerHTML={{__html:jsonLd(data)}}/>}
