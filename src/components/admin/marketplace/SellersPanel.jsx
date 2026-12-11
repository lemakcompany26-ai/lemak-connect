
import {useState} from "react";
import {Loader2,Send,Store,ExternalLink} from "lucide-react";
import {supabase} from "@/api/supabaseClient";
import {Button} from "@/components/ui/button";
import {Input} from "@/components/ui/input";
import {Label} from "@/components/ui/label";
import {Textarea} from "@/components/ui/textarea";
import {Select,SelectContent,SelectItem,SelectTrigger,SelectValue} from "@/components/ui/select";
import {Switch} from "@/components/ui/switch";
import {useToast} from "@/components/ui/use-toast";
import {DEFAULT_PLATFORMS,ACCOUNT_KINDS} from "@/components/marketplace/platforms";

const TYPES=["Individual","Business","Agency","Freelancer","Service Provider","Digital Product Seller"];
const inputCls="h-10 bg-mk-card2 border-mk-border text-white placeholder:text-slate-500 focus-visible:ring-mk-blue";
const textareaCls="min-h-[90px] bg-mk-card2 border-mk-border text-white placeholder:text-slate-500 focus-visible:ring-mk-blue";
function Field({label,required,children}){return <div className="space-y-1.5"><Label className="text-xs font-semibold text-slate-300">{label}{required&&<span className="text-mk-blue"> *</span>}</Label>{children}</div>;}
export default function SellerApplicationForm({profile,sellUrl,onSubmitted}){
 const {toast}=useToast(),[busy,setBusy]=useState(false);
 const [form,setForm]=useState({fullName:profile?.fullName||"",username:profile?.username||"",email:profile?.email||"",phone:profile?.phone||"",accountType:"",category:"",serviceTitle:"",description:"",price:"",deliveryTime:"",portfolioUrl:"",sellerTerms:"",verificationInfo:"",platform:"",accountKind:"",followersCount:"",monetised:false,niche:"",audienceCountry:"",deliveryMethod:""});
 const set=(key,value)=>setForm(f=>({...f,[key]:value}));
 const submit=async e=>{e.preventDefault();if(busy)return;setBusy(true);try{const {data,error}=await supabase.functions.invoke("submit-seller-application",{body:{...form,price:Number(String(form.price).replace(/[^0-9.]/g,"")),followersCount:form.followersCount===""?null:Number(form.followersCount)}});if(error)throw error;if(!data?.ok)throw Error(data?.error||"Seller application could not be submitted.");toast({title:"Application submitted",description:`Reference ${data.listingId}. Your application is saved and pending review.`});onSubmitted?.();}catch(err){toast({title:"Submission failed",description:err.message||"Please try again.",variant:"destructive"});}finally{setBusy(false);}};
 return <div className="mx-auto max-w-2xl space-y-6 rounded-2xl border border-mk-border bg-mk-card p-5 sm:p-8"><div className="space-y-3 text-center"><div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-mk-blue/15"><Store className="h-6 w-6 text-mk-blue"/></div><h3 className="font-heading text-lg font-extrabold text-white">Sell your digital service on MoscoPay</h3><p className="text-xs text-slate-400">Apply below. Your details are saved in Supabase for review. Only approved listings become publicly available.</p></div>
 <form onSubmit={submit} className="grid gap-4 text-left sm:grid-cols-2">
 <Field label="Full name" required><Input className={inputCls} value={form.fullName} onChange={e=>set("fullName",e.target.value)} required/></Field>
 <Field label="Username"><Input className={inputCls} value={form.username} onChange={e=>set("username",e.target.value)}/></Field>
 <Field label="Email address" required><Input type="email" className={inputCls} value={form.email} onChange={e=>set("email",e.target.value)} required/></Field>
 <Field label="Phone / WhatsApp"><Input className={inputCls} value={form.phone} onChange={e=>set("phone",e.target.value)}/></Field>
 <Field label="Account type" required><Select value={form.accountType} onValueChange={v=>set("accountType",v)}><SelectTrigger className={inputCls}><SelectValue placeholder="Select account type"/></SelectTrigger><SelectContent className="border-mk-border bg-mk-card">{TYPES.map(t=><SelectItem key={t} value={t} className="text-white">{t}</SelectItem>)}</SelectContent></Select></Field>
 <Field label="Service category" required><Input className={inputCls} value={form.category} onChange={e=>set("category",e.target.value)} required placeholder="e.g. Graphic Design"/></Field>
 <Field label="Service title" required><Input className={inputCls} value={form.serviceTitle} onChange={e=>set("serviceTitle",e.target.value)} required placeholder="e.g. Logo design"/></Field>
 <Field label="Price (₦)" required><Input type="number" min="0.01" step="any" className={inputCls} value={form.price} onChange={e=>set("price",e.target.value)} required/></Field>
 <div className="sm:col-span-2"><Field label="Service description" required><Textarea className={textareaCls} value={form.description} onChange={e=>set("description",e.target.value)} required placeholder="What do you offer, what is included, and what do you need from the buyer?"/></Field></div>
 <div className="space-y-4 rounded-xl border border-mk-border bg-mk-card2/50 p-4 sm:col-span-2"><div><p className="text-xs font-bold text-white">Social media account details (optional)</p><p className="mt-0.5 text-[11px] text-slate-500">Metrics are seller-stated until our team reviews your evidence.</p></div>
 <div className="grid gap-4 sm:grid-cols-2">
 <Field label="Platform"><Select value={form.platform} onValueChange={v=>set("platform",v)}><SelectTrigger className={inputCls}><SelectValue placeholder="Select platform"/></SelectTrigger><SelectContent className="border-mk-border bg-mk-card">{DEFAULT_PLATFORMS.map(p=><SelectItem key={p} value={p} className="text-white">{p}</SelectItem>)}</SelectContent></Select></Field>
 <Field label="Account kind"><Select value={form.accountKind} onValueChange={v=>set("accountKind",v)}><SelectTrigger className={inputCls}><SelectValue placeholder="Page / Account / Channel / Profile"/></SelectTrigger><SelectContent className="border-mk-border bg-mk-card">{ACCOUNT_KINDS.map(k=><SelectItem key={k} value={k} className="text-white">{k}</SelectItem>)}</SelectContent></Select></Field>
 <Field label="Followers / subscribers"><Input className={inputCls} inputMode="numeric" value={form.followersCount} onChange={e=>set("followersCount",e.target.value.replace(/\D/g,""))}/></Field>
 <Field label="Content niche"><Input className={inputCls} value={form.niche} onChange={e=>set("niche",e.target.value)}/></Field>
 <Field label="Audience country"><Input className={inputCls} value={form.audienceCountry} onChange={e=>set("audienceCountry",e.target.value)}/></Field>
 <Field label="Delivery method"><Input className={inputCls} value={form.deliveryMethod} onChange={e=>set("deliveryMethod",e.target.value)}/></Field>
 <div className="flex items-center gap-3 pt-1 sm:col-span-2"><Switch id="monetised-switch" checked={form.monetised} onCheckedChange={v=>set("monetised",v)}/><Label htmlFor="monetised-switch" className="text-xs font-normal text-slate-300">This account is monetised (subject to verification).</Label></div>
 </div></div>
 <Field label="Delivery time" required><Input className={inputCls} value={form.deliveryTime} onChange={e=>set("deliveryTime",e.target.value)} required placeholder="e.g. 3 days"/></Field>
 <Field label="Portfolio link"><Input className={inputCls} value={form.portfolioUrl} onChange={e=>set("portfolioUrl",e.target.value)} placeholder="https://..."/></Field>
 <div className="sm:col-span-2"><Field label="Seller terms"><Textarea className={textareaCls} value={form.sellerTerms} onChange={e=>set("sellerTerms",e.target.value)} placeholder="Cancellation policy, revisions, support..."/></Field></div>
 <div className="sm:col-span-2"><Field label="Verification information"><Input className={inputCls} value={form.verificationInfo} onChange={e=>set("verificationInfo",e.target.value)} placeholder="Anything that helps us verify you"/></Field></div>
 <div className="flex flex-col gap-3 pt-1 sm:col-span-2"><Button type="submit" disabled={busy} className="h-12 bg-mk-blue font-bold text-white hover:bg-mk-blue/90">{busy?<Loader2 className="h-4 w-4 animate-spin"/>:<Send className="h-4 w-4"/>}{busy?"Submitting…":"SUBMIT APPLICATION"}</Button><p className="text-center text-xs text-slate-500">Every order is protected by escrow and a fair platform commission.</p>{sellUrl&&<p className="text-center text-xs text-slate-500">Prefer the online form? <a href={sellUrl} target="_blank" rel="noreferrer" className="text-mk-blue-soft underline">Apply via Google Form <ExternalLink className="inline h-3 w-3"/></a></p>}</div>
 </form></div>;
}
