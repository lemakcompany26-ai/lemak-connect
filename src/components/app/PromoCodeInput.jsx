import {useState} from 'react';
import {Loader2,CheckCircle2,XCircle,Ticket} from 'lucide-react';
import {supabase} from '@/api/supabaseClient';
import {Input} from '@/components/ui/input';
import {Button} from '@/components/ui/button';
import {formatNaira} from '@/lib/format';

export default function PromoCodeInput({serviceSlug,providerCost,onValidated}){
 const [code,setCode]=useState(''),[state,setState]=useState('idle'),[result,setResult]=useState(null);
 const validate=async()=>{
  if(!code.trim())return;
  setState('checking');
  try{
   const {data,error}=await supabase.functions.invoke('validate-promo-code',{body:{code:code.trim(),serviceSlug,providerCost:providerCost||0}});
   if(error)throw error;
   setResult(data);setState(data?.valid?'valid':'invalid');onValidated?.(data?.valid?data:null);
  }catch(e){setResult({reason:e.message||'Could not validate code'});setState('invalid');onValidated?.(null);}
 };
 return <div className="space-y-2"><div className="flex gap-2"><div className="relative flex-1"><Ticket className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground"/><Input value={code} onChange={e=>{setCode(e.target.value.toUpperCase());setState('idle');onValidated?.(null);}} placeholder="Promo code (optional)" className="pl-10"/></div><Button type="button" variant="outline" onClick={validate} disabled={!code.trim()||state==='checking'}>{state==='checking'?<Loader2 className="w-4 h-4 animate-spin"/>:'Apply'}</Button></div>
 {state==='valid'&&<div className="flex items-center gap-2 text-sm font-medium text-emerald-600"><CheckCircle2 className="w-4 h-4"/>{result.signupBonus?'Active welcome-bonus code':`Promo applied — you save ${formatNaira(result.discount||0)}`}</div>}
 {state==='invalid'&&<div className="flex items-center gap-2 text-sm text-destructive"><XCircle className="w-4 h-4"/>{result?.reason||result?.error||'Invalid promo code'}</div>}</div>;
}
