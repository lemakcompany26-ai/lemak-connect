import {useEffect,useRef,useState} from "react";
import {Send,Bot,Mail,MessageCircle,LifeBuoy,Loader2} from "lucide-react";
import {supabase} from "@/api/supabaseClient";
import {Button} from "@/components/ui/button";
import {Input} from "@/components/ui/input";

const SUGGESTIONS=["How do I fund my wallet?","What happens if a purchase fails?","Which networks are supported?","How do I become a seller?"];

export default function Support(){
 const [messages,setMessages]=useState([{role:"assistant",content:"Hi! I'm MoscoPay AI Support 👋 Ask me about our services, wallet, promos or transactions."}]);
 const [input,setInput]=useState(""),[loading,setLoading]=useState(false);
 const [ticketOpen,setTicketOpen]=useState(false),[ticketLoading,setTicketLoading]=useState(false);
 const [ticketSubject,setTicketSubject]=useState(""),[ticketTransactionId,setTicketTransactionId]=useState(""),[ticketDetails,setTicketDetails]=useState(""),[ticketNotice,setTicketNotice]=useState("");
 const endRef=useRef(null);
 useEffect(()=>{endRef.current?.scrollIntoView({behavior:"smooth"})},[messages,loading]);
 const send=async(value)=>{
  const content=(value??input).trim();if(!content||loading)return;
  setInput("");const next=[...messages,{role:"user",content}];setMessages(next);setLoading(true);
  try{
   const {data,error}=await supabase.functions.invoke("ai-support",{body:{message:content}});
   if(error)throw error;if(data?.error)throw Error(data.error);
   setMessages(p=>[...p,{role:"assistant",content:data.reply||"I couldn't prepare a response. Please contact human support."}]);
  }catch(e){setMessages(p=>[...p,{role:"assistant",content:e.message||"AI support is temporarily unavailable. Please contact developer.mosco.dev@gmail.com or WhatsApp +2349030108446."}])}
  finally{setLoading(false)}
 };
 const submitTicket=async e=>{
  e.preventDefault();if(!ticketDetails.trim()||ticketLoading)return;
  setTicketLoading(true);setTicketNotice("");
  try{
   const {data,error}=await supabase.functions.invoke("submit-support-ticket",{body:{subject:ticketSubject||"Customer support request",transactionId:ticketTransactionId,content:ticketDetails}});
   if(error)throw error;if(data?.error)throw Error(data.error);
   setTicketSubject("");setTicketTransactionId("");setTicketDetails("");setTicketNotice("Your complaint was sent to support.");
  }catch(e){setTicketNotice(e.message||"Could not send your complaint.")}
  finally{setTicketLoading(false)}
 };
 return <div className="max-w-2xl mx-auto space-y-4 h-[calc(100vh-8rem)] flex flex-col">
  <div><h1 className="font-heading text-2xl font-extrabold flex items-center gap-2.5"><Bot className="w-6 h-6 text-primary"/>MoscoPay AI Support</h1><p className="text-sm text-muted-foreground mt-1">Instant answers, 24/7. Real humans one message away.</p></div>
  <div className="flex-1 overflow-y-auto scrollbar-thin rounded-3xl border border-border bg-card p-4 space-y-3">
   {messages.map((m,i)=><div key={i} className={"flex "+(m.role==="user"?"justify-end":"justify-start")}><div className={"max-w-[80%] rounded-2xl px-4 py-3 text-sm whitespace-pre-wrap "+(m.role==="user"?"brand-gradient-soft text-white":"bg-muted text-foreground")}>{m.content}</div></div>)}
   {loading&&<div className="text-xs text-muted-foreground">MoscoPay is typing…</div>}<div ref={endRef}/>
  </div>
  {messages.length<=1&&<div className="flex flex-wrap gap-2">{SUGGESTIONS.map(s=><button key={s} onClick={()=>send(s)} className="text-xs rounded-full border border-border bg-card px-3 py-2">{s}</button>)}</div>}
  <form onSubmit={e=>{e.preventDefault();send()}} className="flex gap-2"><Input value={input} onChange={e=>setInput(e.target.value)} placeholder="Type your question…" className="h-12"/><Button type="submit" className="h-12 w-12 p-0" disabled={loading||!input.trim()}><Send className="w-4 h-4"/></Button></form>
  <div className="grid grid-cols-2 gap-3 pb-2">
   <a href="mailto:developer.mosco.dev@gmail.com" className="flex items-center justify-center gap-2 rounded-xl border border-border bg-card px-3 py-3 text-xs font-semibold"><Mail className="w-4 h-4 text-primary"/>Email Support</a>
   <a href="https://wa.me/2349030108446" target="_blank" rel="noreferrer" className="flex items-center justify-center gap-2 rounded-xl border border-border bg-card px-3 py-3 text-xs font-semibold"><MessageCircle className="w-4 h-4 text-emerald-600"/>WhatsApp Support</a>
  </div>
  <div className="rounded-2xl border border-border bg-card p-4">
   <Button type="button" variant="outline" className="w-full" onClick={()=>setTicketOpen(v=>!v)}><LifeBuoy className="w-4 h-4 mr-2"/>Contact human support</Button>
   {ticketOpen&&<form onSubmit={submitTicket} className="mt-4 space-y-3">
    <Input value={ticketSubject} onChange={e=>setTicketSubject(e.target.value)} placeholder="Subject"/>
    <Input value={ticketTransactionId} onChange={e=>setTicketTransactionId(e.target.value)} placeholder="Transaction ID (optional)"/>
    <textarea value={ticketDetails} onChange={e=>setTicketDetails(e.target.value)} placeholder="Describe your complaint or query" className="min-h-28 w-full rounded-xl border border-border bg-background px-3 py-2 text-sm"/>
    <Button type="submit" className="w-full" disabled={ticketLoading||!ticketDetails.trim()}>{ticketLoading?<><Loader2 className="w-4 h-4 mr-2 animate-spin"/>Sending…</>:"Send complaint"}</Button>
    {ticketNotice&&<p className="text-xs text-muted-foreground">{ticketNotice}</p>}
   </form>}
  </div>
 </div>
}
