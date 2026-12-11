import {useEffect,useState} from 'react';
import {Ticket,Loader2,RefreshCw} from 'lucide-react';
import {supabase} from '@/api/supabaseClient';
import {Label} from '@/components/ui/label';
import {formatNairaShort} from '@/lib/format';
import PurchaseFormFooter from '@/components/app/PurchaseFormFooter';
import PurchaseSuccess from '@/components/app/PurchaseSuccess';
import TransactionProcessingOverlay,{PROCESSING_DURATION_MS} from '@/components/app/TransactionProcessingOverlay';

export default function Epin(){
 const [products,setProducts]=useState(null),[errorLoad,setErrorLoad]=useState(''),[selectedPlan,setSelectedPlan]=useState(null),[quantity,setQuantity]=useState('1'),[phone,setPhone]=useState(''),[promo,setPromo]=useState(null),[loading,setLoading]=useState(false),[processing,setProcessing]=useState(false),[error,setError]=useState(''),[success,setSuccess]=useState(null),[pin,setPin]=useState(''),[biometricToken,setBiometricToken]=useState('');

 const loadProducts=async()=>{
  setProducts(null);setErrorLoad('');
  try{
   const {data:d,error:e}=await supabase.functions.invoke('epin',{body:{action:'options',field:'product'}});
   if(e)throw new Error(d?.error||e.message);
   if(d?.error)throw new Error(d.error);
   setProducts((Array.isArray(d)?d:[]).map(p=>({id:p.value,name:p.label,providerCost:Number(p.amount)||0,customerPrice:Number(p.amount)||0})));
  }catch(e){setErrorLoad(e.message||'Could not load ePIN products');setProducts([]);}
 };
 useEffect(()=>{loadProducts();},[]);

 const handleSubmit=async e=>{
  e.preventDefault();setError('');
  if(!selectedPlan)return setError('Select an ePIN product');
  const qty=Math.max(1,Math.floor(Number(quantity)||1));
  if(!phone.trim())return setError('Enter a phone number');
  setLoading(true);setProcessing(true);
  await new Promise(r=>setTimeout(r,PROCESSING_DURATION_MS));
  try{
   const {data:d,error:e2}=await supabase.functions.invoke('epin',{body:{action:'purchase',product:String(selectedPlan.id),quantity:qty,phone:phone.trim(),pin:pin||null,biometricToken:biometricToken||null}});
   if(e2)throw new Error(d?.error||e2.message);
   if(d?.error)throw new Error(d.error);
   if(!d?.transaction_id)throw new Error('No transaction reference was returned. Check your transactions before retrying.');
   setSuccess({id:d.transaction_id,amount:d.amount,status:d.status,recipient:phone,metadata:{product:d.product||selectedPlan.name,pins:d.pins}});
  }catch(e){setError(e.message||'Purchase failed');}
  finally{setLoading(false);setProcessing(false);setBiometricToken('');}
 };

 if(success)return <PurchaseSuccess title="ePIN purchase received!" subtitle={`${success.metadata.product} was requested for ${success.recipient}. Status: ${success.status}.${success.metadata.pins?` PIN: ${JSON.stringify(success.metadata.pins)}`:''}`} transaction={{...success,transaction_id:success.id,transactionId:success.id}} onReset={()=>{setSuccess(null);setSelectedPlan(null);}}/>;

 return <div className="max-w-lg space-y-6">
  <TransactionProcessingOverlay visible={processing}/>
  <div><h1 className="font-heading text-2xl font-extrabold flex items-center gap-2.5"><Ticket className="w-6 h-6 text-primary"/> ePIN & Result Checker</h1><p className="text-sm text-muted-foreground mt-1">Purchase examination pins and result-checking products.</p></div>
  <div className="rounded-3xl border border-border bg-card p-6 space-y-5">
   <div><div className="flex items-center justify-between mb-2.5"><Label>Select Product</Label><button type="button" onClick={loadProducts} className="text-xs font-semibold text-primary flex items-center gap-1"><RefreshCw className="w-3 h-3"/> Refresh</button></div>{products===null&&<div className="py-8 text-center text-sm text-muted-foreground"><Loader2 className="inline w-4 h-4 animate-spin"/> Loading products…</div>}{errorLoad&&<p className="py-4 text-sm text-destructive">{errorLoad}</p>}<div className="max-h-64 overflow-y-auto space-y-2">{(products||[]).map(p=><button key={p.id} type="button" onClick={()=>setSelectedPlan(p)} className={'w-full flex justify-between rounded-xl border-2 p-4 text-left '+(selectedPlan?.id===p.id?'border-primary bg-primary/5':'border-border')}><span className="text-sm font-bold">{p.name}</span><span className="text-sm font-extrabold text-primary">{formatNairaShort(p.customerPrice)}</span></button>)}</div></div>
   <div className="space-y-2"><Label htmlFor="epin-phone">Phone Number</Label><input id="epin-phone" value={phone} onChange={e=>setPhone(e.target.value.replace(/\s/g,'').slice(0,20))} placeholder="08012345678" className="h-12 w-full rounded-md border border-input bg-background px-3 text-base"/></div>
   <div className="space-y-2"><Label htmlFor="epin-quantity">Quantity</Label><input id="epin-quantity" inputMode="numeric" value={quantity} onChange={e=>setQuantity(e.target.value.replace(/\D/g,'').slice(0,3))} className="h-12 w-full rounded-md border border-input bg-background px-3 text-base"/></div>
   <form onSubmit={handleSubmit}><PurchaseFormFooter serviceSlug="epin" providerCost={(selectedPlan?.providerCost||0)*(Number(quantity)||1)} promo={promo} setPromo={setPromo} pin={pin} setPin={setPin} biometricToken={biometricToken} setBiometricToken={setBiometricToken} error={error} submitLabel={selectedPlan?`Purchase ${selectedPlan.name}`:'Select a product'} disabled={!selectedPlan||!phone.trim()||Number(quantity)<1} loading={loading}/></form>
  </div>
 </div>;
          }
