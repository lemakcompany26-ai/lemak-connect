import {useEffect,useState} from 'react';
import {Lightbulb,GraduationCap,Globe,Loader2,RefreshCw,ShieldCheck,UserCheck} from 'lucide-react';
import {supabase} from '@/api/supabaseClient';
import {Input} from '@/components/ui/input';
import {Label} from '@/components/ui/label';
import {formatNairaShort} from '@/lib/format';
import PurchaseFormFooter from '@/components/app/PurchaseFormFooter';
import PurchaseSuccess from '@/components/app/PurchaseSuccess';
import TransactionProcessingOverlay,{PROCESSING_DURATION_MS} from '@/components/app/TransactionProcessingOverlay';
import AdSlot from '@/components/ads/AdSlot';

const CONFIG={
 electricity:{title:'Electricity',description:'Validate your meter and pay your electricity bill.',icon:Lightbulb,recipient:'Meter number',placeholder:'Enter your meter number'},
 education:{title:'Education',description:'Purchase WAEC, JAMB and NECO products.',icon:GraduationCap,recipient:'Phone number or account ID',placeholder:'Enter the recipient number or account ID'},
 broadband:{title:'Broadband',description:'Choose a home or office internet plan.',icon:Globe,recipient:'Account number',placeholder:'Enter your account number'}
};

export default function LiveVtuService({serviceType}){
 const config=CONFIG[serviceType];
 const [plans,setPlans]=useState(null),[plansError,setPlansError]=useState(''),[selectedPlan,setSelectedPlan]=useState(null),[recipient,setRecipient]=useState(''),[amount,setAmount]=useState(''),[meterType,setMeterType]=useState('prepaid'),[disco,setDisco]=useState(''),[phone,setPhone]=useState(''),[verified,setVerified]=useState(false),[verifying,setVerifying]=useState(false),[verifyError,setVerifyError]=useState(''),[promo,setPromo]=useState(null),[loading,setLoading]=useState(false),[processing,setProcessing]=useState(false),[error,setError]=useState(''),[success,setSuccess]=useState(null),[pin,setPin]=useState(''),[biometricToken,setBiometricToken]=useState('');

 const loadPlans=async()=>{
  setPlans(null);setPlansError('');setSelectedPlan(null);
  try{
   const action=serviceType+'_plans';
   const {data:d,error:e}=await supabase.functions.invoke('vtu-services',{body:{action}});
   if(e)throw new Error(d?.error||e.message);
   if(d?.error)throw new Error(d.error);
   const list=Array.isArray(d?.plans)?d.plans:[];
   setPlans(list);
   if(serviceType==='electricity'&&list[0])setDisco(String(list[0].id));
  }catch(e){setPlansError(e.message||'Could not load plans');setPlans([]);}
 };
 useEffect(()=>{loadPlans();},[serviceType]);

 const verifyMeter=async()=>{
  setVerifyError('');setVerified(false);
  if(!recipient.trim())return setVerifyError('Enter your meter number');
  setVerifying(true);
  try{
   const {data:d,error:e}=await supabase.functions.invoke('vtu-services',{body:{action:'electricity_verify',meterNumber:recipient,disco,meterType,phone}});
   if(e)throw new Error(d?.error||e.message);
   if(d?.error)throw new Error(d.error);
   if(!d?.valid)throw new Error('Meter verification was not confirmed.');
   setVerified(true);
  }catch(e){setVerifyError(e.message||'Meter verification failed');}
  finally{setVerifying(false);}
 };

 const handleSubmit=async e=>{
  e.preventDefault();setError('');
  if(!selectedPlan)return setError('Select an available plan');
  if(recipient.trim().length<3)return setError(`Enter a valid ${config.recipient.toLowerCase()}`);
  if(serviceType==='electricity'&&(!verified||!Number(amount)||Number(amount)<500))return setError('Verify your meter and enter an amount of at least ₦500');
  setLoading(true);setProcessing(true);
  await new Promise(r=>setTimeout(r,PROCESSING_DURATION_MS));
  try{
   let fn,body;
   if(serviceType==='electricity'){
    fn='electricity';body={action:'purchase',disco,meter_number:recipient,meter_type:meterType,amount:Number(amount),phone:phone||recipient};
   }else if(serviceType==='education'){
    fn='education';body={action:'purchase',product:String(selectedPlan.id),quantity:1,phone:recipient};
   }else{
    fn='broadband';body={action:'purchase',provider:String(selectedPlan.providerName||selectedPlan.id),account_number:recipient,plan:String(selectedPlan.id),phone:phone||recipient};
   }
   body.pin=pin||null;body.biometricToken=biometricToken||null;
   const {data:d,error:e2}=await supabase.functions.invoke(fn,{body});
   if(e2)throw new Error(d?.error||e2.message);
   if(d?.error)throw new Error(d.error);
   if(!d?.transaction_id)throw new Error('No transaction reference was returned. Check your transactions before retrying.');
   setSuccess({id:d.transaction_id,amount:d.amount,status:d.status,recipient,metadata:{planName:d.plan||d.product||selectedPlan.name,token:d.token}});
  }catch(e){setError(e.message||'Purchase failed');}
  finally{setLoading(false);setProcessing(false);setBiometricToken('');}
 };

 if(success)return <PurchaseSuccess title={`${config.title} request received`} subtitle={`${success.metadata.planName||config.title} was requested for ${success.recipient}. Status: ${success.status}.${success.metadata.token?` Electricity token: ${success.metadata.token}`:''}`} transaction={{...success,transaction_id:success.id,transactionId:success.id}} onReset={()=>{setSuccess(null);setSelectedPlan(null);setRecipient('');setVerified(false);}}/>;

 const Icon=config.icon;
 return <div className="max-w-lg space-y-6 bg-background">
  <TransactionProcessingOverlay visible={processing}/>
  {serviceType==='electricity'&&<AdSlot placement="electricity_top"/>}
  <div><h1 className="font-heading text-2xl font-extrabold flex items-center gap-2.5"><Icon className="w-6 h-6 text-primary"/>{config.title}</h1><p className="text-sm text-muted-foreground mt-1">{config.description}</p></div>
  <div className="rounded-3xl border border-border bg-card p-6 space-y-5">
   {serviceType==='electricity'&&<div><Label className="mb-2.5 block">Meter type</Label><div className="grid grid-cols-2 gap-2">{['prepaid','postpaid'].map(t=><button key={t} type="button" onClick={()=>{setMeterType(t);setVerified(false);}} className={'rounded-xl border-2 p-3 text-xs font-bold capitalize '+(meterType===t?'border-primary bg-primary/5 text-primary':'border-border text-muted-foreground')}>{t}</button>)}</div></div>}
   <div><div className="flex justify-between items-center mb-2.5"><Label>{serviceType==='electricity'?'Select electricity provider':'Select an available plan'}</Label><button type="button" onClick={loadPlans} className="text-xs text-primary flex items-center gap-1"><RefreshCw className="w-3 h-3"/> Refresh</button></div>{plans===null&&<div className="py-8 text-center text-sm text-muted-foreground"><Loader2 className="inline w-4 h-4 animate-spin"/> Loading plans…</div>}{plansError&&<p className="py-5 text-sm text-destructive">{plansError}</p>}<div className="max-h-72 overflow-y-auto space-y-2">{(plans||[]).map(p=><button key={p.id} type="button" onClick={()=>{setSelectedPlan(p);if(serviceType==='electricity'){setDisco(String(p.id));setVerified(false);}}} className={'w-full flex items-center justify-between gap-3 rounded-xl border-2 p-4 text-left '+(selectedPlan?.id===p.id?'border-primary bg-primary/5':'border-border')}><span className="min-w-0"><span className="block text-sm font-bold truncate">{p.name}</span>{p.providerName&&<span className="block text-xs text-muted-foreground">{p.providerName}</span>}</span><span className="text-sm font-extrabold text-primary shrink-0">{serviceType==='electricity'?'Select':formatNairaShort(p.customerPrice||0)}</span></button>)}</div></div>
   <div className="space-y-2"><Label htmlFor={`${serviceType}-recipient`}>{config.recipient}</Label><Input id={`${serviceType}-recipient`} value={recipient} onChange={e=>{setRecipient(e.target.value.replace(/\s/g,'').slice(0,40));setVerified(false);}} placeholder={config.placeholder} className="h-12 text-base"/></div>
   {serviceType==='electricity'&&<><div className="space-y-2"><Label htmlFor="electricity-phone">Phone number</Label><Input id="electricity-phone" value={phone} onChange={e=>setPhone(e.target.value.replace(/\s/g,'').slice(0,20))} placeholder="08012345678" className="h-12 text-base"/></div><button type="button" onClick={verifyMeter} disabled={verifying||!recipient||!disco} className="w-full rounded-xl border border-border py-3 text-sm font-semibold">{verifying?<Loader2 className="inline w-4 h-4 animate-spin"/>:'Verify meter'}</button>{verifyError&&<p className="text-xs text-destructive">{verifyError}</p>}{verified&&<p className="flex items-center gap-2 text-sm text-emerald-600"><UserCheck className="w-4 h-4"/> Meter verified</p>}<div className="space-y-2"><Label htmlFor="electricity-amount">Amount (₦)</Label><Input id="electricity-amount" inputMode="numeric" value={amount} onChange={e=>setAmount(e.target.value.replace(/\D/g,'').slice(0,8))} placeholder="Minimum ₦500" className="h-12 text-base"/></div></>}
   <form onSubmit={handleSubmit} className="space-y-4"><PurchaseFormFooter serviceSlug={serviceType} providerCost={serviceType==='electricity'?Number(amount)||0:selectedPlan?.providerCost||0} promo={promo} setPromo={setPromo} pin={pin} setPin={setPin} biometricToken={biometricToken} setBiometricToken={setBiometricToken} error={error} submitLabel={selectedPlan?(serviceType==='electricity'?`Pay ${formatNairaShort(Number(amount)||0)}`:`Pay ${formatNairaShort(selectedPlan.customerPrice||0)}`):'Select a plan'} disabled={!selectedPlan||recipient.trim().length<3||(serviceType==='electricity'&&(!verified||Number(amount)<500))} loading={loading}/></form>
   <p className="flex items-center gap-1.5 text-xs text-muted-foreground"><ShieldCheck className="w-3.5 h-3.5"/> Your wallet is debited once and refunded automatically if the provider rejects the order.</p>
  </div>
 </div>;
}

export function Electricity(){return <LiveVtuService serviceType="electricity"/>;}
export function Education(){return <LiveVtuService serviceType="education"/>;}
export function Broadband(){return <LiveVtuService serviceType="broadband"/>;}
