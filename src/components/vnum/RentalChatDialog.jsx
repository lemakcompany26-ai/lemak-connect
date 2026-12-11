import {useCallback,useEffect,useState} from "react";
import {KeyRound,Loader2,MessageCircle,Send,ShieldCheck} from "lucide-react";
import {supabase} from "@/api/supabaseClient";
import {Button} from "@/components/ui/button";
import {Input} from "@/components/ui/input";
import {Switch} from "@/components/ui/switch";
import {Label} from "@/components/ui/label";
import {Dialog,DialogContent,DialogHeader,DialogTitle,DialogDescription} from "@/components/ui/dialog";
import AdminChatSheet from "@/components/chat/AdminChatSheet";

export default function RentalChatDialog({rental,role,onClose}){
 const [messages,setMessages]=useState(null),[draft,setDraft]=useState(""),[isOtp,setIsOtp]=useState(false),[sending,setSending]=useState(false),[adminOpen,setAdminOpen]=useState(false),[loadError,setLoadError]=useState("");
 const load=useCallback(async()=>{
  if(!rental?.id)return;
  const {data,error}=await supabase.from("rental_messages").select("*").eq("rental_id",rental.id).order("created_at",{ascending:true});
  if(error){setLoadError(error.message);setMessages([]);return;}
  setLoadError("");setMessages((data||[]).map(m=>({...m,isOtp:String(m.content||"").startsWith("[OTP] "),displayContent:String(m.content||"").replace(/^\[OTP\]\s?/,"")})));
 },[rental?.id]);
 useEffect(()=>{
  if(!rental?.id)return;
  setMessages(null);setDraft("");setIsOtp(false);load();
  const channel=supabase.channel("rental-chat-"+rental.id)
   .on("postgres_changes",{event:"*",schema:"public",table:"rental_messages",filter:"rental_id=eq."+rental.id},()=>load())
   .subscribe();
  return()=>{supabase.removeChannel(channel);};
 },[rental?.id,load]);
 const send=async e=>{
  e.preventDefault();
  const content=draft.trim();
  if(!content||!rental?.id||sending)return;
  setSending(true);
  try{
   const {data:{user},error:authError}=await supabase.auth.getUser();
   if(authError||!user)throw new Error("Please sign in again.");
   const buyerId=rental.buyer_user_id||rental.buyerUserId;
   const sellerId=String(rental.seller_user_id||rental.sellerUserId||"");
   const senderRole=role==="seller"?"seller":"buyer";
   const {error}=await supabase.from("rental_messages").insert({
    rental_id:rental.id,buyer_user_id:buyerId,seller_user_id:sellerId,
    sender_user_id:user.id,sender_role:senderRole,
    sender_name:user.user_metadata?.full_name||user.email||"MoscoPay user",
    content:(senderRole==="seller"&&isOtp?"[OTP] ":"")+content
   });
   if(error)throw error;
   setDraft("");setIsOtp(false);await load();
  }catch(e){setLoadError(e.message||"Message could not be sent.");}
  finally{setSending(false);}
 };
 if(!rental)return null;
 const status=rental.status||"active",readOnly=status!=="active";
 return <>
  <Dialog open={!!rental} onOpenChange={v=>{if(!v)onClose?.();}}>
   <DialogContent className="bg-mk-card border-mk-border text-slate-100 max-w-lg">
    <DialogHeader><DialogTitle className="font-heading font-extrabold text-white flex items-center gap-2"><MessageCircle className="w-4 h-4 text-mk-blue"/>{rental.service} OTP chat</DialogTitle><DialogDescription className="text-slate-400 text-xs">Rental {rental.rental_ref||rental.rentalRef||rental.id}{readOnly?" · read-only":""}</DialogDescription></DialogHeader>
    <div className="h-72 overflow-y-auto space-y-3 py-3 pr-1">
     {messages===null&&<div className="h-full flex items-center justify-center"><Loader2 className="w-5 h-5 animate-spin text-mk-blue"/></div>}
     {messages?.length===0&&<div className="h-full flex items-center justify-center text-xs text-slate-500 text-center">No messages yet. Send a message to begin.</div>}
     {messages?.map(m=>{
      const mine=m.sender_user_id===rental.buyer_user_id||m.sender_user_id===rental.buyerUserId?role==="buyer":role==="seller";
      return <div key={m.id} className={"flex "+(mine?"justify-end":"justify-start")}><div className={"max-w-[82%] rounded-2xl px-3.5 py-2 text-sm "+(m.isOtp?"bg-mk-brown text-white border border-mk-brown-soft/30":mine?"bg-mk-blue text-white":"bg-mk-card2 text-slate-200")}>{m.isOtp&&<div className="text-[10px] font-bold uppercase flex items-center gap-1 mb-1"><KeyRound className="w-3 h-3"/>OTP</div>}<p className="whitespace-pre-wrap break-words">{m.displayContent}</p><div className="text-[10px] opacity-60 text-right mt-1">{new Date(m.created_at).toLocaleTimeString("en-NG",{hour:"2-digit",minute:"2-digit"})}</div></div></div>;
     })}
    </div>
    {loadError&&<p className="text-xs text-red-400">{loadError}</p>}
    {!readOnly&&<form onSubmit={send} className="space-y-2"><div className="flex gap-2"><Input value={draft} onChange={e=>setDraft(e.target.value.slice(0,1000))} placeholder={role==="seller"?"Paste the OTP code…":"Type a message…"} className="bg-mk-card2 border-mk-border text-slate-100 h-11"/><Button type="submit" size="icon" className="h-11 w-11 bg-mk-blue text-white shrink-0" disabled={sending||!draft.trim()}>{sending?<Loader2 className="w-4 h-4 animate-spin"/>:<Send className="w-4 h-4"/>}</Button></div>
     {role==="seller"&&<div className="flex items-center gap-2"><Switch id="rental-otp-toggle" checked={isOtp} onCheckedChange={setIsOtp}/><Label htmlFor="rental-otp-toggle" className="text-xs text-slate-400 font-normal">Mark this message as an OTP</Label></div>}
    </form>}
    <button type="button" onClick={()=>setAdminOpen(true)} className="flex items-center gap-1.5 mx-auto text-[11px] font-bold text-amber-400"><ShieldCheck className="w-3.5 h-3.5"/>Chat with Admin</button>
   </DialogContent>
  </Dialog>
  <AdminChatSheet open={adminOpen} onClose={()=>setAdminOpen(false)} context={rental.rental_ref||rental.rentalRef||""}/>
 </>;
     }
