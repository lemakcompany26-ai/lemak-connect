import {useCallback,useEffect,useRef,useState} from "react";
import {Loader2,MessageCircle,Send,ShieldCheck} from "lucide-react";
import {supabase} from "@/api/supabaseClient";
import {Button} from "@/components/ui/button";
import {Input} from "@/components/ui/input";
import {Dialog,DialogContent,DialogHeader,DialogTitle,DialogDescription} from "@/components/ui/dialog";
import TypingIndicator from "@/components/chat/TypingIndicator";
import AdminChatSheet from "@/components/chat/AdminChatSheet";

const FRESH=6000;
export default function OrderChatDialog({order,onClose}){
 const [messages,setMessages]=useState(null),[role,setRole]=useState("buyer"),[draft,setDraft]=useState(""),[sending,setSending]=useState(false);
 const [typing,setTyping]=useState({buyer:null,seller:null}),[,tick]=useState(0),lastPing=useRef(0),[adminOpen,setAdminOpen]=useState(false);
 const loadMessages=useCallback(async()=>{
  if(!order)return;
  try{
   const {data,error}=await supabase.functions.invoke("order-chat",{body:{action:"list",orderId:order.id}});
   if(error)throw error;if(data?.error)throw Error(data.error);
   setMessages((data.messages||[]).map(m=>({...m,senderRole:m.sender_role||m.senderRole,senderName:m.sender_name||m.senderName,created_date:m.created_at||m.created_date})));
   setRole(data.role||"buyer");
  }catch{setMessages([])}
 },[order?.id]);
 useEffect(()=>{
  if(!order)return;setMessages(null);setDraft("");setTyping({buyer:order.buyerTypingAt||null,seller:order.sellerTypingAt||null});
  loadMessages();const timer=setInterval(()=>{loadMessages();tick(v=>v+1)},4000);
  return()=>clearInterval(timer);
 },[order?.id,loadMessages]);
 const onDraftChange=value=>{
  setDraft(value);
  if(value&&order&&Date.now()-lastPing.current>2500){
   lastPing.current=Date.now();
   supabase.functions.invoke("order-chat",{body:{action:"typing",orderId:order.id}}).catch(()=>{});
  }
 };
 const send=async()=>{
  const content=draft.trim();if(!content||!order||sending)return;
  const id="tmp-"+Date.now();setMessages(p=>(p||[]).concat({id,senderRole:role,senderName:"You",content,created_date:new Date().toISOString(),_pending:true}));
  setDraft("");setSending(true);
  try{
   const {data,error}=await supabase.functions.invoke("order-chat",{body:{action:"send",orderId:order.id,content}});
   if(error)throw error;if(data?.error)throw Error(data.error);await loadMessages();
  }catch{setMessages(p=>(p||[]).filter(m=>m.id!==id));setDraft(content)}
  finally{setSending(false)}
 };
 if(!order)return null;
 return <>
  <Dialog open={!!order} onOpenChange={v=>!v&&onClose()}>
   <DialogContent className="bg-mk-card border-mk-border text-slate-100 max-w-lg">
    <DialogHeader><DialogTitle className="font-heading font-extrabold text-white flex items-center gap-2"><MessageCircle className="w-4 h-4 text-mk-blue"/>{order.listingTitle||order.listing_title}</DialogTitle><DialogDescription className="text-slate-400 text-xs">Private chat · Order {order.transactionId||order.transaction_id}. Escrow protects both sides.</DialogDescription></DialogHeader>
    <div className="h-72 overflow-y-auto space-y-3 py-3 pr-1">
     {messages===null&&<div className="h-full flex items-center justify-center"><Loader2 className="w-5 h-5 animate-spin text-mk-blue"/></div>}
     {messages?.length===0&&<div className="h-full flex items-center justify-center text-xs text-slate-500 text-center">No messages yet. Say hello.</div>}
     {messages?.map(m=>m.senderRole==="system"?<div key={m.id} className="flex justify-center"><div className="rounded-xl bg-mk-brown/15 px-3 py-2 text-xs text-mk-brown-soft text-center">{m.content}</div></div>:<div key={m.id} className={"flex "+(m.senderRole===role?"justify-end":"justify-start")+(m._pending?" opacity-60":"")}><div className={"max-w-[80%] rounded-2xl px-3.5 py-2 text-sm "+(m.senderRole===role?"bg-mk-blue text-white":"bg-mk-card2 text-slate-200")}><div className="text-[10px] opacity-70">{m.senderRole===role?"You":m.senderName||"Them"}</div><p className="whitespace-pre-wrap break-words">{m.content}</p><div className="text-[10px] opacity-60 text-right mt-1">{new Date(m.created_date).toLocaleTimeString("en-NG",{hour:"2-digit",minute:"2-digit"})}</div></div></div>)}
    </div>
    <TypingIndicator visible={!!(typing[role==="buyer"?"seller":"buyer"]&&Date.now()-new Date(typing[role==="buyer"?"seller":"buyer"]).getTime()<FRESH)}/>
    <form className="flex gap-2" onSubmit={e=>{e.preventDefault();send()}}><Input value={draft} onChange={e=>onDraftChange(e.target.value.slice(0,1000))} placeholder="Type a message…" className="bg-mk-card2 border-mk-border text-slate-100 h-11"/><Button type="submit" className="h-11 w-11 bg-mk-blue text-white" disabled={sending||!draft.trim()}>{sending?<Loader2 className="w-4 h-4 animate-spin"/>:<Send className="w-4 h-4"/>}</Button></form>
    <button type="button" onClick={()=>setAdminOpen(true)} className="flex items-center gap-1.5 mx-auto text-[11px] font-bold text-amber-400"><ShieldCheck className="w-3.5 h-3.5"/>Chat with Admin</button>
   </DialogContent>
  </Dialog>
  <AdminChatSheet open={adminOpen} onClose={()=>setAdminOpen(false)} context={order.transactionId||order.transaction_id?`Order ${order.transactionId||order.transaction_id}`:""}/>
 </>
    }
