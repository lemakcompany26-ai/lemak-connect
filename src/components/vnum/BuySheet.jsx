import {useEffect,useState} from "react";
import {Loader2,ShieldCheck} from "lucide-react";
import {supabase} from "@/api/supabaseClient";
import {Drawer,DrawerContent,DrawerHeader,DrawerTitle,DrawerDescription} from "@/components/ui/drawer";
import {Button} from "@/components/ui/button";
import {Input} from "@/components/ui/input";
import {useToast} from "@/components/ui/use-toast";
import {formatNaira} from "@/lib/format";

export default function BuySheet({open,onOpen,product,service,country,countryName,price,serverId,onDone}){
 const {toast}=useToast();
 const [quote,setQuote]=useState(undefined),[busy,setBusy]=useState(false),[pin,setPin]=useState("");
 useEffect(()=>{
  let cancelled=false;
  setQuote(undefined);setBusy(false);setPin("");
  if(!open||!service)return;
  if(product==="email"){setQuote({available:false,customerPrice:null,error:"Email purchase pricing is not available in the deployed Supabase quote endpoint yet."});return;}
  supabase.functions.invoke("virtual-numbers",{body:{action:"price",serverId:serverId||"a",service,country:country||"NG"}})
   .then(({data,error})=>{if(cancelled)return;if(error||!data?.customerPrice)throw error||new Error(data?.error||"Price unavailable");setQuote({available:true,customerPrice:Number(data.customerPrice)});})
   .catch(e=>{if(!cancelled)setQuote({available:false,customerPrice:null,error:e.message||"Price unavailable"});});
  return()=>{cancelled=true};
 },[open,service,product,country,serverId]);
 const buy=async()=>{
  if(!pin.trim()){toast({title:"Enter your transaction PIN",variant:"destructive"});return;}
  setBusy(true);
  try{
   const {data,error}=await supabase.functions.invoke("virtual-numbers",{body:{action:"order",product:"sms",serverId:serverId||"a",service,country:country||"NG",pin}});
   if(error)throw error;
   if(!data?.ok)throw new Error(data?.error||"Purchase failed");
   toast({title:"Number ready",description:"Your number has been purchased successfully."});
   setPin("");onDone?.({id:data.rentalId,number:data.number,amount:data.amount,transactionId:data.transactionId});
   onOpen?.(false);
  }catch(e){toast({title:"Purchase failed",description:e.message||"Please try again.",variant:"destructive"});}
  finally{setBusy(false);}
 };
 const finalPrice=quote?.customerPrice;
 return <Drawer open={open} onOpenChange={onOpen}><DrawerContent className="bg-mk-bg border-mk-border">
  <DrawerHeader><DrawerTitle className="font-heading text-sm font-extrabold text-white uppercase">{product==="sms"?"GET YOUR NUMBER":"GET YOUR EMAIL"}</DrawerTitle><DrawerDescription className="text-[11px] text-slate-400">Price and availability are checked by Supabase before purchase.</DrawerDescription></DrawerHeader>
  <div className="px-4 pb-5 space-y-3">
   <div className="rounded-2xl border border-mk-border bg-mk-card2 p-4 space-y-3">
    <div className="flex justify-between gap-3"><span className="text-xs text-slate-400">Service</span><b className="text-sm text-white">{service}</b></div>
    {product==="sms"&&<div className="flex justify-between gap-3"><span className="text-xs text-slate-400">Country</span><b className="text-sm text-white">{countryName||country}</b></div>}
    <div className="flex justify-between gap-3"><span className="text-xs text-slate-400">Availability</span><b className="text-sm text-white">{quote===undefined?"Checking…":quote.available?"Available":"Unavailable"}</b></div>
    <div className="flex justify-between gap-3"><span className="text-xs text-slate-400">Estimated price</span><b className="text-base text-amber-400">{quote===undefined?"Checking…":finalPrice?formatNaira(finalPrice):"Not available"}</b></div>
    {quote?.error&&<p className="text-xs text-red-400">{quote.error}</p>}
   </div>
   {product!=="email"&&<Input type="password" inputMode="numeric" maxLength={8} value={pin} onChange={e=>setPin(e.target.value.replace(/\D/g,""))} placeholder="Enter transaction PIN" className="bg-mk-card2 border-mk-border text-white"/>}
   <Button className="w-full h-12 rounded-full bg-amber-400 text-slate-900 font-extrabold" disabled={busy||!quote?.available||!finalPrice||!pin||product==="email"} onClick={buy}>{busy?<Loader2 className="w-4 h-4 animate-spin"/>:"GET NUMBER"}</Button>
   <p className="text-[10px] text-slate-500 flex items-center justify-center gap-1.5"><ShieldCheck className="w-3.5 h-3.5 text-amber-400"/> Secure checkout from your MoscoPay wallet</p>
  </div>
 </DrawerContent></Drawer>;
}
