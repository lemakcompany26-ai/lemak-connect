
import {useCallback,useEffect,useState} from "react";
import {useNavigate,useParams} from "react-router-dom";
import {ArrowLeft,Ban,CalendarClock,Check,Copy,Loader2,ShieldCheck,Timer} from "lucide-react";
import {supabase} from "@/api/supabaseClient";
import {Button} from "@/components/ui/button";
import {useToast} from "@/components/ui/use-toast";
import {useApp} from "@/lib/AppContext";
import {formatNaira} from "@/lib/format";
import OtpChatFeed from "@/components/vnum/OtpChatFeed";
import AdminChatSheet from "@/components/chat/AdminChatSheet";

const POLL_MS=4000;
const LABELS={active:"Waiting for verification code…",completed:"Verification code received",cancelled:"Cancelled — refunded",expired:"Expired"};
const normalize=r=>({id:r.id,rentalRef:r.rental_ref,transactionId:r.transaction_id,service:r.service,country:r.country,amount:r.amount,product:r.product,handle:r.delivered_handle,status:r.status,otpReceived:!!r.otp_received,refundStatus:r.refund_status,refundAmount:r.refund_amount,expiresAt:r.expires_at});
export default function VirtualNumberOrder(){
 const {orderId}=useParams(),navigate=useNavigate(),{toast}=useToast(),{refresh}=useApp();
 const [order,setOrder]=useState(null),[messages,setMessages]=useState([]),[now,setNow]=useState(Date.now()),[busy,setBusy]=useState(false),[confirmCancel,setConfirmCancel]=useState(false),[copied,setCopied]=useState(false),[adminOpen,setAdminOpen]=useState(false);
 const call=useCallback(async body=>{
  const {data,error}=await supabase.functions.invoke("virtual-numbers",{body});
  if(error)throw new Error(data?.error||error.message);
  if(data?.error)throw new Error(data.error);
  return data||{};
 },[]);
 const load=useCallback(async()=>{
  if(!orderId){setOrder(false);return}
  try{
   const d=await call({action:"history"});
   const row=(d.rentals||[]).find(x=>String(x.id)===String(orderId));
   setOrder(row?normalize(row):false);
  }catch(e){console.error("Virtual number order:",e);setOrder(false)}
 },[call,orderId]);
 useEffect(()=>{load()},[load]);
 useEffect(()=>{const t=setInterval(()=>setNow(Date.now()),1000);return()=>clearInterval(t)},[]);
 useEffect(()=>{
  if(!order||order.status!=="active")return;
  let stopped=false,timer;
  const tick=async()=>{
   try{
    const d=await call({action:"checkOtp",rentalId:order.id});
    if(stopped)return;
    const code=d.sms_code||d.email_code||"";
    const full=d.full_sms||"";
    if(code||full){
     setMessages([{id:"provider-otp",isOtp:true,content:String(code||full)}]);
     setOrder(old=>old?{...old,status:"completed",otpReceived:true}:old);
     toast({title:"Verification code received"});
    }
   }catch(e){console.warn("OTP check will retry:",e.message)}
   if(!stopped)timer=setTimeout(tick,POLL_MS);
  };
  tick();
  return()=>{stopped=true;clearTimeout(timer)};
 },[order?.id,order?.status,call,toast]);
 const remaining=order?.expiresAt?Math.max(0,new Date(order.expiresAt).getTime()-now):0;
 const mm=String(Math.floor(remaining/60000)).padStart(2,"0"),ss=String(Math.floor(remaining%60000/1000)).padStart(2,"0");
 const active=order?.status==="active",rent=order?.product==="rent",email=order?.product==="email",refunded=order?.refundStatus==="REFUNDED";
 const canCancel=active&&!order?.otpReceived&&!rent;
 const expiry=order?.expiresAt?new Date(order.expiresAt).toLocaleDateString(undefined,{day:"numeric",month:"short",year:"numeric"}):"";
 const copyHandle=async()=>{
  if(!order?.handle)return;
  try{await navigator.clipboard?.writeText(order.handle)}catch{}
  setCopied(true);setTimeout(()=>setCopied(false),1600);
 };
 const cancelRequest=async()=>{
  if(!order?.id||busy)return;
  setBusy(true);
  try{
   const d=await call({action:"cancel",rentalId:order.id});
   toast({title:"Cancelled and refunded",description:d.refunded?`₦${Number(d.refunded).toLocaleString("en-NG")} returned to your wallet.`:"Your refund has been credited to your wallet."});
   setConfirmCancel(false);await refresh();await load();
  }catch(e){
   toast({title:"Cannot cancel",description:e.message||"Unable to cancel this request.",variant:"destructive"});
   setConfirmCancel(false);
  }finally{setBusy(false)}
 };
 if(order===null)return <div className="flex min-h-[60vh] items-center justify-center"><Loader2 className="h-6 w-6 animate-spin text-blue-600"/></div>;
 if(order===false)return <div className="mx-auto max-w-2xl space-y-3 rounded-3xl border border-blue-200 bg-white p-8 text-center"><p className="text-sm text-slate-500">We couldn't find this order. It may belong to another account.</p><Button variant="outline" className="border-blue-200 text-blue-700" onClick={()=>navigate("/app/virtual-numbers")}>Back to Virtual Numbers</Button></div>;
 const statusLabel=refunded&&!active?"Refunded to your wallet":LABELS[order.status]||order.status;
 const serviceLabel=String(order.service||"").replace(/\s*\(.*\)\s*$/,"");
 return <div className="mx-auto max-w-2xl space-y-3">
  <button onClick={()=>navigate("/app/virtual-numbers")} className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-500 hover:text-blue-600"><ArrowLeft className="h-4 w-4"/>Virtual Numbers</button>
  <div className="flex h-[calc(100dvh-13rem)] min-h-[520px] flex-col overflow-hidden rounded-3xl border border-blue-200 bg-white shadow-sm">
   <div className="bg-blue-600 px-4 pb-3 pt-4 text-white"><div className="flex items-start justify-between gap-3"><div className="min-w-0"><h1 className="truncate text-lg font-extrabold capitalize">{serviceLabel}</h1><p className="mt-0.5 font-mono text-[11px] font-bold text-blue-100">{order.rentalRef}</p></div>
    {active&&!rent&&<div className="shrink-0 rounded-xl bg-white/15 px-3 py-1.5 text-center"><div className="flex items-center gap-1.5 text-[9px] font-bold uppercase text-blue-100"><Timer className="h-3 w-3"/>{remaining>0?"Time left":"Expiring"}</div><div className="font-mono text-sm font-extrabold tabular-nums">{mm}:{ss}</div></div>}
    {active&&rent&&<div className="shrink-0 rounded-xl bg-white/15 px-3 py-1.5 text-center"><div className="flex items-center gap-1.5 text-[9px] font-bold uppercase text-blue-100"><CalendarClock className="h-3 w-3"/>Rented until</div><div className="mt-0.5 text-xs font-extrabold">{expiry}</div></div>}
   </div><div className="mt-2.5 flex items-center gap-3 text-[11px] font-bold text-blue-100">{order.country&&<span>{order.country}</span>}<span className="ml-auto">Paid {formatNaira(order.amount)}</span></div><div className="mt-1 truncate font-mono text-[10px] font-bold text-blue-200">Transaction ID: {order.transactionId}</div></div>

   {order.handle&&<div className="flex items-center justify-between gap-3 border-b border-blue-100 bg-blue-50 px-4 py-3"><div className="min-w-0"><div className="text-[10px] font-bold uppercase tracking-wide text-blue-600">{email?"Your temporary email address":rent?"Your rented number":"Your number"}</div><div className="select-all break-all font-mono text-base font-extrabold text-slate-900">{order.handle}</div></div><Button size="sm" variant="outline" className="h-9 shrink-0 rounded-full border-blue-300 bg-white text-blue-700" onClick={copyHandle}>{copied?<><Check className="mr-1 h-3.5 w-3.5"/>Copied</>:<><Copy className="mr-1 h-3.5 w-3.5"/>Copy</>}</Button></div>}

   <div className="flex items-center gap-2 border-b border-blue-100 bg-white px-4 py-2.5"><span className={`h-2 w-2 rounded-full ${order.status==="completed"?"bg-emerald-500":active?"animate-pulse bg-blue-500":"bg-slate-400"}`}/><span className={`text-[11px] font-bold ${order.status==="completed"?"text-emerald-600":active?"text-blue-600":"text-slate-500"}`}>{statusLabel}</span></div>
   <OtpChatFeed messages={messages} emptyHint={active?"Your verification code will appear here when the provider delivers it.":"This order has ended."} typing={active&&!order.otpReceived} highlight={order.handle?{label:email?"Your temporary email address":rent?"Your rented number":"Your number",value:order.handle}:null}/>
   <div className="sheet-safe-bottom space-y-2.5 border-t border-blue-100 bg-white px-4 py-3">
    {order.status==="completed"&&<p className="text-center text-[11px] font-bold text-emerald-600">Verification message received — your code is in the chat above.</p>}
    {refunded&&<p className="text-center text-[11px] font-bold text-emerald-600">Refunded: {formatNaira(order.refundAmount||order.amount)} credited back to your wallet.</p>}
    {active&&rent&&<p className="text-center text-[11px] text-slate-500">Long-term rentals cannot be cancelled once purchased.</p>}
    {active&&!rent&&(confirmCancel?<div className="space-y-2.5 rounded-2xl border border-blue-100 bg-blue-50 p-3"><p className="text-xs text-slate-700">Cancel this number and refund the amount to your wallet?</p><div className="flex gap-2"><Button size="sm" className="h-10 flex-1 bg-blue-600 font-bold text-white" disabled={busy} onClick={cancelRequest}>{busy?<Loader2 className="h-4 w-4 animate-spin"/>:<><Ban className="mr-1 h-4 w-4"/>Cancel & refund</>}</Button><Button size="sm" variant="outline" className="h-10 flex-1 border-blue-200 bg-white" disabled={busy} onClick={()=>setConfirmCancel(false)}>Keep number</Button></div></div>:canCancel?<Button variant="outline" className="h-11 w-full border-blue-200 text-blue-700" onClick={()=>setConfirmCancel(true)}><Ban className="mr-1.5 h-4 w-4"/>Cancel & refund</Button>:<p className="text-center text-[11px] text-slate-500">This request can no longer be cancelled.</p>)}
    <Button variant="outline" className="h-11 w-full border-blue-200 text-blue-700" onClick={()=>setAdminOpen(true)}><ShieldCheck className="mr-1.5 h-4 w-4"/>Chat with Admin</Button>
   </div>
  </div>
  <AdminChatSheet open={adminOpen} onClose={()=>setAdminOpen(false)} context={`Order ${order.rentalRef}`}/>
 </div>
}
