import {useEffect,useRef,useState} from 'react';
import {CheckCircle2,Gift,Loader2,XCircle} from 'lucide-react';
import {supabase} from '@/api/supabaseClient';
import {Input} from '@/components/ui/input';

export default function SignupPromoInput({value,onChange,id='promoCode'}){
 const [state,setState]=useState('idle'),[info,setInfo]=useState(null),timer=useRef(null);
 useEffect(()=>{
  const code=String(value||'').trim();clearTimeout(timer.current);
  if(!code){setState('idle');setInfo(null);return;}
  setState('checking');
  timer.current=setTimeout(async()=>{
   try{
    const {data,error}=await supabase.functions.invoke('validate-promo-code',{body:{code,forSignup:true}});
    if(error)throw error;
    setInfo(data);setState(data?.valid?'valid':'invalid');
   }catch(e){setInfo({reason:e.message||'Could not check this code'});setState('invalid');}
  },500);
  return()=>clearTimeout(timer.current);
 },[value]);
 return <div className="space-y-2"><div className="relative"><Gift className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground"/><Input id={id} value={value||''} onChange={e=>onChange(e.target.value.toUpperCase())} className="h-12 pl-10" placeholder="Enter promo code"/></div>
 {state==='checking'&&<p className="flex items-center gap-2 text-xs text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin"/>Checking promo code...</p>}
 {state==='valid'&&<p className="flex items-center gap-2 text-sm font-medium text-emerald-500"><CheckCircle2 className="h-4 w-4"/>Promo code active</p>}
 {state==='invalid'&&<p className="flex items-center gap-2 text-sm font-medium text-destructive"><XCircle className="h-4 w-4"/>{info?.reason||info?.error||'Invalid promo code'}</p>}</div>;
}
