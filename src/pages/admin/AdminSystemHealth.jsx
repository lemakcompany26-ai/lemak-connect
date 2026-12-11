
import {useCallback,useEffect,useState} from "react";
import {Activity,CheckCircle2,XCircle,RefreshCw,Loader2} from "lucide-react";
import {supabase} from "@/api/supabaseClient";
import {Button} from "@/components/ui/button";
import {formatDate} from "@/lib/format";

export default function AdminSystemHealth(){
 const [data,setData]=useState(null),[loading,setLoading]=useState(false),[error,setError]=useState("");
 const check=useCallback(async()=>{setLoading(true);setError("");try{const {data:d,error:e}=await supabase.functions.invoke("admin-system-health",{method:"GET"});if(e)throw e;setData(d)}catch(e){setError(e.message||"Unable to check system health.")}finally{setLoading(false)}},[]);
 useEffect(()=>{check()},[check]);
 const providers=data?.providers||{};
 return <div className="space-y-6">
  <div className="flex justify-between items-center gap-3"><div><h1 className="text-2xl font-extrabold flex items-center gap-2"><Activity className="w-6 h-6"/>System Health</h1><p className="text-sm text-muted-foreground mt-1">{data?.checkedAt?"Last checked "+formatDate(data.checkedAt):"Provider configuration status."}</p></div><Button variant="outline" onClick={check} disabled={loading}><RefreshCw className={"w-4 h-4 mr-2 "+(loading?"animate-spin":"")}/>Refresh</Button></div>
  {error&&<p className="p-3 rounded-xl bg-red-50 text-red-700 text-sm">{error}</p>}
  {loading&&!data&&<div className="p-10 flex justify-center"><Loader2 className="animate-spin"/></div>}
  <div className="grid gap-3 sm:grid-cols-2">
   {Object.entries(providers).map(([key,status])=>{const ready=status==="configured";return <div key={key} className="border rounded-2xl bg-card p-4 flex items-center justify-between gap-3"><div className="min-w-0"><p className="font-semibold text-sm break-all">{key.replaceAll("_"," ")}</p><p className="text-xs text-muted-foreground mt-1">{ready?"Secret is configured":"Secret is missing"}</p></div><span className={"flex items-center gap-1 text-xs font-bold "+(ready?"text-emerald-600":"text-amber-600")}>{ready?<CheckCircle2 className="w-4 h-4"/>:<XCircle className="w-4 h-4"/>}{ready?"Configured":"Missing"}</span></div>})}
  </div>
  <p className="text-xs text-muted-foreground border rounded-xl p-4">This admin-only check shows configuration status only. Secret values are never displayed in the dashboard.</p>
 </div>;
}
