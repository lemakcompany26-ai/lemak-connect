import {useEffect,useState} from 'react';
import {Trophy,Loader2,UserCheck,ShieldCheck} from 'lucide-react';
import {supabase} from '@/api/supabaseClient';
import {Button} from '@/components/ui/button';
import {Input} from '@/components/ui/input';
import {Label} from '@/components/ui/label';
import {formatNaira,formatNairaShort} from '@/lib/format';
import PurchaseFormFooter from '@/components/app/PurchaseFormFooter';
import PurchaseSuccess from '@/components/app/PurchaseSuccess';
import TransactionProcessingOverlay,{PROCESSING_DURATION_MS} from '@/components/app/TransactionProcessingOverlay';

export default function Betting(){
 const [providers,setProviders]=useState([]),[billerCode,setBillerCode]=useState(''),[customerId,setCustomerId]=useState(''),[amount,setAmount]=useState(''),[verified,setVerified]=useState(null),[verifying,setVerifying]=useState(false),[verifyError,setVerifyError]=useState(''),[promo,setPromo]=useState(null),[loading,setLoading]=useState(false),[processing,setProcessing]=useState(false),[error,setError]=useState(''),[success,setSuccess]=useState(null),[pin,setPin]=useState(''),[biometricToken,setBiometricToken]=useState('');

 useEffect(()=>{(async()=>{
  const {data:d,error:e}=await supabase.functions.invoke('betting',{body:{action:'options',field:'provider'}});
  if(!e&&!d?.error){const list=(Array.isArray(d)?d:[]).map(p=>({code:p.value,name:p.label}));setProviders(list);if(list[0])setBillerCode(list[0].code);}
 })();},[]);

 const provider=providers.find(p=>p.code===billerCode);
 const handleValidate=async()=>{
  setVerifyError('');setVerified(null);
  if(!billerCode)return setVerifyError('Select a betting platform first');
  if(customerId.length<3)return setVerifyError('Enter your betting account / user ID first');
  setVerifying(true);
  try{
   const {data:d,error:e}=await supabase.functions.invoke('vtu-services',{body:{action:'betting_validate',billerCode,customerId}});
   if(e)throw new Error(d?.error||e.message);
   if(d?.error)throw new Error(d.error);
   if(!d?.valid)throw new Error('Betting account validation was not confirmed.');
   setVerified({name:d.customerName||''});
  }catch(e){setVerifyError(e.message||'Validation failed');}
  finally{setVerifying(false);}
 };

 const handleSubmit=async e=>{
  e.preventDefault();setError('');
  if(!verified)return setError('Validate your betting ID before funding');
  const n=Number(amount);
  if(!n||n<100)return setError('Minimum funding is ₦100');
  setLoading(true);setProcessing(true);
  await new Promise(r=>setTimeout(r,PROCESSING_DURATION_MS));
  try{
   const {data:d,error:e2}=await supabase.functions.invoke('betting',{body:{action:'purchase',provider:billerCode,customer_number:customerId,amount:n,phone:customerId,pin:pin||null,biometricToken:biometricToken||null}});
   if(e2)throw new Error(d?.error||e2.message);
   if(d?.error)throw new Error(d.error);
   if(!d?.transaction_id)throw new Error('No transaction reference was returned. Check your transactions before retrying.');
   setSuccess({id:d.transaction_id,amount:d.amount,status:d.status,recipient:customerId,metadata:{providerName:provider?.name||billerCode}});
  }catch(e){setError(e.message||'Funding failed');}
  finally{setLoading(false);setProcessing(false);setBiometricToken('');}
 };

 if(success)return <PurchaseSuccess title="Wallet funding request received!" subtitle={`${formatNaira(success.amount)} was requested for your ${success.metadata.providerName} account (${success.recipient}). Status: ${success.status}.`} transaction={{...success,transaction_id:success.id,transactionId:success.id}} onReset={()=>{setSuccess(null);setVerified(null);setAmount('');}}/>;

 const amountNum=Number(amount)||0,estimate=promo?Math.max(0,amountNum-(promo.discount||0)):amountNum;
 return <div className="max-w-lg space-y-6">
  <TransactionProcessingOverlay visible={processing}/>
  <div><h1 className="font-heading text-2xl font-extrabold flex items-center gap-2.5"><Trophy className="w-6 h-6 text-primary"/> Betting</h1><p className="text-sm text-muted-foreground mt-1">Fund Bet9ja, SportyBet, 1xBet and more — instantly.</p></div>
  <div className="rounded-3xl border border-border bg-card p-6 space-y-5">
   <div><Label className="mb-2.5 block">Platform</Label><div className="grid grid-cols-2 sm:grid-cols-4 gap-2">{providers.map(p=><button key={p.code} type="button" onClick={()=>{setBillerCode(p.code);setVerified(null);setVerifyError('');}} className={'rounded-xl border-2 p-3 text-xs font-bold '+(billerCode===p.code?'border-primary bg-primary/5 text-primary':'border-border text-muted-foreground')}>{p.name}</button>)}</div>{!providers.length&&<p className="text-xs text-muted-foreground">Loading betting platforms…</p>}</div>
   <div className="space-y-2"><Label htmlFor="customer">Betting Account / User ID</Label><div className="flex gap-2"><Input id="customer" value={customerId} onChange={e=>{setCustomerId(e.target.value.replace(/\s/g,'').slice(0,30));setVerified(null);}} placeholder="e.g. 1234567890" className="h-12 text-base"/><Button type="button" variant="outline" className="h-12" onClick={handleValidate} disabled={verifying||!customerId||!billerCode}>{verifying?<Loader2 className="w-4 h-4 animate-spin"/>:'Validate'}</Button></div>{verifyError&&<p className="text-xs text-destructive">{verifyError}</p>}{verified&&<div className="flex items-center gap-2 rounded-xl bg-emerald-50 border border-emerald-100 px-3 py-2.5 text-sm text-emerald-700"><UserCheck className="w-4 h-4"/> ID valid{verified.name?` — ${verified.name}`:''}</div>}</div>
   <div className="space-y-2"><Label htmlFor="amount">Amount (₦)</Label><Input id="amount" inputMode="numeric" value={amount} onChange={e=>setAmount(e.target.value.replace(/\D/g,'').slice(0,7))} placeholder="Minimum ₦100" className="h-12 text-base"/><div className="flex gap-2">{[500,1000,2000,5000].map(a=><button key={a} type="button" onClick={()=>setAmount(String(a))} className="flex-1 rounded-lg border border-border py-2 text-xs font-semibold text-muted-foreground">{formatNairaShort(a)}</button>)}</div></div>
   <form onSubmit={handleSubmit}><PurchaseFormFooter serviceSlug="betting" providerCost={amountNum} promo={promo} setPromo={setPromo} pin={pin} setPin={setPin} biometricToken={biometricToken} setBiometricToken={setBiometricToken} error={error} submitLabel={amountNum>=100&&provider?`Fund ${provider.name} — ${formatNaira(estimate)}`:'Enter an amount'} disabled={!amountNum||amountNum<100||!verified} loading={loading}/></form>
   <p className="flex items-center gap-1.5 text-xs text-muted-foreground"><ShieldCheck className="w-3.5 h-3.5"/> Funds are held safely — instant refund if funding fails.</p>
  </div>
 </div>;
                    }
