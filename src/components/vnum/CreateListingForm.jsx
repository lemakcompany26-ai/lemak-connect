import {useState} from "react";
import {PlusCircle,ShieldCheck} from "lucide-react";
import {Button} from "@/components/ui/button";
import {Input} from "@/components/ui/input";
import {Label} from "@/components/ui/label";
import {Textarea} from "@/components/ui/textarea";
import {Select,SelectContent,SelectGroup,SelectItem,SelectLabel,SelectTrigger,SelectValue} from "@/components/ui/select";
import {useToast} from "@/components/ui/use-toast";

const RENTAL_WINDOWS=[10,15,30,60,120];
const CATALOGUE=[
 {category:"Email",services:["Gmail","Outlook / Hotmail","Yahoo Mail","ProtonMail","Email verification (any provider)"]},
 {category:"SMS",services:["SMS verification (any network)","Nigeria SMS OTP","UK SMS OTP","US SMS OTP"]},
 {category:"Social Media",services:["WhatsApp","Telegram","Facebook","Instagram","TikTok","X / Twitter","Snapchat","YouTube","LinkedIn","Pinterest","Reddit","Discord","Twitch"]},
 {category:"Finance & Apps",services:["Google","PayPal","Payoneer","Binance","Cash App","Wise","Revolut","Chipper Cash","Amazon","Apple ID","Microsoft","Netflix","Spotify","OpenAI / ChatGPT","Uber","Bolt","Tinder"]},
 {category:"Other",services:["Other / custom"]}
];

export default function CreateListingForm({onCreated}){
 const {toast}=useToast();
 const [service,setService]=useState(""),[customService,setCustomService]=useState(""),[number,setNumber]=useState(""),[price,setPrice]=useState(""),[rentalMinutes,setRentalMinutes]=useState("15"),[description,setDescription]=useState("");
 const resolvedService=service==="Other / custom"?customService.trim():service;
 const submit=e=>{
  e.preventDefault();
  if(!resolvedService||!number||!price){toast({title:"Complete all required fields",variant:"destructive"});return;}
  toast({title:"Listing submission is not enabled yet",description:"The secure Supabase listing endpoint and seller RLS permissions must be deployed before a number can be listed.",variant:"destructive"});
 };
 return <form onSubmit={submit} className="rounded-2xl bg-mk-card border border-mk-border p-5 space-y-4">
  <h3 className="text-sm font-bold text-white">List a number</h3>
  <p className="text-xs text-slate-400">Submit a number for customers to rent and receive OTPs through private chat.</p>
  <div className="space-y-2"><Label className="text-slate-200">Service</Label><Select value={service} onValueChange={setService}><SelectTrigger className="bg-mk-card2 border-mk-border text-slate-100 h-11"><SelectValue placeholder="What is this number for?"/></SelectTrigger><SelectContent className="max-h-72">{CATALOGUE.map(g=><SelectGroup key={g.category}><SelectLabel>{g.category}</SelectLabel>{g.services.map(s=><SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectGroup>)}</SelectContent></Select>{service==="Other / custom"&&<Input value={customService} onChange={e=>setCustomService(e.target.value.slice(0,40))} placeholder="Enter service name" className="bg-mk-card2 border-mk-border text-white"/>}</div>
  <div className="grid grid-cols-2 gap-3"><div className="space-y-2"><Label className="text-slate-200" htmlFor="vn-number">Phone number</Label><Input id="vn-number" value={number} onChange={e=>setNumber(e.target.value.slice(0,16))} placeholder="+2348012345678" className="bg-mk-card2 border-mk-border text-white"/></div><div className="space-y-2"><Label className="text-slate-200" htmlFor="vn-price">Price (₦)</Label><Input id="vn-price" inputMode="numeric" value={price} onChange={e=>setPrice(e.target.value.replace(/\D/g,"").slice(0,7))} placeholder="200" className="bg-mk-card2 border-mk-border text-white"/></div></div>
  <div className="space-y-2"><Label className="text-slate-200">Rental window</Label><div className="grid grid-cols-5 gap-2">{RENTAL_WINDOWS.map(m=><button key={m} type="button" onClick={()=>setRentalMinutes(String(m))} className={"rounded-xl border-2 py-2 text-xs font-bold "+(rentalMinutes===String(m)?"border-mk-blue bg-mk-blue/10 text-mk-blue-soft":"border-mk-border text-slate-400")}>{m}m</button>)}</div></div>
  <div className="space-y-2"><Label className="text-slate-200" htmlFor="vn-desc">Description (optional)</Label><Textarea id="vn-desc" value={description} onChange={e=>setDescription(e.target.value.slice(0,300))} placeholder="Describe this number" className="bg-mk-card2 border-mk-border text-slate-100 min-h-[70px]"/></div>
  <Button type="submit" className="w-full h-11 bg-mk-blue text-white font-bold" disabled={!resolvedService||!number||!price}><PlusCircle className="w-4 h-4 mr-2"/>List this number</Button>
  <p className="text-[11px] text-amber-300 flex gap-2 items-start"><ShieldCheck className="w-4 h-4 shrink-0"/>Seller listing is temporarily disabled until the secure Supabase endpoint is deployed.</p>
 </form>;
}
