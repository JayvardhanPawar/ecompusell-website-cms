// Complete calendar years/months; leftover days are shown separately, without rounding coverage up.
export function remainingWarranty(expiry:string,checkedOn:string,start?:string){
 const parse=(value:string)=>{if(!/^\d{4}-\d{2}-\d{2}$/.test(value))return null;const date=new Date(value+'T00:00:00Z');return Number.isFinite(date.getTime())&&date.toISOString().slice(0,10)===value?date:null;};
 const end=parse(expiry),today=parse(checkedOn),purchase=start?parse(start):null;
 if(!end||!today||start&&!purchase)return null;
 const from=purchase&&purchase>today?purchase:today;
 if(end<from)return {years:0,months:0,days:0};
 const addMonths=(n:number)=>{const d=new Date(Date.UTC(from.getUTCFullYear(),from.getUTCMonth()+n,1));d.setUTCDate(Math.min(from.getUTCDate(),new Date(Date.UTC(d.getUTCFullYear(),d.getUTCMonth()+1,0)).getUTCDate()));return d;};
 let months=(end.getUTCFullYear()-from.getUTCFullYear())*12+end.getUTCMonth()-from.getUTCMonth();
 if(addMonths(months)>end)months--;
 return {years:Math.floor(months/12),months:months%12,days:Math.round((end.getTime()-addMonths(months).getTime())/86400000)};
}
