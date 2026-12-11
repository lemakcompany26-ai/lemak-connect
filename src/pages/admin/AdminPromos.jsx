
import {useEffect,useState} from "react";
import {supabase} from "@/api/supabaseClient";

const fresh=()=>({code:"",min_funding:5000,benefit:"BONUS_CREDIT",bonus_amount:500,max_uses:100,end_date:new Date(Date.now()+30*86400000).toISOString().slice(0,10),active:true});
export default function AdminPromos(){
 const [items,setItems]=useState([]),[form,setForm]=useState(fresh()),[loading,setLoading]=useState(true),[busy,setBusy]=useState(false),[error,setError]=useState(""),[message,setMessage]=useState("");
 const call=async body=>{const {data,error}=await supabase.functions.invoke("promo-codes",{body});if(error)throw error;if(data?.success===false)throw Error(data.error||"Promo operation failed");return data};
 const load=async()=>{setLoading(true);setError("");try{const d=await call({action:"list"});setItems(d.promos||[])}catch(e){setError(e.message)}finally{setLoading(false)}};
 useEffect(()=>{load()},[]);
 const update=(k,v)=>setForm(f=>({...f,[k]:v}));
 const create=async e=>{e.preventDefault();setBusy(true);setError("");setMessage("");try{const d=await call({action:"create",...form,code:form.code.trim().toUpperCase(),min_funding:Number(form.min_funding),bonus_amount:Number(form.bonus_amount),max_uses:Number(form.max_uses),end_date:new Date(form.end_date+"T23:59:59").toISOString()});setItems(p=>[d.promo,...p]);setForm(fresh());setMessage("Promo code created.")}catch(e){setError(e.message)}finally{setBusy(false)}};
 const toggle=async p=>{setBusy(true);setError("");try{const d=await call({action:"update",code:p.code,active:!p.active});setItems(a=>a.map(x=>x.code===p.code?(d.promo||{...x,active:!p.active}):x));setMessage("Promo status updated.")}catch(e){setError(e.message)}finally{setBusy(false)}};
 const remove=async p=>{if(!window.confirm("Delete "+p.code+"?"))return;setBusy(true);setError("");try{await call({action:"delete",code:p.code});setItems(a=>a.filter(x=>x.code!==p.code));setMessage("Promo deleted.")}catch(e){setError(e.message)}finally{setBusy(false)}};
 return <div className="max-w-7xl p-4 md:p-8 space-y-6">
  <header><h1 className="text-2xl font-bold">MoscoPay Promo Codes</h1><p className="text-sm text-muted-foreground">Manage funding bonuses and promo eligibility.</p></header>
  {error&&<p className="rounded-xl bg-red-50 text-red-700 p-3 text-sm">{error}</p>}{message&&<p className="rounded-xl bg-green-50 text-green-700 p-3 text-sm">{message}</p>}
  <form onSubmit={create} className="bg-card border rounded-2xl p-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
   <label className="text-xs font-semibold">PROMO CODE<input required value={form.code} onChange={e=>update("code",e.target.value.toUpperCase().replace(/\s/g,""))} className="mt-1 w-full border rounded-lg p-2"/></label>
   <label className="text-xs font-semibold">MINIMUM FUNDING ₦<input type="number" min="0" value={form.min_funding} onChange={e=>update("min_funding",e.target.value)} className="mt-1 w-full border rounded-lg p-2"/></label>
   <label className="text-xs font-semibold">BONUS ₦<input type="number" min="0" value={form.bonus_amount} onChange={e=>update("bonus_amount",e.target.value)} className="mt-1 w-full border rounded-lg p-2"/></label>
   <label className="text-xs font-semibold">MAX USES<input type="number" min="1" value={form.max_uses} onChange={e=>update("max_uses",e.target.value)} className="mt-1 w-full border rounded-lg p-2"/></label>
   <label className="text-xs font-semibold">BENEFIT<select value={form.benefit} onChange={e=>update("benefit",e.target.value)} className="mt-1 w-full border rounded-lg p-2"><option value="BONUS_CREDIT">Bonus credit</option><option value="DISCOUNT">Discount</option><option value="INSTANT_SIGNUP">Signup</option></select></label>
   <label className="text-xs font-semibold">EXPIRY DATE<input type="date" required value={form.end_date} onChange={e=>update("end_date",e.target.value)} className="mt-1 w-full border rounded-lg p-2"/></label>
   <label className="text-xs font-semibold">STATUS<select value={String(form.active)} onChange={e=>update("active",e.target.value==="true")} className="mt-1 w-full border rounded-lg p-2"><option value="true">Active</option><option value="false">Inactive</option></select></label>
   <button disabled={busy} className="rounded-lg bg-primary text-primary-foreground font-bold p-2 self-end disabled:opacity-50">{busy?"Please wait":"Create promo"}</button>
  </form>
  <section className="border rounded-2xl overflow-hidden bg-card"><div className="p-4 border-b font-bold">Existing codes ({items.length})</div>{loading?<p className="p-6">Loading promos…</p>:<div className="overflow-x-auto"><table className="w-full text-sm"><thead><tr className="text-left bg-muted"><th className="p-3">Code</th><th className="p-3">Minimum</th><th className="p-3">Bonus</th><th className="p-3">Uses</th><th className="p-3">Status</th><th className="p-3">Actions</th></tr></thead><tbody>{items.map(p=><tr key={p.id||p.code} className="border-t"><td className="p-3 font-bold">{p.code}</td><td className="p-3">₦{Number(p.min_funding||0).toLocaleString()}</td><td className="p-3">₦{Number(p.bonus_amount||0).toLocaleString()}</td><td className="p-3">{p.current_uses||0} / {p.max_uses||"∞"}</td><td className="p-3">{p.active?"Active":"Inactive"}</td><td className="p-3 flex gap-2"><button disabled={busy} onClick={()=>toggle(p)} className="border rounded px-2 py-1">{p.active?"Disable":"Enable"}</button><button disabled={busy} onClick={()=>remove(p)} className="text-red-600 border rounded px-2 py-1">Delete</button></td></tr>)}</tbody></table>{!items.length&&<p className="p-6 text-sm text-muted-foreground">No promo codes found.</p>}</div>}</section>
 </div>;
}
