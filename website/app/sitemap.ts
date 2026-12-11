import {publicUrls,siteConfig} from '@/lib/seo';
export const dynamic='force-dynamic';
export default async function sitemap(){const c=siteConfig();if(!c.index)return [];return (await publicUrls()).map(path=>({url:c.origin+path}))}
