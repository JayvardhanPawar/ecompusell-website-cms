import {pageSEO,productSchema,breadcrumbs} from '@/lib/seo';
import StructuredData from '@/components/cms/structured-data';
import {notFound} from 'next/navigation';
import {ProductStory} from '@/components/cwc/product-pages';
import {CatalogueDetail} from '@/components/cwc/catalogue-page';
import {ProductResources} from '@/components/cms/public';
import {getPublished} from '@/lib/cms/store';
export const dynamic='force-dynamic';
export async function generateMetadata({params}:{params:Promise<{slug:string}>}){const{slug}=await params;const p=await getPublished('product:'+slug);if(!p||p.visible===false)notFound();return pageSEO('/products/'+slug,p.name+' | CWC '+(p.category==='printers'?'Laser Printer Specifications':'Product Specifications'),p.description||p.specSummary?.slice(0,4).join('. '),p.localImage||p.image)}
export default async function Page({params}:{params:Promise<{slug:string}>}){const{slug}=await params;const p=await getPublished('product:'+slug);if(!p||p.visible===false)notFound();return <><StructuredData data={productSchema(p)}/><StructuredData data={breadcrumbs([{name:'Home',path:'/'},{name:'Products',path:'/products'},{name:p.name,path:'/products/'+slug}])}/>{p.category==='printers'?<ProductStory slug={slug} product={p}/>:<CatalogueDetail product={p}/>}<ProductResources product={p}/></>}
