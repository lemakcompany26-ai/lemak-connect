import{useEffect,useState}from"react";
import{Loader2,Save,Calculator}from"lucide-react";
import{supabase}from"@/api/supabaseClient";
import{Button}from"@/components/ui/button";
import{Input}from"@/components/ui/input";
import{Label}from"@/components/ui/label";
import{useToast}from"@/components/ui/use-toast";
import{formatNaira}from"@/lib/format";
const KEYS=["marketplace_commission_percent","marketplace_buyer_fee_percent","marketplace_buyer_fixed_fee","marketplace_seller_listing_fee","marketplace_fixed_fee","marketplace_minimum_fee","marketplace_maximum_fee","marketplace_currency"];
const LABELS={"marketplace_commission_percent":"Seller commission (%)","marketplace_buyer_fee_percent":"Buyer fee (%)","marketplace_buyer_fixed_fee":"Buyer fixed fee (₦)","marketplace_seller_listing_fee":"Seller listing fee (₦)","marketplace_fixed_fee":"Seller fixed fee (₦)","marketplace_minimum_fee":"Minimum seller fee (₦)","marketplace_maximum_fee":"Maximum seller fee (₦)","marketplace_currency":"Currency"};
export default function AdminPricing(){
 const{toast}=useToast();const[form,setForm]=useState({marketplace_commission_percent:"",marketplace_buyer_fee_percent:"",marketplace_buyer_fixed_fee:"",marketplace_seller_listing_fee:"",marketplace_fixed_fee:"",marketplace_minimum_fee:"",marketplace_maximum_fee:"",marketplace_currency:"NGN"}),[loading,setLoading]=useState(true),[saving,setSaving]=useState(false),[error,setError]=useState("");
 useEffect(()=>{let live=true;(async()=>{try{
  const{data,error}=await supabase.from("admin_settings").select("key,value").in("key",KEYS);
  if(error)throw error;
  if(live){const next={...form};(data||[]).forEach(x=>{if(KEYS.includes(x.key))next[x.key]=String(x.value??"");});setForm(next);}
 }catch(e){if(live)setError(e.message||"Could not load pricing settings. Check admin_settings RLS.");}finally{if(live)setLoading(false);}})();return()=>{live=false};},[]);
 const set=(k,v)=>setForm(f=>({...f,[k]:v}));
 const save=async()=>{setSaving(true);setError("");try{
  const numeric={};for(const k of KEYS.filter(k=>k!=="marketplace_currency")){const v=form[k];if(v==="")continue;const n=Number(v);if(!Number.isFinite(n)||n<0)throw Error("Enter valid non-negative fee values.");if(k.includes("percent")&&n>100)throw Error("Percentage fees cannot exceed 100.");numeric[k.replace("marketplace_","").replace("commission_percent","commissionPercent").replace("buyer_fee_percent","buyerFeePercent").replace("buyer_fixed_fee","buyerFixedFee").replace("seller_listing_fee","sellerListingFee").replace("fixed_fee","fixedFee").replace("minimum_fee","minimumFee").replace("maximum_fee","maximumFee")]=n;}
  const{data,error}=await supabase.functions.invoke("admin-action",{body:{action:"save_marketplace_charges",data:{commissionPercent:numeric.commissionPercent,buyerFeePercent:numeric.buyerFeePercent,buyerFixedFee:numeric.buyerFixedFee,sellerListingFee:numeric.sellerListingFee,fixedFee:numeric.fixedFee,minimumFee:numeric.minimumFee,maximumFee:numeric.maximumFee,currency:form.marketplace_currency||"NGN"}}});
  if(error)throw error;if(!data?.ok)throw Error(data?.error||"Pricing update failed.");toast({title:"Marketplace pricing saved"});
 }catch(e){setError(e.message||"Could not save pricing.");toast({title:"Save failed",description:e.message,variant:"destructive"});}finally{setSaving(false);}};
 return <div className="space-y-6">
  <div><h1 className="font-heading text-2xl font-extrabold">Pricing & Fees</h1><p className="text-sm text-muted-foreground mt-1">Marketplace pricing supported by the deployed admin backend.</p></div>
  {loading?<div className="p-10 flex justify-center"><Loader2 className="w-5 h-5 animate-spin text-primary"/></div>:<div className="rounded-2xl border border-border bg-card p-5 space-y-5">
   {error&&<p className="rounded-lg bg-destructive/10 p-3 text-sm text-destructive">{error}</p>}
   <div className="grid sm:grid-cols-2 gap-4">{KEYS.map(k=><div key={k} className="space-y-2"><Label htmlFor={k}>{LABELS[k]}</Label><Input id={k} type={k==="marketplace_currency"?"text":"number"} min="0" step="0.01" value={form[k]} onChange={e=>set(k,e.target.value)} placeholder={k==="marketplace_currency"?"NGN":"0"}/></div>)}</div>
   <div className="rounded-xl bg-muted/50 p-3 text-xs text-muted-foreground flex gap-2"><Calculator className="w-4 h-4 shrink-0"/>Marketplace fees are calculated by the server. Other VTU service fee-rule management requires a dedicated Supabase endpoint and database migration.</div>
   <Button onClick={save} disabled={saving||loading} className="h-11 font-semibold">{saving?<Loader2 className="w-4 h-4 mr-2 animate-spin"/>:<Save className="w-4 h-4 mr-2"/>}Save marketplace pricing</Button>
  </div>}
 </div>;
                                                                                                                                      }
