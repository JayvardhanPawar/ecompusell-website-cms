const field=(id:string,label:string,type='text',required=true)=>({id,label,type,required,placeholder:''});
export const formDefaults:Record<string,any>={
quote:{id:'quote',title:'Your next CWC starts here.',description:'Tell us the printer and quantity you need.',recipient:'info@ecompusell.com',submitLabel:'Continue in email',fields:[field('name','Name'),field('email','Email ID','email'),field('company','Company'),field('city','City'),field('quantity','Quantity','number'),field('requirement','Requirement','textarea')],copy:{}},
partner:{id:'partner',title:'Let’s grow together.',description:'Share your business details with our partnership team.',recipient:'info@ecompusell.com',submitLabel:'Continue in email',fields:[field('name','Name'),field('email','Email ID','email'),field('company','Company'),field('city','City'),field('requirement','Tell us about your business','textarea')],copy:{}},
careers:{id:'careers',title:'Career application',recipient:'hr@ecompusell.com',copy:{},fields:[]},
registration:{id:'registration',title:'Warranty registration',recipient:'support@ecompusell.com',copy:{},fields:[]},
plan:{id:'plan',title:'Care plan enquiry',recipient:'info@ecompusell.com',copy:{},fields:[]},
complaint:{id:'complaint',title:'Service complaint',recipient:'support@ecompusell.com',copy:{},fields:[]},
feedback:{id:'feedback',title:'Customer feedback',recipient:'support@ecompusell.com',copy:{},fields:[]}
};
export function mergeForm(id:string,data?:any){return {...formDefaults[id],...data}}

const fixedLabels:Record<string,string[]>={careers:['Full name *','Email *','Phone *','Qualification *','Experience *','Attach your CV *','Submit application'],registration:['Full name *','Email address *','Phone number *','Serial number ','Purchase date *','Dealer / store (optional)','City / state *','Submit registration request'],plan:['Full name *','Email address *','Phone number *','Serial number ','Company (optional)','City / state *','Your requirements','Request plan details'],complaint:['Full name *','Phone number *','Email address *','Company name ','Printer / product name *','Serial number ','Subject *','Describe the issue *','Site address *','City *','State / UT *','PIN code *','Submit support request','Let’s get you printing again.'],feedback:['Full name *','Email *','Your feedback *','Submit feedback']};for(const[id,labels]of Object.entries(fixedLabels))formDefaults[id].copy=Object.fromEntries(labels.map(x=>[x,x]));
