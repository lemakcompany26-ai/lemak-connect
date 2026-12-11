
import {useCallback,useEffect,useState} from "react";
import {Link,useNavigate} from "react-router-dom";
import {CheckCircle2,ChevronRight,History as HistoryIcon,Loader2,Phone,RefreshCw,X} from "lucide-react";
import {supabase} from "@/api/supabaseClient";
import AdSlot from "@/components/ads/AdSlot";
import NumberServiceList from "@/components/vnum/NumberServiceList";
import TransactionPinInput from "@/components/app/TransactionPinInput";
import {Button} from "@/components/ui/button";
import {formatNaira} from "@/lib/format";

const getErr=e=>e?.message||"Something went wrong. Please try again.";
const STATUS={active:"bg-blue-50 text-blue-700",completed:"bg-emerald-50 text-emerald-700",expired:"bg-amber-50 text-amber-700",cancelled:"bg-slate-100 text-slate-600"};
const normalize=r=>({id:r.id,service:r.service,country:r.country,handle:r.delivered_handle,amount:r.amount,expiresAt:r.expires_at,rentalRef:r.rental_ref,status:r.status,refundStatus:r.refund_status,refundAmount:r.refund_amount});
function StatusPill({status}){return <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold capitalize ${STATUS[status]||"bg-slate-100 text-slate-600"}`}>{status}</span>}

export default function VirtualNumbers(){
 const navigate=useNavigate();
 const [servers,setServers]=useState([]),[server,setServer]=useState(""),[services,setServices]=useState([]),[countries,setCountries]=useState([]),[country,setCountry]=useState("");
 const [prices,setPrices]=useState({}),[history,setHistory]=useState({ongoing:[],history:[]});
 const [loading,setLoading]=useState(true),[historyLoading,setHistoryLoading]=useState(true),[loadingServices,setLoadingServices]=useState(false),[loadingPrices,setLoadingPrices]=useState(false),[buying,setBuying]=useState(false);
 const [selected,setSelected]=useState(null),[pin,setPin]=useState(""),[biometricToken,setBiometricToken]=useState(""),[gate,setGate]=useState(false),[error,setError]=useState(""),[refreshKey,setRefreshKey]=useState(0);

 const call=useCallback(async body=>{
  const {data,error}=await supabase.functions.invoke("virtual-numbers",{body});
  if(error)throw new Error(data?.error||error.message);
  if(data?.error)throw new Error(data.error);
  return data||{};
 },[]);

 const loadHistory=useCallback(async()=>{
  try{
   setHistoryLoading(true);
   const d=await call({action:"history"});
   const rows=(d.rentals||[]).map(normalize);
   setHistory({ongoing:rows.filter(x=>x.status==="active"),history:rows.filter(x=>x.status!=="active")});
  }catch(e){console.error("Virtual number history:",e)}
  finally{setHistoryLoading(false)}
 },[call]);

 useEffect(()=>{loadHistory()},[loadHistory]);

 useEffect(()=>{
  let live=true;
  (async()=>{
   try{
    setLoading(true);setError("");
    const d=await call({action:"catalog"});
    if(!live)return;
    const list=(d.servers||[]).map(s=>({...s,available:!!s.configured,name:s.label||s.id}));
    setServers(list);
    const first=list.find(s=>s.available);
    if(first)setServer(first.id);
    else setError("No virtual-number provider is configured right now.");
   }catch(e){if(live)setError(getErr(e))}
   finally{if(live)setLoading(false)}
  })();
  return()=>{live=false}
 },[call,refreshKey]);

 useEffect(()=>{
  if(!server)return;
  let live=true;
  (async()=>{
   try{
    setLoadingServices(true);setServices([]);setCountries([]);setCountry("");setPrices({});
    const [s,c]=await Promise.all([call({action:"services",serverId:server}),call({action:"countries",serverId:server})]);
    if(!live)return;
    setServices(Array.isArray(s.services)?s.services:[]);
    const list=(c.countries||[]).map(x=>({...x,id:String(x.id||x.code||x.country||""),name:x.name||x.country||x.code||"Country"}));
    setCountries(list);
    if(list.length)setCountry(list[0].id);
   }catch(e){if(live)setError(getErr(e))}
   finally{if(live)setLoadingServices(false)}
  })();
  return()=>{live=false}
 },[server,call,refreshKey]);

 useEffect(()=>{
  if(!services.length||!server||(server==="b"&&!country))return;
  let live=true;
  (async()=>{
   setLoadingPrices(true);
   const entries=await Promise.all(services.slice(0,40).map(async item=>{
    try{
     const d=await call({action:"prices",serverId:server,country,service:item.id});
     return [item.id,{customerPrice:d.customerPrice,providerPrice:d.providerPrice}];
    }catch(e){return [item.id,{error:e.message}]}
   }));
   if(live)setPrices(Object.fromEntries(entries));
   if(live)setLoadingPrices(false);
  })();
  return()=>{live=false}
 },[services,server,country,call]);

 const beginBuy=item=>{
  setError("");
  if(!Number(prices[item.id]?.customerPrice))return setError("The live price is unavailable. Please refresh and try again.");
  setSelected(item);setPin("");setBiometricToken("");
 };

 const confirmBuy=async()=>{
  if(!selected||buying)return;
  if(server==="b"&&!country)return setError("Choose a country first.");
  setBuying(true);setError("");
  try{
   const d=await call({action:"order",serverId:server,service:selected.id,country:country||"US",product:"sms",pin:pin||null,biometricToken:biometricToken||null});
   if(!d.rentalId)throw new Error("The provider did not return an order reference.");
   setSelected(null);setPin("");setBiometricToken("");
   await loadHistory();
   navigate(`/app/virtual-numbers/order/${d.rentalId}`);
  }catch(e){setError(getErr(e))}
  finally{setBuying(false);setBiometricToken("")}
 };

 if(loading)return <div className="flex min-h-[60vh] items-center justify-center"><div className="text-center"><Loader2 className="mx-auto h-8 w-8 animate-spin text-blue-600"/><p className="mt-3 text-sm text-slate-500">Connecting to live number providers...</p></div></div>;

 return <div className="mx-auto max-w-2xl pb-10">
  <div className="mb-4 flex items-start justify-between gap-3">
   <div><h1 className="text-2xl font-extrabold text-slate-900">Virtual Numbers</h1><p className="mt-1 text-sm text-slate-500">Get a temporary number and receive verification messages in your order chat.</p></div>
   <button type="button" onClick={()=>{loadHistory();setRefreshKey(k=>k+1)}} className="rounded-full border border-blue-200 bg-white p-2 text-blue-600" aria-label="Refresh"><RefreshCw className="h-4 w-4"/></button>
  </div>
  <AdSlot placement="virtual_numbers_top" className="mb-4"/>
  {error&&<div className="mb-4 rounded-2xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</div>}

  {!historyLoading&&history.ongoing.length>0&&<section className="mb-5">
   <h2 className="mb-2 flex items-center gap-1.5 text-sm font-extrabold text-slate-900"><Phone className="h-4 w-4 text-blue-600"/> Ongoing numbers</h2>
   <div className="space-y-2">{history.ongoing.map(item=><Link key={item.id} to={`/app/virtual-numbers/order/${item.id}`} className="flex items-center gap-3 rounded-2xl border border-blue-200 bg-white p-3 shadow-sm">
    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600"><Phone className="h-5 w-5"/></div>
    <div className="min-w-0 flex-1"><p className="text-[10px] font-bold uppercase tracking-wide text-blue-600">{item.service} · {item.country}</p><p className="truncate font-mono text-base font-extrabold text-slate-900">{item.handle}</p><p className="text-[11px] text-slate-500">{formatNaira(item.amount)}{item.expiresAt?` · until ${new Date(item.expiresAt).toLocaleTimeString([],{hour:"2-digit",minute:"2-digit"})}`:""}</p></div>
    <span className="flex shrink-0 items-center gap-1 text-xs font-bold text-blue-600">Chat <ChevronRight className="h-4 w-4"/></span>
   </Link>)}</div>
  </section>}

  {!historyLoading&&history.history.length>0&&<details className="mb-5 rounded-2xl border border-blue-100 bg-white">
   <summary className="flex cursor-pointer items-center justify-between p-3 text-sm font-bold text-slate-700"><span className="flex items-center gap-2"><HistoryIcon className="h-4 w-4 text-blue-600"/> Number history</span><span className="text-xs text-slate-400">{history.history.length}</span></summary>
   <div className="divide-y divide-blue-50 border-t border-blue-50">{history.history.map(item=><Link key={item.id} to={`/app/virtual-numbers/order/${item.id}`} className="flex items-center justify-between gap-3 p-3"><div className="min-w-0"><p className="truncate text-sm font-semibold text-slate-900">{item.handle||item.rentalRef}</p><p className="text-[11px] text-slate-500">{item.service} · {item.country}</p></div><div className="shrink-0 text-right"><StatusPill status={item.status}/>{item.refundStatus==="REFUNDED"&&<p className="mt-0.5 text-[10px] font-bold text-emerald-600">Refunded {formatNaira(item.refundAmount)}</p>}</div></Link>)}</div>
  </details>}

  <section className="mb-4"><p className="mb-2 text-xs font-bold uppercase tracking-wide text-slate-500">Choose a live server</p><div className="grid grid-cols-2 gap-3">
   {servers.map(item=><button key={item.id} type="button" disabled={!item.available} onClick={()=>{setServer(item.id);setSelected(null)}} className={`rounded-2xl border-2 p-3 text-left ${server===item.id?"border-blue-600 bg-blue-50":"border-blue-100 bg-white"} ${!item.available?"cursor-not-allowed opacity-50":""}`}><div className="flex items-center justify-between"><p className="text-sm font-extrabold text-slate-900">{item.name}</p>{server===item.id&&<CheckCircle2 className="h-4 w-4 text-blue-600"/>}</div><p className="mt-0.5 text-[11px] font-semibold text-slate-500">{item.available?"Configured":"Not configured"}</p></button>)}
  </div></section>

  {server==="b"&&countries.length>0&&<section className="mb-4"><label htmlFor="vn-country" className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-slate-500">Country</label><select id="vn-country" value={country} onChange={e=>setCountry(e.target.value)} className="h-11 w-full rounded-2xl border border-blue-200 bg-white px-3 text-sm font-semibold text-slate-800">{countries.map(x=><option key={x.id} value={x.id}>{x.name}</option>)}</select></section>}

  <section><div className="mb-2 flex items-center justify-between"><h2 className="text-sm font-extrabold text-slate-900">Available services</h2>{loadingPrices&&<span className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-500"><Loader2 className="h-3.5 w-3.5 animate-spin"/> Live prices</span>}</div>
   {loadingServices?<div className="rounded-2xl border border-blue-100 bg-white p-8 text-center"><Loader2 className="mx-auto h-5 w-5 animate-spin text-blue-600"/><p className="mt-2 text-sm text-slate-500">Loading live services...</p></div>:<NumberServiceList services={services} prices={prices} loadingPrices={loadingPrices} buying={buying?"pending":""} onBuy={beginBuy}/>}
  </section>

  {selected&&<div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-3 sm:items-center"><div className="w-full max-w-md space-y-4 rounded-3xl bg-white p-5 shadow-xl">
   <div className="flex items-center justify-between"><h2 className="text-lg font-extrabold text-slate-900">Confirm virtual number</h2><button type="button" onClick={()=>setSelected(null)} aria-label="Close"><X className="h-5 w-5"/></button></div>
   <div className="rounded-xl bg-blue-50 p-3"><p className="font-bold text-slate-900">{selected.name}</p><p className="mt-1 text-lg font-extrabold text-blue-700">{formatNaira(prices[selected.id]?.customerPrice)}</p><p className="text-xs text-slate-500">{server==="b"?countries.find(x=>x.id===country)?.name||country:"Provider default country"}</p></div>
   <TransactionPinInput value={pin} onChange={setPin} biometricToken={biometricToken} onBiometricToken={setBiometricToken} onGateChange={setGate}/>
   <p className="text-xs text-slate-500">Your wallet will be charged after the server confirms your purchase authorization.</p>
   <Button className="h-12 w-full" disabled={buying||(gate&&!pin&&!biometricToken)} onClick={confirmBuy}>{buying?<><Loader2 className="mr-2 h-4 w-4 animate-spin"/>Processing...</>:"Confirm and buy"}</Button>
  </div></div>}
 </div>
}
