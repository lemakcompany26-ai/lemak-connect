import {useEffect,useState} from 'react';
import {Tv,Loader2,RefreshCw,UserCheck,ShieldCheck} from 'lucide-react';
import {supabase} from '@/api/supabaseClient';
import {Button} from '@/components/ui/button';
import {Input} from '@/components/ui/input';
import {Label} from '@/components/ui/label';
import {formatNairaShort} from '@/lib/format';
import PurchaseFormFooter from '@/components/app/PurchaseFormFooter';
import PurchaseSuccess from '@/components/app/PurchaseSuccess';
import TransactionProcessingOverlay,{PROCESSING_DURATION_MS} from '@/components/app/TransactionProcessingOverlay';
import AdSlot from '@/components/ads/AdSlot';

const PROVIDERS=[{code:'dstv',name:'DStv'},{code:'gotv',name:'GOtv'},{code:'startimes',name:'Startimes'}];

export default function Cable(){
 const [cableName,setCableName]=useState('dstv'),[cardNo,setCardNo]=useState(''),[plans,setPlans]=useState(null),[plansError,setPlansError]=useState(''),[selectedPlan,setSelectedPlan]=useState(null),[verified,setVerified]=useState(null),[verifying,setVerifying]=useState(false),[verifyError,setVerifyError]=useState(''),[promo,setPromo]=useState(null),[loading,setLoading]=useState(false),[processing,setProcessing]=useState(false),[error,setError]=useState(''),[success,setSuccess]=useState(null),[pin,setPin]=useState(''),[biometricToken,setBiometricToken]=useState('');

 const loadPlans=async provider=>{
  setPlans(null);setPlansError('');setSelectedPlan(null);
  try{
   const {data,error:e}=await supabase.functions.invoke('cable',{body:{action:'options',field:'package',provider}});
   if(e)throw new Error(e.message);
   if(data?.error)throw new Error(data.error);
   setPlans((Array.isArray(data)?data:[]).map(p=>({id:p.value,name:p.label,providerCost:Number(p.amount)||0,customerPrice:Number(p.amount)||0})));
  }catch(e){setPlansError(e.message||'Could not load packages');setPlans([]);}
 };
 useEffect(()=>{loadPlans(cableName);},[cableName]);

 const handleVerify=async()=>{
  setVerifyError('');setVerified(null);
  if(!/^\d{5,15}$/.test(cardNo))return setVerifyError('Enter a valid smartcard / decoder number first');
  setVerifying(true);
  try{
   const {data:d,error:e}=await supabase.functions.invoke('vtu-services',{body:{action:'cable_verify',cableName,cardNo}});
   if(e)throw new Error(d?.error||e.message);
   if(d?.error)throw new Error(d.error);
   if(!d?.valid)throw new Error('Smartcard verification was not confirmed.');
   setVerified({name:d.customerName||''});
  }catch(e){setVerifyError(e.message||'Verification failed');}
  finally{setVerifying(false);}
 };

 const handleSubmit=async e=>{
  e.preventDefault();setError('');
  if(!verified)return setError('Verify your smartcard number before subscribing');
  if(!selectedPlan)return setError('Select a package');
  setLoading(true);setProcessing(true);
  await new Promise(r=>setTimeout(r,PROCESSING_DURATION_MS));
  try{
   const {data:d,error:e2}=await supabase.functions.invoke('cable',{body:{
    action:'purchase',provider:cableName,smartcard_number:cardNo,
    package:String(selectedPlan.id),phone:cardNo,pin:pin||null,biometricToken:biometricToken||null
   }});
   if(e2)throw new Error(d?.error||e2.message);
   if(d?.error)throw new Error(d.error);
   if(!d?.transaction_id)throw new Error('No transaction reference was returned. Check your transactions before retrying.');
   setSuccess({id:d.transaction_id,amount:d.amount,status:d.status,recipient:cardNo,metadata:{planName:d.package||selectedPlan.name}});
  }catch(e){setError(e.message||'Purchase failed');}
  finally{setLoading(false);setProcessing(false);setBiometricToken('');}
 };

 if(success)return <PurchaseSuccess title="Subscription sent!" subtitle={`${success.metadata.planName} was applied to smartcard ${success.recipient}. Status: ${success.status}.`} transaction={{...success,transaction_id:success.id,transactionId:success.id}} onReset={()=>{setSuccess(null);setSelectedPlan(null);setVerified(null);}}/>;

 return <div className="max-w-lg space-y-6">
  <TransactionProcessingOverlay visible={processing}/><AdSlot placement="cable_top"/>
  <div><h1 className="font-heading text-2xl font-extrabold flex items-center gap-2.5"><Tv className="w-6 h-6 text-primary"/> Cable TV</h1><p className="text-sm text-muted-foreground mt-1">DStv, GOtv & Startimes subscriptions — delivered instantly.</p></div>
  <div className="rounded-3xl border border-border bg-card p-6 space-y-5">
   <div><Label className="mb-2.5 block">Provider</Label><div className="grid grid-cols-3 gap-2">{PROVIDERS.map(p=><button key={p.code} type="button" onClick={()=>{setCableName(p.code);setVerified(null);}} className={'rounded-xl border-2 p-3 text-xs font-bold '+(cableName===p.code?'border-primary bg-primary/5 text-primary':'border-border text-muted-foreground')}>{p.name}</button>)}</div></div>
   <div className="space-y-2"><Label htmlFor="card">Smartcard / Decoder Number</Label><div className="flex gap-2"><Input id="card" inputMode="numeric" value={cardNo} onChange={e=>{setCardNo(e.target.value.replace(/\D/g,'').slice(0,15));setVerified(null);}} placeholder="e.g. 7039288104" className="h-12 text-base"/><Button type="button" variant="outline" className="h-12" onClick={handleVerify} disabled={verifying||!cardNo}>{verifying?<Loader2 className="w-4 h-4 animate-spin"/>:'Verify'}</Button></div>{verifyError&&<p className="text-xs text-destructive">{verifyError}</p>}{verified&&<div className="flex items-center gap-2 rounded-xl bg-emerald-50 border border-emerald-100 px-3 py-2.5 text-sm text-emerald-700"><UserCheck className="w-4 h-4"/> Verified{verified.name?` — ${verified.name}`:''}</div>}</div>
   <div><div className="flex items-center justify-between mb-2.5"><Label>Select Package</Label><button type="button" onClick={()=>loadPlans(cableName)} className="text-xs font-semibold text-primary flex items-center gap-1"><RefreshCw className="w-3 h-3"/> Refresh</button></div>{plans===null&&<div className="py-8 text-center text-sm text-muted-foreground"><Loader2 className="inline w-4 h-4 animate-spin"/> Loading packages…</div>}{plansError&&<p className="py-5 text-sm text-destructive">{plansError}</p>}<div className="max-h-64 overflow-y-auto space-y-2">{(plans||[]).map(p=><button key={p.id} type="button" onClick={()=>setSelectedPlan(p)} className={'w-full flex justify-between rounded-xl border-2 p-4 text-left '+(selectedPlan?.id===p.id?'border-primary bg-primary/5':'border-border')}><span className="text-sm font-bold">{p.name}</span><span className="text-sm font-extrabold text-primary">{formatNairaShort(p.customerPrice)}</span></button>)}</div></div>
   <form onSubmit={handleSubmit}><PurchaseFormFooter serviceSlug="cable" providerCost={selectedPlan?.providerCost||0} promo={promo} setPromo={setPromo} pin={pin} setPin={setPin} biometricToken={biometricToken} setBiometricToken={setBiometricToken} error={error} submitLabel={selectedPlan?`Pay ${formatNairaShort(selectedPlan.customerPrice)}`:'Select a package'} disabled={!selectedPlan||!verified} loading={loading}/></form>
   <p className="flex items-center gap-1.5 text-xs text-muted-foreground"><ShieldCheck className="w-3.5 h-3.5"/> Funds are held safely — instant refund if the subscription fails.</p>
  </div>
 </div>;
}
