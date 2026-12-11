'use client';
import {useFormConfig} from './public';
export default function ExtraFields({kind}:{kind:string}){const cfg=useFormConfig(kind);return cfg.fields?.length?<fieldset className="extra-form-fields"><legend>Additional details</legend>{cfg.fields.map((f:any)=><label key={f.id}>{f.label}{f.required?' *':''}{f.type==='textarea'?<textarea name={'extra_'+f.id} required={f.required} placeholder={f.placeholder} maxLength={500}/>:<input type={f.type} name={'extra_'+f.id} required={f.required} placeholder={f.placeholder} maxLength={500}/>}</label>)}</fieldset>:null}
