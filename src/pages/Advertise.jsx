import {useEffect,useState} from "react";
import {Link} from "react-router-dom";
import {ArrowLeft,BarChart3,CheckCircle2,LayoutTemplate,Loader2,Megaphone,Users} from "lucide-react";
import {supabase} from "@/api/supabaseClient";
import {Button} from "@/components/ui/button";
import {Input} from "@/components/ui/input";
import {Label} from "@/components/ui/label";
import {formatNaira} from "@/lib/format";

const BENEFITS=[
 {icon:Users,title:"Reach active customers",description:"Your advert appears to people already buying airtime, data, bills and digital services."},
 {icon:LayoutTemplate,title:"Choose your position",description:"Landing page, dashboard, service pages and marketplace — choose where your business appears."},
 {icon:BarChart3,title:"Measured performance",description:"Campaign impressions and clicks help you measure performance."}
];
const EMPTY={businessName:"",contactName:"",email:"",phone:"",headline:"",description:"",destinationUrl:"",placementKey:"",durationDays:7,bannerUrl:""};

export default function Advertise(){
 const [placements,setPlacements]=useState([]),[settings,setSettings]=useState({}),[loading,setLoading]=useState(true),[form,setForm]=useState(EMPTY),[submitting,setSubmitting]=useState(false),[error,setError]=useState(""),[success,setSuccess]=useState(null);
 useEffect(()=>{
  document.title="Advertise with MoscoPay";
  let active=true;
  (async()=>{
   try{
    const {data,error}=await supabase.functions.invoke("ad-public",{body:{action:"placements_public"}});
    if(error)throw error;
    if(active){const list=data?.placements||[];setPlacements(list);setSettings(data?.settings||{});setForm(f=>({...f,placementKey:f.placementKey||list[0]?.key||""}));}
   }catch(e){if(active)setError(e.message||"Could not load advertising positions.");}
   finally{if(active)setLoading(false);}
  })();
  return()=>{active=false;};
 },[]);
 const set=(key,value)=>setForm(f=>({...f,[key]:value}));
 const placement=placements.find(p=>p.key===form.placementKey);
 const days=Math.max(1,Math.min(365,Number(form.durationDays)||1));
 const estimate=Number(placement?.dailyRate||0)*days;
 const submit=async e=>{
  e.preventDefault();setError("");
  if(!form.placementKey)return setError("Choose an advertising position.");
  if(form.description.trim().length<20)return setError("Describe your advertisement in at least 20 characters.");
  setSubmitting(true);
  try{
   const {data,error}=await supabase.functions.invoke("ad-public",{body:{action:"submit_campaign",...form,durationDays:days}});
   if(error)throw error;
   if(!data?.ok)throw new Error(data?.error||"Campaign submission failed.");
   setSuccess(data);setForm({...EMPTY,placementKey:placements[0]?.key||""});
  }catch(e){setError(e.message||"We could not submit your campaign. Please try again.");}
  finally{setSubmitting(false);}
 };
 return <div className="min-h-screen bg-background">
  <header className="sticky top-0 z-30 border-b border-border bg-background/95 backdrop-blur"><div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
   <Link to="/" className="flex items-center gap-2"><div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-sm font-black text-primary-foreground">M</div><div className="leading-none"><p className="text-sm font-black text-primary">MOSCO</p><p className="text-sm font-black text-foreground">PAY</p></div></Link>
   <Link to="/" className="flex items-center gap-1.5 text-xs font-bold text-muted-foreground hover:text-primary"><ArrowLeft className="h-4 w-4"/>Back to app</Link>
  </div></header>
  <main className="mx-auto max-w-6xl px-4 py-8">
   <section className="overflow-hidden rounded-3xl bg-primary p-6 text-primary-foreground md:p-10">
    <span className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-xs font-bold"><Megaphone className="h-3.5 w-3.5"/>ADVERTISE WITH MOSCOPAY</span>
    <h1 className="mt-5 max-w-2xl text-3xl font-black leading-tight md:text-5xl">Put your business in front of customers who are ready to buy.</h1>
    <p className="mt-4 max-w-2xl text-sm text-blue-50 md:text-base">Advertise on the MoscoPay landing page, dashboard, service pages and marketplace. Choose a position, submit your creative, and go live after approval.</p>
    <a href="#campaign-form" className="mt-6 inline-flex rounded-full bg-white px-6 py-3 text-sm font-extrabold text-primary">Start your campaign</a>
   </section>
   <section className="mt-8 grid gap-4 md:grid-cols-3">{BENEFITS.map(b=>{const Icon=b.icon;return <div key={b.title} className="rounded-2xl border border-border bg-card p-5"><div className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent text-primary"><Icon className="h-5 w-5"/></div><h3 className="mt-3 font-bold">{b.title}</h3><p className="mt-1 text-sm text-muted-foreground">{b.description}</p></div>;})}</section>
   <section className="mt-10"><h2 className="text-2xl font-black">Available advertising positions</h2><p className="mt-1 text-sm text-muted-foreground">Rates are per day in Nigerian Naira and are confirmed by our team.</p>
    {loading?<div className="mt-6 flex items-center gap-2 text-sm text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin"/>Loading positions...</div>:<div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{placements.map(p=><div key={p.key} className="rounded-2xl border border-border bg-card p-4"><div className="flex items-start justify-between gap-3"><div><p className="font-bold">{p.name}</p><p className="mt-0.5 text-xs capitalize text-muted-foreground">{String(p.position||"").replace(/_/g," ")}</p></div><CheckCircle2 className="h-5 w-5 text-emerald-500"/></div><p className="mt-4 text-lg font-extrabold text-primary">{p.dailyRate>0?`${formatNaira(p.dailyRate)}/day`:"Request a quote"}</p>{p.dailyRate>0&&<p className="text-xs text-muted-foreground">7 days: {formatNaira(p.dailyRate*7)} · 30 days: {formatNaira(p.dailyRate*30)}</p>}</div>)}{placements.length===0&&<p className="text-sm text-muted-foreground">Advertising positions are being configured. Please check back shortly.</p>}</div>}
   </section>
   <section id="campaign-form" className="mt-12 scroll-mt-20">
    {success?<div className="rounded-3xl border border-emerald-200 bg-emerald-50 p-6"><div className="flex items-center gap-2 text-emerald-700"><CheckCircle2 className="h-6 w-6"/><h3 className="text-lg font-extrabold">Campaign reserved</h3></div><p className="mt-2 text-sm text-emerald-800">{success.message}</p><div className="mt-5 space-y-2 rounded-2xl bg-white p-4 text-sm"><p>Reference: <b className="font-mono">{success.campaignRef}</b></p><p>Position: <b>{success.placementName}</b></p><p>Duration: <b>{success.durationDays} days</b></p><p>Campaign price: <b className="text-primary">{formatNaira(success.price)}</b></p></div><div className="mt-4 rounded-2xl border border-emerald-200 bg-white p-4 text-sm text-slate-700"><b>Next step: payment</b><p className="mt-1">Quote your campaign reference when contacting the team. Your advert goes live only after payment is confirmed and approved.</p>{success.payment?.contactEmail&&<p className="mt-2">Email: {success.payment.contactEmail}</p>}{success.payment?.contactPhone&&<p>Phone / WhatsApp: {success.payment.contactPhone}</p>}</div><Button className="mt-5" onClick={()=>setSuccess(null)}>Submit another campaign</Button></div>
    :settings.allowDirectAds===false?<div className="rounded-2xl border border-border bg-card p-6 text-sm text-muted-foreground">Direct advertising is currently closed. Contact {settings.contactEmail||"our team"} for more information.</div>
    :<form onSubmit={submit} className="rounded-3xl border border-border bg-card p-5 shadow-sm md:p-7">
     <h3 className="text-xl font-extrabold">Submit your campaign</h3><p className="mt-1 text-sm text-muted-foreground">Tell us about your business and where you want to appear.</p>
     {error&&<div className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</div>}
     <div className="mt-5 grid gap-4 sm:grid-cols-2">
      <div><Label htmlFor="businessName">Business name</Label><Input id="businessName" value={form.businessName} onChange={e=>set("businessName",e.target.value)} required/></div>
      <div><Label htmlFor="contactName">Contact name</Label><Input id="contactName" value={form.contactName} onChange={e=>set("contactName",e.target.value)} required/></div>
      <div><Label htmlFor="email">Email</Label><Input id="email" type="email" value={form.email} onChange={e=>set("email",e.target.value)} required/></div>
      <div><Label htmlFor="phone">Phone number</Label><Input id="phone" value={form.phone} onChange={e=>set("phone",e.target.value)} required/></div>
      <div className="sm:col-span-2"><Label htmlFor="headline">Advertisement headline</Label><Input id="headline" maxLength={160} value={form.headline} onChange={e=>set("headline",e.target.value)} placeholder="Promotional headline"/></div>
      <div className="sm:col-span-2"><Label htmlFor="description">Advertisement description</Label><textarea id="description" rows={4} className="mt-1 w-full rounded-xl border border-input bg-transparent p-3 text-sm" value={form.description} onChange={e=>set("description",e.target.value)} required/></div>
      <div className="sm:col-span-2"><Label htmlFor="destinationUrl">Destination website</Label><Input id="destinationUrl" type="url" placeholder="https://yourbusiness.com" value={form.destinationUrl} onChange={e=>set("destinationUrl",e.target.value)} required/></div>
      <div className="sm:col-span-2"><Label htmlFor="bannerUrl">Banner image URL (optional)</Label><Input id="bannerUrl" type="url" placeholder="https://yourwebsite.com/banner.jpg" value={form.bannerUrl} onChange={e=>set("bannerUrl",e.target.value)}/><p className="mt-1 text-xs text-muted-foreground">Paste a public image URL. Direct file upload needs a configured Supabase Storage bucket.</p></div>
      <div><Label htmlFor="placementKey">Preferred position</Label><select id="placementKey" value={form.placementKey} onChange={e=>set("placementKey",e.target.value)} className="mt-1 h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm" required><option value="">Select a position</option>{placements.map(p=><option key={p.key} value={p.key}>{p.name} — {formatNaira(p.dailyRate)}/day</option>)}</select></div>
      <div><Label htmlFor="durationDays">Preferred duration (days)</Label><Input id="durationDays" type="number" min={1} max={365} value={form.durationDays} onChange={e=>set("durationDays",e.target.value)} required/></div>
     </div>
     <div className="mt-5 flex flex-col gap-3 rounded-2xl bg-muted p-4 sm:flex-row sm:items-center sm:justify-between"><div className="text-sm"><p className="font-bold">Estimated price: {estimate>0?formatNaira(estimate):"Request a quote"}</p><p className="text-xs text-muted-foreground">{settings.rateNote||"Final price is confirmed by the MoscoPay team."}</p></div><Button type="submit" size="lg" disabled={submitting||loading||!placements.length}>{submitting?<Loader2 className="h-4 w-4 animate-spin"/>:"Submit campaign"}</Button></div>
     <p className="mt-3 text-xs text-muted-foreground">Submitting does not activate your campaign. It goes live only after payment is confirmed and the team approves it.</p>
    </form>}
   </section>
  </main>
  <footer className="mt-12 border-t border-border py-8 text-center text-xs text-muted-foreground">© {new Date().getFullYear()} MoscoPay. All advertisements are labelled.</footer>
 </div>;
                                        }
