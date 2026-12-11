export const dynamic='force-dynamic';
export const runtime='nodejs';
import {siteConfig,jsonLd} from '@/lib/seo';
import {published} from '@/lib/cms/store';
import type { Metadata } from "next";
import "./globals.css";
import SiteShell from "@/components/cwc/site-shell";
import Experience from "@/components/cwc/experience";
import ComplaintWidget from "@/components/cwc/complaint-widget";

export const metadata: Metadata = {
  title: "CWC | Made in India. Made for ambition.",
  description: "Explore CWC laser printers by E-Compusell Limited. Discover the 4500s, 4055, P4843 and P310, request a quote or become a dealer partner.",
  icons: {
    icon: "/favicon.svg",
    shortcut: "/favicon.svg",
  },
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const c=siteConfig();const docs=await published();const organization={'@context':'https://schema.org','@graph':[{'@type':'Organization','@id':c.origin+'/#organization',name:'E-Compusell Limited',alternateName:'CWC Printers',url:c.origin,logo:c.origin+'/images/logo.png',sameAs:['https://www.youtube.com/@cwcprinters','https://www.facebook.com/cwcprinters/','https://www.instagram.com/_ecompusell_/']},{'@type':'WebSite','@id':c.origin+'/#website',name:'CWC Printers',url:c.origin,publisher:{'@id':c.origin+'/#organization'}}]};
  return (
    <html lang="en">
      <body className="antialiased"><script type="application/ld+json" dangerouslySetInnerHTML={{__html:jsonLd(organization)}}/><SiteShell initialDocs={docs}>{children}</SiteShell></body>
    </html>
  );
}
