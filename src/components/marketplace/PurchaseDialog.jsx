import {useEffect,useState} from "react";
import {Loader2,ShieldCheck} from "lucide-react";
import {supabase} from "@/api/supabaseClient";
import {Dialog,DialogContent,DialogHeader,DialogTitle,DialogFooter} from "@/components/ui/dialog";
import {Button} from "@/components/ui/button";
import {formatNaira} from "@/lib/format";

export default function PurchaseDialog({listing,busy,onClose,onConfirm}){
 const [breakdown,setBreakdown]=useState(null),[loading,setLoading]=useState(false),[error,setError]=useState("");
 useEffect(()=>{
  let live=true;setBreakdown(null);setError("");
  if(!listing)return;
  setLoading(true);
  supabase.functions.invoke("marketplace-order",{body:{action:"preview",listingId:listing.id}})
   .then(({data,error})=>{if(error)throw error;if(data?.error)throw Error(data.error);if(live)setBreakdown(data?.breakdown||null)})
   .catch(e=>{if(live)setError(e.message||"Unable to calculate checkout fees")})
   .finally(()=>{if(live)setLoading(false)});
  return()=>{live=false};
 },[listing?.id]);
 return <Dialog open={!!listing} onOpenChange={v=>!v&&onClose()}>
  <DialogContent className="bg-mk-card border-mk-border text-white">
   <DialogHeader><DialogTitle>Buy with Wallet</DialogTitle></DialogHeader>
   <div className="space-y-3">
    <p className="text-sm font-semibold">{listing?.title}</p>
    {loading&&<div className="py-6 flex justify-center"><Loader2 className="w-5 h-5 animate-spin text-mk-blue"/></div>}
    {error&&<p className="text-xs text-red-400">{error}</p>}
    {breakdown&&<div className="rounded-xl bg-mk-card2 border border-mk-border divide-y divide-mk-border">
     <div className="flex justify-between px-4 py-3 text-sm"><span className="text-slate-400">Listing Price</span><b>{formatNaira(breakdown.saleAmount)}</b></div>
     <div className="flex justify-between px-4 py-3 text-sm"><span className="text-slate-400">Buyer Fee</span><b>{formatNaira(breakdown.buyerFee)}</b></div>
     <div className="flex justify-between px-4 py-3 text-sm"><span className="text-slate-400">Total You Pay</span><b className="text-mk-blue-soft">{formatNaira(breakdown.buyerTotal)}</b></div>
    </div>}
    <div className="flex items-start gap-2 text-xs text-slate-400"><ShieldCheck className="w-4 h-4 shrink-0"/>Payment remains in escrow until delivery is confirmed.</div>
   </div>
   <DialogFooter>
    <Button variant="outline" onClick={onClose} disabled={busy}>Cancel</Button>
    <Button className="bg-mk-blue text-white" onClick={onConfirm} disabled={busy||loading||!breakdown||!!error}>{busy?<Loader2 className="w-4 h-4 animate-spin"/>:`Pay ${breakdown?formatNaira(breakdown.buyerTotal):""}`}</Button>
   </DialogFooter>
  </DialogContent>
 </Dialog>
}
