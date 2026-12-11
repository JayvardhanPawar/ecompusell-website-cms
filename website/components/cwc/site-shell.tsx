'use client';
import {EnquiryForm} from '@/components/cms/enquiry-form';
import {useState,useEffect} from 'react';
import {usePathname} from 'next/navigation';
import Header from './header';
import Experience from './experience';
import ComplaintWidget from './complaint-widget';
import {CmsProvider,CmsAdditions,CmsBrand,CmsPreviewBridge} from '@/components/cms/public';
import Footer from './footer';
import {Dialog,DialogContent,DialogHeader,DialogTitle,DialogDescription} from '@/components/ui/dialog';
import {Choice} from './fields';
import catalogue from '@/lib/catalogue.json';
export default function SiteShell({children,initialDocs=[]}:{children:React.ReactNode;initialDocs?:any[]}){const path=usePathname(),[mode,setMode]=useState<'quote'|'partner'|null>(null),[model,setModel]=useState('Not sure — help me choose');useEffect(()=>{function quote(e:Event){const v=(e as CustomEvent).detail?.model;setModel(v||'Not sure — help me choose');setMode('quote')}function partner(){setMode('partner')}window.addEventListener('cwc:quote',quote);window.addEventListener('cwc:partner',partner);return()=>{window.removeEventListener('cwc:quote',quote);window.removeEventListener('cwc:partner',partner)}},[]);function send(e:React.FormEvent<HTMLFormElement>){e.preventDefault();const f=new FormData(e.currentTarget);const text=`Name: ${f.get('name')}\nEmail: ${f.get('email')}\nCompany: ${f.get('company')}\nCity: ${f.get('city')}\n${mode==='quote'?`Printer: ${model}\nQuantity: ${f.get('quantity')}\n`:''}Requirement: ${f.get('requirement')}`;location.href=`mailto:info@ecompusell.com?subject=${encodeURIComponent(mode==='quote'?`Quote request — ${model}`:'CWC dealer partnership enquiry')}&body=${encodeURIComponent(text)}`}
if(path.startsWith('/admin'))return <>{children}</>;
const names=Array.from(new Set(['CWC 4500s','CWC 4055','CWC P310','CWC P4843','CWC 3336',model,...catalogue.map(c=>c.name),'Not sure — help me choose']));return <CmsProvider initialDocs={initialDocs}><CmsBrand/><Header onQuote={()=>{setModel('Not sure — help me choose');setMode('quote')}} onPartner={()=>setMode('partner')}/>{children}<CmsAdditions/><Footer/><CmsPreviewBridge/><Experience/><ComplaintWidget/><Dialog open={mode!==null} onOpenChange={v=>!v&&setMode(null)}><DialogContent className="cwc-modal"><DialogHeader className="sr-only"><DialogTitle>Contact CWC</DialogTitle><DialogDescription>Share your enquiry with CWC.</DialogDescription></DialogHeader>{mode&&<EnquiryForm key={mode+model} kind={mode} model={model}/>}</DialogContent></Dialog></CmsProvider>}
