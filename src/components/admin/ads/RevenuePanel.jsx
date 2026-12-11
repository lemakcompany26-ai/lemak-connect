
import {useCallback,useEffect,useMemo,useState} from "react";
import {Download,Loader2,Plus} from "lucide-react";
import {Bar,BarChart,CartesianGrid,Legend,ResponsiveContainer,Tooltip,XAxis,YAxis} from "recharts";
import {supabase} from "@/api/supabaseClient";
import {Button} from "@/components/ui/button";
import {Card,CardContent} from "@/components/ui/card";
import {Checkbox} from "@/components/ui/checkbox";
import {Dialog,DialogContent,DialogHeader,DialogTitle} from "@/components/ui/dialog";
import {Input} from "@/components/ui/input";
import {Label} from "@/components/ui/label";
import {formatNaira} from "@/lib/format";

const RANGES=[{value:7,label:"Last 7 days"},{value:30,label:"Last 30 days"},{value:90,label:"Last 90 days"}],SOURCES=["direct","adsense","monetag","adsterra"];
async function call(payload){const {data,error}=await supabase.functions.invoke("ad-admin",{body:payload});if(error)throw error;return data;}
function groupSeries(rows,mode){if(!rows||mode==="daily")return rows||[];const map=new Map();for(const r of rows){let key=r.date;if(mode==="monthly")key=r.date.slice(0,7);else{const d=new Date(`${r.date}T00:00:00Z`),offset=(d.getUTCDay()+6)%7;d.setUTCDate(d.getUTCDate()-offset);key=d.toISOString().slice(0,10);}if(!map.has(key))map.set(key,{date:key,direct:0,adsense:0,monetag:0,adsterra:0});const b=map.get(key);for(const s of SOURCES)b[s]+=(Number(r[s])||0);}return [...map.values()];}
export default function RevenuePanel(){
 const [days,setDays]=useState(30),[groupBy,setGroupBy]=useState("daily"),[data,setData]=useState(null),[loading,setLoading]=useState(true),[error,setError]=useState(""),[open,setOpen]=useState(false),[saving,setSaving]=useState(false);
 const [form,setForm]=useState({date:new Date().toISOString().slice(0,10),source:"adsense",amount:"",impressions:"",clicks:"",isVerified:false,note:""});
 const load=useCallback(async()=>{try{setLoading(true);setError("");const d=await call({action:"revenue",days});if(!d?.ok)throw Error(d?.error||"Unable to load revenue");setData(d);}catch(e){setError(e.message);}finally{setLoading(false);}},[days]);
 useEffect(()=>{load();},[load]);
 const chartSeries=useMemo(()=>groupSeries(data?.series,groupBy),[data,groupBy]),totals=data?.totals||{};
 const exportCsv=()=>{if(!data?.series)return;const rows=[["Period",...SOURCES],...chartSeries.map(r=>[r.date,...SOURCES.map(s=>r[s]||0)])];const csv=rows.map(r=>r.map(v=>`"${String(v).replace(/"/g,'""')}"`).join(",")).join("\n");const url=URL.createObjectURL(new Blob([csv],{type:"text/csv;charset=utf-8"}));const a=document.createElement("a");a.href=url;a.download=`moscopay-ad-revenue-${groupBy}-${days}d.csv`;a.click();URL.revokeObjectURL(url);};
 const saveRevenue=async()=>{try{setSaving(true);setError("");const d=await call({action:"record_revenue",data:{...form,amount:Number(form.amount),impressions:Number(form.impressions||0),clicks:Number(form.clicks||0)}});if(!d?.ok)throw Error(d?.error||"Unable to record revenue");setOpen(false);setForm(f=>({...f,amount:"",impressions:"",clicks:"",note:""}));await load();}catch(e){setError(e.message);}finally{setSaving(false);}};
 return <div className="space-y-5">
 <div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="text-lg font-extrabold">Revenue analytics</h2><p className="text-xs text-muted-foreground">Verified network earnings come from provider reports you record. Estimates remain labelled.</p></div><div className="flex flex-wrap gap-2"><select className="h-9 rounded-md border bg-transparent px-3 text-sm" value={days} onChange={e=>setDays(Number(e.target.value))}>{RANGES.map(r=><option key={r.value} value={r.value}>{r.label}</option>)}</select><select className="h-9 rounded-md border bg-transparent px-3 text-sm" value={groupBy} onChange={e=>setGroupBy(e.target.value)}><option value="daily">Daily</option><option value="weekly">Weekly</option><option value="monthly">Monthly</option></select><Button variant="outline" onClick={exportCsv} disabled={!data}><Download className="h-4 w-4"/>Export CSV</Button><Button onClick={()=>setOpen(true)}><Plus className="h-4 w-4"/>Record revenue</Button></div></div>
 {error&&<div className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</div>}
 <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">{[["Direct revenue",totals.direct,"Verified payments"],["Network verified",totals.verifiedNetwork,"Provider reports"],["Network estimated",totals.estimatedNetwork,"Estimate — not verified"],["Total recorded",totals.total,"All sources"]].map(([label,value,note])=><Card key={label}><CardContent className="p-4"><p className="text-xs font-semibold text-muted-foreground">{label}</p><p className="mt-1 text-xl font-extrabold">{formatNaira(value||0)}</p><p className="text-[10px] text-muted-foreground">{note}</p></CardContent></Card>)}</div>
 {loading?<p className="py-10 text-center"><Loader2 className="mx-auto animate-spin"/>Loading revenue...</p>:<>
 <Card><CardContent className="p-4"><h3 className="font-bold">Daily revenue</h3><div className="mt-4 h-64 w-full"><ResponsiveContainer width="100%" height="100%"><BarChart data={chartSeries}><CartesianGrid strokeDasharray="3 3"/><XAxis dataKey="date" tick={{fontSize:10}} minTickGap={20}/><YAxis tick={{fontSize:10}}/><Tooltip formatter={v=>formatNaira(v)}/><Legend wrapperStyle={{fontSize:11}}/><Bar dataKey="direct" name="Direct" fill="#2563EB" stackId="a"/><Bar dataKey="adsense" name="AdSense" fill="#0EA5E9" stackId="a"/><Bar dataKey="monetag" name="Monetag" fill="#F59E0B" stackId="a"/><Bar dataKey="adsterra" name="Adsterra" fill="#8B5CF6" stackId="a"/></BarChart></ResponsiveContainer></div></CardContent></Card>
 <div className="grid gap-4 lg:grid-cols-2"><Card><CardContent className="p-4"><h3 className="font-bold">By source</h3><div className="mt-3 overflow-x-auto"><table className="w-full text-sm"><thead><tr className="border-b text-left text-xs"><th className="py-2">Source</th><th>Verified</th><th>Estimated</th><th>Total</th></tr></thead><tbody>{(data?.bySource||[]).map(r=><tr key={r.source} className="border-b"><td className="py-2 capitalize">{r.source}</td><td>{formatNaira(r.verified||0)}</td><td>{r.estimated?formatNaira(r.estimated):"—"}</td><td className="font-semibold">{formatNaira(r.amount||0)}</td></tr>)}{!data?.bySource?.length&&<tr><td colSpan={4} className="py-6 text-center">No revenue recorded in this period.</td></tr>}</tbody></table></div></CardContent></Card>
 <Card><CardContent className="p-4"><h3 className="font-bold">Top campaigns</h3><div className="mt-3 space-y-2">{(data?.topCampaigns||[]).map(c=><div key={c.id} className="rounded-xl border p-3"><div className="flex justify-between gap-2"><b className="truncate text-sm">{c.advertiserName}</b><span className="text-xs">{c.status}</span></div><p className="truncate text-xs text-muted-foreground">{c.headline}</p><p className="mt-1 text-xs">{c.impressions||0} impressions · {c.clicks||0} clicks · {formatNaira(c.price||0)}</p></div>)}{!data?.topCampaigns?.length&&<p className="py-6 text-center text-sm">No campaign activity yet.</p>}</div></CardContent></Card></div>
 </>}
 <Dialog open={open} onOpenChange={setOpen}><DialogContent className="max-w-md"><DialogHeader><DialogTitle>Record advertising revenue</DialogTitle></DialogHeader><div className="space-y-3">
 <div><Label>Date</Label><Input type="date" value={form.date} onChange={e=>setForm({...form,date:e.target.value})}/></div>
 <div><Label>Source</Label><select className="mt-1 h-9 w-full rounded-md border bg-transparent px-3" value={form.source} onChange={e=>setForm({...form,source:e.target.value})}>{SOURCES.map(s=><option key={s} value={s}>{s}</option>)}</select></div>
 <div><Label>Amount (NGN)</Label><Input type="number" min="0" value={form.amount} onChange={e=>setForm({...form,amount:e.target.value})}/></div>
 <div className="grid grid-cols-2 gap-3"><div><Label>Impressions</Label><Input type="number" min="0" value={form.impressions} onChange={e=>setForm({...form,impressions:e.target.value})}/></div><div><Label>Clicks</Label><Input type="number" min="0" value={form.clicks} onChange={e=>setForm({...form,clicks:e.target.value})}/></div></div>
 <label className="flex gap-2 text-sm"><Checkbox checked={form.isVerified} onCheckedChange={v=>setForm({...form,isVerified:!!v})}/>Taken from an actual provider report</label>
 <div><Label>Note</Label><Input value={form.note} onChange={e=>setForm({...form,note:e.target.value})}/></div>
 <div className="flex justify-end gap-2"><Button variant="outline" onClick={()=>setOpen(false)}>Cancel</Button><Button onClick={saveRevenue} disabled={saving||Number(form.amount)<=0}>{saving?"Saving...":"Save revenue"}</Button></div>
 </div></DialogContent></Dialog>
 </div>;
}
