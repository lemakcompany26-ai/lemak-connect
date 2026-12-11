
import {useEffect,useState} from "react";
import {ImagePlus,Loader2} from "lucide-react";
import {supabase} from "@/api/supabaseClient";
import {Button} from "@/components/ui/button";
import {Dialog,DialogContent,DialogHeader,DialogTitle} from "@/components/ui/dialog";
import {Input} from "@/components/ui/input";
import {Label} from "@/components/ui/label";

const EMPTY={advertiserName:"",contactName:"",contactEmail:"",contactPhone:"",headline:"",description:"",destinationUrl:"",imageUrl:"",placementKey:"",startDate:"",durationDays:7,price:"",status:"draft",reviewNotes:""};
async function call(payload){const {data,error}=await supabase.functions.invoke("ad-admin",{body:payload});if(error)throw error;return data;}
export default function CampaignDialog({open,onOpenChange,campaign,placements,onSaved}){
 const [form,setForm]=useState(EMPTY),[saving,setSaving]=useState(false),[error,setError]=useState("");
 useEffect(()=>{if(!open)return;setError("");setForm(campaign?{...EMPTY,...campaign}:{...EMPTY,placementKey:placements?.[0]?.key||"",startDate:new Date().toISOString().slice(0,10)});},[open,campaign,placements]);
 const set=field=>e=>setForm(v=>({...v,[field]:e.target.value}));
 const save=async()=>{setError("");if(!form.advertiserName.trim()||!form.headline.trim()||!form.placementKey){setError("Advertiser, headline and placement are required.");return;}try{setSaving(true);const d=await call({action:"save_campaign",id:campaign?.id,data:{...form,durationDays:Number(form.durationDays),price:form.price===""?"":Number(form.price)}});if(!d?.ok)throw Error(d?.error||"Unable to save campaign.");onOpenChange(false);onSaved?.();}catch(e){setError(e.message||"Unable to save campaign.");}finally{setSaving(false);}};
 return <Dialog open={open} onOpenChange={onOpenChange}><DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto"><DialogHeader><DialogTitle>{campaign?"Edit campaign":"Create campaign"}</DialogTitle></DialogHeader>
 {error&&<div className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</div>}
 <div className="grid gap-3 sm:grid-cols-2">
 {["advertiserName","contactName","contactEmail","contactPhone"].map(k=><div key={k}><Label>{({advertiserName:"Advertiser business name",contactName:"Contact name",contactEmail:"Contact email",contactPhone:"Contact phone"})[k]}</Label><Input type={k==="contactEmail"?"email":"text"} value={form[k]||""} onChange={set(k)}/></div>)}
 <div className="sm:col-span-2"><Label>Headline</Label><Input maxLength={160} value={form.headline} onChange={set("headline")}/></div>
 <div className="sm:col-span-2"><Label>Description</Label><textarea rows={3} className="mt-1 w-full rounded-xl border bg-transparent p-3 text-sm" value={form.description||""} onChange={set("description")}/></div>
 <div className="sm:col-span-2"><Label>Destination URL</Label><Input type="url" placeholder="https://" value={form.destinationUrl||""} onChange={set("destinationUrl")}/></div>
 <div className="sm:col-span-2"><Label>Banner image URL</Label><div className="mt-1 flex items-center gap-2"><ImagePlus className="h-5 w-5 text-muted-foreground"/><Input placeholder="Paste a public image URL" value={form.imageUrl||""} onChange={set("imageUrl")}/></div><p className="mt-1 text-xs text-muted-foreground">Use a publicly accessible image URL. Storage upload will be connected after confirming the correct Supabase bucket.</p>{form.imageUrl&&<img src={form.imageUrl} alt="Campaign banner preview" className="mt-2 max-h-36 rounded-lg object-contain"/>}</div>
 <div><Label>Placement</Label><select className="mt-1 h-9 w-full rounded-md border bg-transparent px-3 text-sm" value={form.placementKey} onChange={set("placementKey")}><option value="">Select placement</option>{(placements||[]).map(p=><option key={p.key} value={p.key}>{p.name}</option>)}</select></div>
 <div><Label>Start date</Label><Input type="date" value={form.startDate||""} onChange={set("startDate")}/></div>
 <div><Label>Duration (days)</Label><Input type="number" min="1" max="365" value={form.durationDays} onChange={set("durationDays")}/></div>
 <div><Label>Price (NGN)</Label><Input type="number" min="0" value={form.price??""} onChange={set("price")} placeholder="Auto from placement rate"/></div>
 {!campaign&&<div className="sm:col-span-2"><Label>Initial status</Label><select className="mt-1 h-9 w-full rounded-md border bg-transparent px-3 text-sm" value={form.status} onChange={set("status")}><option value="draft">Draft</option><option value="pending_payment">Pending payment</option><option value="pending_approval">Pending approval</option></select><p className="mt-1 text-xs text-muted-foreground">A campaign can only become active after payment is confirmed and it is approved.</p></div>}
 <div className="sm:col-span-2"><Label>Review notes</Label><textarea rows={2} className="mt-1 w-full rounded-xl border bg-transparent p-3 text-sm" value={form.reviewNotes||""} onChange={set("reviewNotes")}/></div>
 </div>
 <div className="flex justify-end gap-2 pt-2"><Button variant="outline" onClick={()=>onOpenChange(false)}>Cancel</Button><Button onClick={save} disabled={saving}>{saving?<Loader2 className="h-4 w-4 animate-spin"/>:null}Save campaign</Button></div>
 </DialogContent></Dialog>;
}
