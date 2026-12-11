import {siteConfig} from '@/lib/seo';
export const dynamic='force-dynamic';
export default function robots(){const c=siteConfig();return {rules:{userAgent:'*',...(c.index?{allow:'/',disallow:['/admin','/api/','/*?cms-preview=']}:{disallow:'/'})},...(c.index?{sitemap:c.origin+'/sitemap.xml'}:{})}}
