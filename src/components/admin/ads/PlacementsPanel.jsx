
import {useCallback,useEffect,useState} from "react";
import {Loader2,Pencil,Plus,Trash2} from "lucide-react";
import {supabase} from "@/api/supabaseClient";
import {Button} from "@/components/ui/button";
import {Card,CardContent} from "@/components/ui/card";
import {Checkbox} from "@/components/ui/checkbox";
import {Dialog,DialogContent,DialogHeader,DialogTitle} from "@/components/ui/dialog";
import {Input} from "@/components/ui/input";
import {Label} from "@/components/ui/label";
import {Switch} from "@/components/ui/switch";
import {formatNaira} from "@/lib/format";

const POSITIONS=["landing","dashboard_top","dashboard_middle","dashboard_bottom","airtime","data","electricity","cable","virtual_numbers","marketplace_sponsored","news"];
const EMPTY={key:"",name:"",position:"dashboard_top",description:"",isEnabled:true,providerSlug:"adsense",fallbackProviderSlug:"",adUnitId:"",frequency:100,dailyRate:0,showHouseFallback:true,displayOrder:0};
async function call(payload){const {data,error}=await supabase.functions.invoke("ad-admin",{body:payload});if(error)throw error;return data;}
export default function PlacementsPanel({onChanged}){
 const [placements,setPlacements]=useState([]),[providers,setProviders]=useState([]),[loading,setLoading]=useState(true),[saving,setSaving]=useState(false),[error,setError]=useState(""),[open,setOpen]=useState(false),[editing,setEditing]=useState(null),[form,setForm]=useState(EMPTY);
 const load=useCallback(async()=>{try{setLoading(true);setError("");const d=await call({action:"placements"});if(!d?.ok)throw Error(d?.error||"Unable to load placements");setPlacements(d.placements||[]);setProviders(d.providers||[]);}catch(e){setError(e.message);}finally{setLoading(false);}},[]);
 useEffect(()=>{load();},[load]);
 const edit=p=>{setEditing(p||null);setForm(p?{...EMPTY,...p}:EMPTY);setOpen(true);};
 const save=async()=>{try{setSaving(true);setError("");const data={...form,frequency:Number(form.frequency),dailyRate:Number(form.dailyRate),displayOrder:Number(form.displayOrder)};const d=await call({action:"save_placement",id:editing?.id,data});if(!d?.ok)throw Error(d?.error||"Unable to save placement");setOpen(false);await load();onChanged?.();}catch(e){setError(e.message);}finally{setSaving(false);}};
 const run=async(action,p)=>{try{setError("");if(action==="delete_placement"&&!window.confirm(`Delete placement "${p.name}"?`))return;const d=await call({action,id:p.id});if(!d?.ok)throw Error(d?.error||"Action failed");await load();onChanged?.();}catch(e){setError(e.message);}};
 return <div className="space-y-4">
 <div className="flex items-center justify-between gap-3"><div><h2 className="text-lg font-extrabold">Advertising placements</h2><p className="text-xs text-muted-foreground">One provider per placement. A placement never loads two network tags at once.</p></div><Button size="sm" onClick={()=>edit(null)}><Plus className="h-4 w-4"/>Add</Button></div>
 {error&&<div className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</div>}
 {loading?<p className="py-8 text-center"><Loader2 className="mx-auto animate-spin"/>Loading placements...</p>:<Card><CardContent className="overflow-x-auto p-0"><table className="w-full min-w-[820px] text-sm"><thead><tr className="border-b text-left text-xs text-muted-foreground">{["Placement","Provider","Rate","Frequency","Enabled","Actions"].map(x=><th className="p-3" key={x}>{x}</th>)}</tr></thead><tbody>{placements.map(p=><tr key={p.id} className="border-b"><td className="p-3"><b>{p.name}</b><p className="font-mono text-xs text-muted-foreground">{p.key}</p></td><td className="p-3 capitalize">{p.providerSlug||"—"}</td><td className="p-3">{formatNaira(p.dailyRate||0)}/day</td><td className="p-3">{p.frequency??100}%</td><td className="p-3"><Switch checked={p.isEnabled!==false} onCheckedChange={()=>run("toggle_placement",p)}/></td><td className="p-3"><div className="flex gap-1"><Button size="icon" variant="outline" onClick={()=>edit(p)}><Pencil className="h-4 w-4"/></Button><Button size="icon" variant="outline" onClick={()=>run("delete_placement",p)}><Trash2 className="h-4 w-4 text-red-600"/></Button></div></td></tr>)}{!placements.length&&<tr><td colSpan={6} className="p-8 text-center">No placements configured.</td></tr>}</tbody></table></CardContent></Card>}
 <Dialog open={open} onOpenChange={setOpen}><DialogContent className="max-h-[90vh] max-w-lg overflow-y-auto"><DialogHeader><DialogTitle>{editing?"Edit placement":"Add placement"}</DialogTitle></DialogHeader><div className="space-y-3">
 <div><Label>Placement key</Label><Input value={form.key} disabled={!!editing} placeholder="e.g. dashboard_top" onChange={e=>setForm({...form,key:e.target.value})}/></div>
 <div><Label>Name</Label><Input value={form.name} onChange={e=>setForm({...form,name:e.target.value})}/></div>
 <div><Label>Position</Label><select className="mt-1 h-9 w-full rounded-md border bg-transparent px-3" value={form.position} onChange={e=>setForm({...form,position:e.target.value})}>{POSITIONS.map(x=><option key={x} value={x}>{x.replace(/_/g," ")}</option>)}</select></div>
 <div className="grid grid-cols-2 gap-3"><div><Label>Primary provider</Label><select className="mt-1 h-9 w-full rounded-md border bg-transparent px-2" value={form.providerSlug} onChange={e=>setForm({...form,providerSlug:e.target.value})}>{providers.map(p=><option key={p.slug} value={p.slug}>{p.name}</option>)}</select></div><div><Label>Fallback provider</Label><select className="mt-1 h-9 w-full rounded-md border bg-transparent px-2" value={form.fallbackProviderSlug||""} onChange={e=>setForm({...form,fallbackProviderSlug:e.target.value})}><option value="">None</option>{providers.filter(p=>p.slug!=="direct").map(p=><option key={p.slug} value={p.slug}>{p.name}</option>)}</select></div></div>
 <div><Label>Ad unit override</Label><Input value={form.adUnitId} onChange={e=>setForm({...form,adUnitId:e.target.value})}/></div>
 <div className="grid grid-cols-2 gap-3"><div><Label>Display frequency (%)</Label><Input type="number" min="0" max="100" value={form.frequency} onChange={e=>setForm({...form,frequency:e.target.value})}/></div><div><Label>Direct rate per day (NGN)</Label><Input type="number" min="0" value={form.dailyRate} onChange={e=>setForm({...form,dailyRate:e.target.value})}/></div></div>
 <label className="flex gap-2 text-sm"><Checkbox checked={!!form.showHouseFallback} onCheckedChange={v=>setForm({...form,showHouseFallback:!!v})}/>Show labelled MoscoPay house-ad fallback</label>
 <label className="flex gap-2 text-sm"><Checkbox checked={!!form.isEnabled} onCheckedChange={v=>setForm({...form,isEnabled:!!v})}/>Placement enabled</label>
 <div className="flex justify-end gap-2"><Button variant="outline" onClick={()=>setOpen(false)}>Cancel</Button><Button onClick={save} disabled={saving}>{saving?"Saving...":"Save placement"}</Button></div>
 </div></DialogContent></Dialog>
 </div>;
}
