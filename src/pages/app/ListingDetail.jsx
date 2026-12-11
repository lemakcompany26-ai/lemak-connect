import {useEffect,useState} from "react";
import {useNavigate,useParams} from "react-router-dom";
import {ArrowLeft,BadgeDollarSign,Loader2,ShieldCheck,Users} from "lucide-react";
import {supabase} from "@/api/supabaseClient";
import {Button} from "@/components/ui/button";
import {useToast} from "@/components/ui/use-toast";
import {useApp} from "@/lib/AppContext";
import PurchaseDialog from "@/components/marketplace/PurchaseDialog";
import {formatNaira} from "@/lib/format";
import {followersLabel} from "@/components/marketplace/platforms";

export default function ListingDetail(){
 const {listingId}=useParams(),navigate=useNavigate();
 const {refresh}=useApp();const {toast}=useToast();
 const [listing,setListing]=useState(undefined),[buying,setBuying]=useState(false),[busy,setBusy]=useState(false);
 useEffect(()=>{let live=true;setListing(undefined);
  supabase.functions.invoke("get-public-marketplace",{body:{listingId}})
   .then(({data,error})=>{if(error)throw error;if(live)setListing(data?.listing||data?.listings?.[0]||null)})
   .catch(()=>{if(live)setListing(null)});
  return()=>{live=false};
 },[listingId]);
 const purchase=async()=>{
  if(!listing||busy)return;setBusy(true);
  try{
   const {data,error}=await supabase.functions.invoke("marketplace-order",{body:{action:"purchase",listingId:listing.id}});
   if(error)throw error;if(data?.error)throw Error(data.error);
   toast({title:"Order placed",description:`Order ${data?.transactionId||data?.transaction_id||""} created. Check My Orders.`});
   setBuying(false);await refresh();navigate("/app/marketplace");
  }catch(e){toast({title:"Purchase failed",description:e.message,variant:"destructive"})}
  finally{setBusy(false)}
 };
 if(listing===undefined)return <div className="rounded-3xl bg-mk-bg border border-mk-border p-10 flex justify-center"><Loader2 className="w-6 h-6 animate-spin text-mk-blue"/></div>;
 if(!listing)return <div className="rounded-3xl bg-mk-bg border border-mk-border p-10 text-center space-y-4"><p className="text-sm text-slate-400">This listing is not available.</p><Button onClick={()=>navigate("/app/marketplace")} variant="outline"><ArrowLeft className="w-4 h-4 mr-2"/>Back to Marketplace</Button></div>;
 const isAccount=!!listing.platform||!!listing.accountKind,verified=listing.verificationStatus==="verified";
 return <div className="rounded-3xl bg-mk-bg border border-mk-border p-4 sm:p-6 space-y-5">
  <Button variant="ghost" className="text-slate-400 -ml-2" onClick={()=>navigate("/app/marketplace")}><ArrowLeft className="w-4 h-4 mr-2"/>Back to Marketplace</Button>
  <div className="grid lg:grid-cols-3 gap-5">
   <div className="lg:col-span-2 rounded-2xl bg-mk-card border border-mk-border p-5 space-y-5">
    <div><span className="text-xs font-bold text-mk-blue-soft">{listing.platform||listing.category}</span><h1 className="font-heading text-xl font-extrabold text-white mt-3">{listing.title}</h1><p className="text-xs text-mk-brown-soft mt-1">Listing ID: {listing.listingId||listing.id}</p></div>
    {isAccount&&listing.followersCount!=null&&<div className="flex items-center gap-2 text-mk-blue-soft font-bold"><Users className="w-5 h-5"/>{Number(listing.followersCount).toLocaleString()} {followersLabel(listing.accountKind)}</div>}
    {isAccount&&<div className={"text-xs flex items-center gap-2 "+(verified?"text-emerald-400":"text-slate-400")}><ShieldCheck className="w-4 h-4"/>{verified?"Verified listing":"Not yet verified"}</div>}
    {listing.monetised&&<div className="text-emerald-400 text-xs flex gap-2"><BadgeDollarSign className="w-4 h-4"/>Monetised</div>}
    <p className="text-sm text-slate-300 whitespace-pre-wrap">{listing.description}</p>
    <div className="border-t border-mk-border pt-4"><p className="text-xs text-slate-400">Seller</p><p className="text-sm text-white font-semibold">{listing.sellerName||listing.seller?.fullName||"Marketplace seller"}</p></div>
   </div>
   <div className="rounded-2xl bg-mk-card border border-mk-border p-5 space-y-4 h-fit">
    <p className="text-xs text-slate-400">Listing price</p><p className="text-2xl font-extrabold text-white">{formatNaira(listing.price)}</p>
    <p className="text-xs text-slate-400">Delivery: {listing.deliveryTime||"As agreed"}</p>
    <Button className="w-full bg-mk-blue text-white" onClick={()=>setBuying(true)}>Buy with Wallet</Button>
    <p className="text-xs text-slate-500">Payment is held in escrow until delivery is confirmed.</p>
   </div>
  </div>
  <PurchaseDialog listing={buying?listing:null} busy={busy} onClose={()=>setBuying(false)} onConfirm={purchase}/>
 </div>
}
