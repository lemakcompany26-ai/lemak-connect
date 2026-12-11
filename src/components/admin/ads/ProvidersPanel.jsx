
import {useCallback,useEffect,useState} from "react";
import {Copy,Loader2,Pencil,Power,Star} from "lucide-react";
import {supabase} from "@/api/supabaseClient";
import {Button} from "@/components/ui/button";
import {Card,CardContent} from "@/components/ui/card";
import {Checkbox} from "@/components/ui/checkbox";
import {Dialog,DialogContent,DialogHeader,DialogTitle} from "@/components/ui/dialog";
import {Input} from "@/components/ui/input";
import {Label} from "@/components/ui/label";
import AdStatusBadge from "./AdStatusBadge";

const SLUGS=[{value:"adsense",label:"Google AdSense"},{value:"monetag",label:"Monetag"},{value:"adsterra",label:"Adsterra"},{value:"direct",label:"Direct advertisers"}];
const EMPTY={name:"",slug:"adsense",publisherId:"",clientId:"",adUnitId:"",scriptConfig:"",status:"inactive",websiteVerificationStatus:"not_started",isDefault:false,notes:""};
async function call(payload){const {data,error}=await supabase.functions.invoke("ad-admin",{body:payload});if(error)throw error;return data;}
export default function ProvidersPanel({onChanged}){
 const [providers,setProviders]=useState([]),[settings,setSettings]=useState(null),[loading,setLoading]=useState(true),[saving,setSaving]=useState(false),[error,setError]=useState(""),[notice,setNotice]=useState(""),[editing,setEditing]=useState(null),[open,setOpen]=useState(false),[form,setForm]=useState(EMPTY);
 const load=useCallback(async()=>{try{setLoading(true);setError("");const d=await call({action:"providers"});if(!d?.ok)throw Error(d?.error||"Unable to load providers");setProviders(d.providers||[]);setSettings(d.settings||null);}catch(e){setError(e.message||"Request failed");}finally{setLoading(false);}},[]);
 useEffect(()=>{load();},[load]);
 const openEdit=p=>{setEditing(p||null);setForm(p?{...EMPTY,...p}:EMPTY);setNotice("");setOpen(true);};
 const save=async()=>{try{setSaving(true);setError("");const d=await call({action:"save_provider",id:editing?.id,data:form});if(!d?.ok)throw Error(d?.error||"Unable to save provider");setOpen(false);setNotice("Provider saved.");await load();onChanged?.();}catch(e){setError(e.message);}finally{setSaving(false);}};
 const run=async(action,id)=>{try{setError("");const d=await call({action,id});if(!d?.ok)throw Error(d?.error||"Action failed");await load();onChanged?.();}catch(e){setError(e.message);}};
 const saveSettings=async()=>{try{setSaving(true);const d=await call({action:"save_settings",data:settings});if(!d?.ok)throw Error(d?.error||"Unable to save settings");setNotice("Advertising settings saved.");await load();}catch(e){setError(e.message);}finally{setSaving(false);}};
 const adsTxt=settings?.adsTxtPublisherId?`google.com, ${settings.adsTxtPublisherId}, DIRECT, f08c47fec0942fa0`:"";
 return <div className="space-y-5">
 {error&&<div className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</div>}
 {notice&&<div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700">{notice}</div>}
 <div className="flex items-center justify-between"><h2 className="text-lg font-extrabold">Advertising providers</h2><Button size="sm" onClick={()=>openEdit(null)}>Add provider</Button></div>
 {loading?<p className="py-8 text-center"><Loader2 className="mx-auto animate-spin"/>Loading providers...</p>:<div className="space-y-3">{providers.map(p=><Card key={p.id}><CardContent className="flex flex-wrap items-center justify-between gap-3 p-4"><div><div className="flex flex-wrap items-center gap-2"><b>{p.name}</b><AdStatusBadge status={p.status}/><AdStatusBadge status={p.websiteVerificationStatus}/>{p.isDefault&&<span className="text-xs"><Star className="inline h-3 w-3"/> Default</span>}</div><p className="text-xs text-muted-foreground">{p.slug} · {p.publisherId||p.clientId||"No publisher ID"}</p></div><div className="flex flex-wrap gap-2"><Button size="sm" variant="outline" onClick={()=>openEdit(p)}><Pencil className="h-4 w-4"/>Edit</Button><Button size="sm" variant="outline" onClick={()=>run("toggle_provider",p.id)}><Power className="h-4 w-4"/>{p.status==="active"?"Disable":"Enable"}</Button>{!p.isDefault&&<Button size="sm" variant="ghost" onClick={()=>run("set_default_provider",p.id)}><Star className="h-4 w-4"/>Default</Button>}</div></CardContent></Card>)}</div>}
 {settings&&<Card><CardContent className="space-y-4 p-4"><h3 className="font-bold">Global advertising settings</h3>
 <div className="grid gap-3 sm:grid-cols-2">
 <div><Label>Default provider</Label><select className="mt-1 h-9 w-full rounded-md border bg-transparent px-3" value={settings.defaultProviderSlug||"adsense"} onChange={e=>setSettings({...settings,defaultProviderSlug:e.target.value})}>{SLUGS.map(x=><option key={x.value} value={x.value}>{x.label}</option>)}</select></div>
 <div><Label>Impression dedupe minutes</Label><Input type="number" value={settings.impressionDedupMinutes??30} onChange={e=>setSettings({...settings,impressionDedupMinutes:e.target.value})}/></div>
 <div><Label>Contact email</Label><Input value={settings.contactEmail||""} onChange={e=>setSettings({...settings,contactEmail:e.target.value})}/></div>
 <div><Label>Contact phone</Label><Input value={settings.contactPhone||""} onChange={e=>setSettings({...settings,contactPhone:e.target.value})}/></div>
 <div className="sm:col-span-2"><Label>AdSense publisher ID</Label><Input value={settings.adsTxtPublisherId||""} onChange={e=>setSettings({...settings,adsTxtPublisherId:e.target.value})}/></div></div>
 <label className="flex gap-2 text-sm"><Checkbox checked={!!settings.networksEnabled} onCheckedChange={v=>setSettings({...settings,networksEnabled:!!v})}/>Allow third-party network tags</label>
 <label className="flex gap-2 text-sm"><Checkbox checked={settings.allowDirectAds!==false} onCheckedChange={v=>setSettings({...settings,allowDirectAds:!!v})}/>Accept direct advertiser submissions</label>
 <div className="rounded-xl border p-3 text-xs"><b>ads.txt</b>{adsTxt?<div className="mt-2 flex flex-wrap gap-2"><code>{adsTxt}</code><Button size="sm" variant="outline" onClick={()=>{navigator.clipboard?.writeText(adsTxt);setNotice("ads.txt line copied.");}}><Copy className="h-3 w-3"/>Copy</Button></div>:<p>Enter publisher ID to generate the ads.txt line.</p>}</div>
 <div><Label>Rate note</Label><textarea rows={2} className="mt-1 w-full rounded-xl border bg-transparent p-3 text-sm" value={settings.rateNote||""} onChange={e=>setSettings({...settings,rateNote:e.target.value})}/></div>
 <Button onClick={saveSettings} disabled={saving}>{saving?<Loader2 className="h-4 w-4 animate-spin"/>:null}Save settings</Button>
 </CardContent></Card>}
 <Dialog open={open} onOpenChange={setOpen}><DialogContent className="max-h-[90vh] max-w-lg overflow-y-auto"><DialogHeader><DialogTitle>{editing?"Edit provider":"Add provider"}</DialogTitle></DialogHeader><div className="space-y-3">
 <div><Label>Provider</Label><select disabled={!!editing} className="mt-1 h-9 w-full rounded-md border bg-transparent px-3" value={form.slug} onChange={e=>{const slug=e.target.value;setForm({...form,slug,name:form.name||SLUGS.find(x=>x.value===slug)?.label||""});}}>{SLUGS.map(x=><option key={x.value} value={x.value}>{x.label}</option>)}</select></div>
 {["name","publisherId","clientId","adUnitId"].map(k=><div key={k}><Label>{({name:"Display name",publisherId:"Publisher ID",clientId:"Client ID",adUnitId:"Default ad unit / zone ID"})[k]}</Label><Input value={form[k]||""} onChange={e=>setForm({...form,[k]:e.target.value})}/></div>)}
 <div><Label>Provider script / tag markup</Label><textarea rows={4} className="mt-1 w-full rounded-xl border bg-transparent p-3 font-mono text-xs" value={form.scriptConfig||""} onChange={e=>setForm({...form,scriptConfig:e.target.value})}/></div>
 <div className="grid grid-cols-2 gap-3">{[["status",["inactive","pending_approval","active"]],["websiteVerificationStatus",["not_started","pending","verified","failed"]]].map(([k,opts])=><div key={k}><Label>{k==="status"?"Status":"Website verification"}</Label><select className="mt-1 h-9 w-full rounded-md border bg-transparent px-2" value={form[k]} onChange={e=>setForm({...form,[k]:e.target.value})}>{opts.map(v=><option key={v}>{v}</option>)}</select></div>)}</div>
 <label className="flex gap-2 text-sm"><Checkbox checked={!!form.isDefault} onCheckedChange={v=>setForm({...form,isDefault:!!v})}/>Use as default provider</label>
 <div><Label>Notes</Label><textarea rows={2} className="mt-1 w-full rounded-xl border bg-transparent p-3 text-sm" value={form.notes||""} onChange={e=>setForm({...form,notes:e.target.value})}/></div>
 <div className="flex justify-end gap-2"><Button variant="outline" onClick={()=>setOpen(false)}>Cancel</Button><Button onClick={save} disabled={saving}>{saving?"Saving...":"Save provider"}</Button></div>
 </div></DialogContent></Dialog>
 </div>;
}
