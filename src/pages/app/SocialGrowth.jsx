import {useEffect,useRef,useState} from 'react';
import {TrendingUp,Loader2,Search} from 'lucide-react';
import {supabase} from '@/api/supabaseClient';
import {Input} from '@/components/ui/input';
import {Label} from '@/components/ui/label';
import {Select,SelectContent,SelectItem,SelectTrigger,SelectValue} from '@/components/ui/select';
import {formatNaira} from '@/lib/format';
import PurchaseFormFooter from '@/components/app/PurchaseFormFooter';
import PurchaseSuccess from '@/components/app/PurchaseSuccess';
import TransactionProcessingOverlay,{PROCESSING_DURATION_MS} from '@/components/app/TransactionProcessingOverlay';

export default function SocialGrowth(){
 const [services,setServices]=useState(null),[servicesError,setServicesError]=useState(''),[category,setCategory]=useState(''),[search,setSearch]=useState(''),[selectedService,setSelectedService]=useState(null),[link,setLink]=useState(''),[quantity,setQuantity]=useState(''),[promo,setPromo]=useState(null),[loading,setLoading]=useState(false),[processing,setProcessing]=useState(false),[error,setError]=useState(''),[success,setSuccess]=useState(null),[pin,setPin]=useState(''),[biometricToken,setBiometricToken]=useState('');
 const searchTimer=useRef(null);

 const loadServices=async()=>{
  setServices(null);setServicesError('');setSelectedService(null);
  try{
   const {data:d,error:e}=await supabase.functions.invoke('smm-order',{body:{action:'catalog'}});
   if(e)throw new Error(d?.error||e.message);
   if(d?.error)throw new Error(d.error);
   setServices(Array.isArray(d)?d:Array.isArray(d?.services)?d.services:[]);
  }catch(e){setServicesError(e.message||'Could not load services');setServices([]);}
 };
 useEffect(()=>{loadServices();},[]);

 const categories=[...new Set((services||[]).map(s=>s.category).filter(Boolean))];
 const filtered=(services||[]).filter(s=>(!category||s.category===category)&&(!search||`${s.name} ${s.category}`.toLowerCase().includes(search.toLowerCase())));
 const qty=Math.floor(Number(quantity)||0);
 const validQty=!!selectedService&&qty>=(Number(selectedService.min)||1)&&(!selectedService.max||qty<=Number(selectedService.max));
 const displayPrice=selectedService&&validQty?Math.ceil((Number(selectedService.rate)*qty)/1000):null;

 const handleSubmit=async e=>{
  e.preventDefault();setError('');
  if(!selectedService)return setError('Select a service');
  if(!link.trim())return setError('Enter the link the order should be delivered to');
  if(!validQty)return setError(`Enter a quantity between ${selectedService.min} and ${selectedService.max}`);
  setLoading(true);setProcessing(true);
  await new Promise(r=>setTimeout(r,PROCESSING_DURATION_MS));
  try{
   const {data:d,error:e2}=await supabase.functions.invoke('smm-order',{body:{action:'purchase',service:String(selectedService.id),link:link.trim(),quantity:qty,pin:pin||null,biometricToken:biometricToken||null}});
   if(e2)throw new Error(d?.error||e2.message);
   if(d?.error)throw new Error(d.error);
   if(!d?.transaction_id)throw new Error('No order reference was returned. Check your transactions before retrying.');
   setSuccess({id:d.transaction_id,orderId:d.order_id,amount:d.amount,status:d.status,recipient:link,metadata:{serviceName:d.service||selectedService.name,quantity:qty}});
  }catch(e){setError(e.message||'Order failed');}
  finally{setLoading(false);setProcessing(false);setBiometricToken('');}
 };

 if(success)return <PurchaseSuccess title="Order placed!" subtitle={`${success.metadata.serviceName} × ${success.metadata.quantity.toLocaleString()} is being delivered to ${success.recipient}. Status: ${success.status}. Order ID: ${success.orderId||success.id}`} transaction={{...success,transaction_id:success.id,transactionId:success.id}} onReset={()=>{setSuccess(null);setSelectedService(null);setQuantity('');setLink('');}} resetLabel="New order"/>;

 return <div className="max-w-lg space-y-6">
  <TransactionProcessingOverlay visible={processing}/>
  <div><h1 className="font-heading text-2xl font-extrabold flex items-center gap-2.5"><TrendingUp className="w-6 h-6 text-primary"/> Social Growth</h1><p className="text-sm text-muted-foreground mt-1">Real likes, views, followers & more — order straight from your wallet.</p></div>
  <div className="rounded-3xl border border-border bg-card p-6 space-y-5">
   <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
    <div className="space-y-1.5"><Label>Category</Label><Select value={category||'all'} onValueChange={v=>setCategory(v==='all'?'':v)}><SelectTrigger className="h-11"><SelectValue placeholder="All categories"/></SelectTrigger><SelectContent className="max-h-64"><SelectItem value="all">All categories</SelectItem>{categories.map(c=><SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent></Select></div>
    <div className="space-y-1.5"><Label htmlFor="search">Search</Label><div className="relative"><Search className="w-4 h-4 absolute left-3 top-3.5 text-muted-foreground"/><Input id="search" value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search services…" className="h-11 pl-9"/></div></div>
   </div>
   <div><Label className="mb-2.5 block">Select Service</Label>{services===null&&<div className="py-8 text-center text-sm text-muted-foreground"><Loader2 className="inline w-4 h-4 animate-spin"/> Loading services…</div>}{servicesError&&<p className="py-5 text-sm text-destructive">{servicesError}</p>}{services&&filtered.length===0&&!servicesError&&<p className="py-5 text-sm text-muted-foreground">No services match your search.</p>}<div className="max-h-72 overflow-y-auto space-y-2">{filtered.map(s=><button key={s.id} type="button" onClick={()=>{setSelectedService(s);setQuantity('');}} className={'w-full rounded-xl border-2 p-4 text-left '+(selectedService?.id===s.id?'border-primary bg-primary/5':'border-border')}><div className="text-sm font-bold">{s.name}</div><div className="mt-1 flex justify-between text-xs text-muted-foreground"><span>{s.category}</span><span>₦{Number(s.rate).toFixed(2)} / 1,000 · min {Number(s.min).toLocaleString()}</span></div></button>)}</div></div>
   {selectedService&&<><div className="space-y-2"><Label htmlFor="link">Link / Username</Label><Input id="link" value={link} onChange={e=>setLink(e.target.value.trim().slice(0,300))} placeholder="https://…" className="h-12 text-base"/></div><div className="space-y-2"><Label htmlFor="quantity">Quantity ({Number(selectedService.min).toLocaleString()} – {Number(selectedService.max).toLocaleString()})</Label><Input id="quantity" inputMode="numeric" value={quantity} onChange={e=>setQuantity(e.target.value.replace(/\D/g,''))} placeholder={`e.g. ${selectedService.min}`} className="h-12 text-base"/></div></>}
   <form onSubmit={handleSubmit} className="space-y-4">{displayPrice!==null&&<div className="flex items-center justify-between rounded-xl bg-primary/5 border border-primary/20 px-4 py-3 text-sm"><span className="text-muted-foreground">Estimated total for {qty.toLocaleString()}</span><span className="font-extrabold text-primary">{formatNaira(displayPrice)}</span></div>}<PurchaseFormFooter serviceSlug="smm" providerCost={displayPrice||0} promo={promo} setPromo={setPromo} pin={pin} setPin={setPin} biometricToken={biometricToken} setBiometricToken={setBiometricToken} error={error} submitLabel={displayPrice!==null?`Place order — ${formatNaira(displayPrice)}`:'Select a service & quantity'} disabled={!selectedService||!link||!validQty} loading={loading}/></form>
   <p className="text-xs text-muted-foreground">Delivery speed depends on the service. Your order reference appears on your receipt immediately.</p>
  </div>
 </div>;
}
