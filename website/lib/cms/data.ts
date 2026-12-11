import {defaultFaqs} from '../faqs';
import {formDefaults} from '../form-config';
import {productImage} from '../product-images';
import products from '../full-catalogue.json';
import blogs from '../blogs.json';
import support from '../support-models.json';
export type Doc={key:string;kind:string;label:string;draft:any;published:any;version:number;status:string;updatedAt?:string};
export const pagePaths=['/shared','/','/about','/products','/consumables','/contact','/events','/blogs','/support',...['drivers','guides','tutorials','showcase','app','after-sales','warranty','centres','policy','faq'].map(x=>'/support/'+x)];
export function seeds():Doc[]{return [
{key:'faq:help',kind:'faq',label:'FAQ & Help',draft:{id:'help',items:defaultFaqs.map(([question,answer])=>({question,answer,link:'',visible:true}))},published:null,version:0,status:'Published'},
 ...Object.values(formDefaults).map(d=>({key:"form:"+d.id,kind:"form",label:d.title,draft:d,published:null,version:0,status:"Published"})),
 {key:'settings',kind:'settings',label:'Brand, menus & theme',draft:{name:'CWC',accent:'#1463df',logo:'/images/logo.png',footer:'E-Compusell Limited',nav:[]},published:null,version:0,status:'Published'},
 ...pagePaths.map(path=>({key:'page:'+path,kind:'page',label:path==='/'?'Home':path==='/shared'?'Header & footer (all pages)':path,draft:{path,title:'',description:'',copy:{},assets:{},links:{},textLinks:{},hidden:[],order:[],blocks:[]},published:null,version:0,status:'Published'})),
 ...products.map((p:any)=>{const s=(support as any[]).find(s=>s.name.replace(/[^a-z0-9]/gi,'').toLowerCase()===p.id.replace(/[^a-z0-9]/gi,'').toLowerCase()||s.name===p.name||s.name===p.name.replace(/ (Multifunction|Laser|Color|Colour).*$/,''));return {key:'product:'+p.id,kind:'product',label:p.name,draft:{...p,visible:true,description:'',gallery:[p.localImage||p.image,p.img1,p.img2,p.img3].filter(Boolean).map(productImage),highlights:p.id==='cwc-4500s'?['Legal-size flatbed scanner','SPDF ADF · up to 60 sheets','1 GB DDR3 memory','45 – 49 ppm high-speed printing','Up to 1,450 sheets with optional trays','Secure print release and network security']:p.specSummary||[],downloads:[],videos:p.id==='cwc-4500s'?[{title:'CWC product showcase',url:'https://youtu.be/ZMHBjhLzCh4'},{title:'Install CWC 4500s drivers on an Intel Mac',url:'https://youtu.be/-2EW8k-8_ig'},{title:'Fix Hindi and other language fonts',url:'https://youtu.be/YUYj_QUHZqA'}]:[]},published:null,version:0,status:'Published'}}),
 ...(support as any[]).filter(s=>!(products as any[]).some(p=>p.id.replace(/[^a-z0-9]/gi,'').toLowerCase()===s.name.replace(/[^a-z0-9]/gi,'').toLowerCase())).map(s=>{const id=s.name.toLowerCase().replaceAll(' ','-');return {key:'resource:'+id,kind:'resource',label:s.name+' (support resources)',draft:{id,name:s.name,category:'support',type:'',visible:true,gallery:[],highlights:[],specSummary:[],details:{},downloads:[],videos:[]},published:null,version:0,status:'Published'}}),
 ...blogs.map((b:any)=>({key:'blog:'+b.slug,kind:'blog',label:b.title,draft:{...b,visible:true},published:null,version:0,status:'Published'}))
 ].map(d=>({...d,published:d.draft}))}
