
import {useEffect,useState} from "react";
import {Loader2,Phone,RefreshCw,CheckCircle2,XCircle} from "lucide-react";
import {supabase} from "@/api/supabaseClient";
import {Button} from "@/components/ui/button";

export default function AdminVirtualNumbers(){
 const [checks,setChecks]=useState([]),[loading,setLoading]=useState(true),[error,setError]=useState("");
 const load=async()=>{setLoading(true);setError("");try{const {data,error}=await supabase.functions.invoke("virtual-numbers",{body:{action:"provider_check"}});if(error)throw error;if(data?.error)throw Error(data.error);setChecks(data?.checks||[])}catch(e){setError(e.message||"Unable to check OTP providers.")}finally{setLoading(false)}};
 useEffect(()=>{load()},[]);
 return <div className="space-y-6">
  <div className="flex items-center justify-between gap-3"><div><h1 className="text-2xl font-extrabold flex items-center gap-2"><Phone className="w-6 h-6"/>Virtual Number Providers</h1><p className="text-sm text-muted-foreground mt-1">Live configuration and connection checks for OTP providers.</p></div><Button variant="outline" onClick={load} disabled={loading}><RefreshCw className={"w-4 h-4 mr-2 "+(loading?"animate-spin":"")}/>Refresh</Button></div>
  {error&&<p className="rounded-xl bg-red-50 text-red-700 p-3 text-sm">{error}</p>}
  {loading&&!checks.length?<div className="p-10 flex justify-center"><Loader2 className="animate-spin"/></div>:<div className="grid gap-4 sm:grid-cols-2">{checks.map(c=><div key={c.server} className="rounded-2xl border bg-card p-5"><div className="flex justify-between items-center"><h3 className="font-bold">Server {String(c.server).toUpperCase()}</h3>{c.ok?<CheckCircle2 className="text-emerald-600"/>:<XCircle className={c.configured?"text-red-600":"text-amber-600"}/>}</div><p className="mt-2 text-sm">{!c.configured?"Not configured":c.ok?"Connected":"Connection failed"}</p>{c.balance!=null&&<p className="mt-2 text-sm text-muted-foreground">Provider balance: {String(c.balance)}</p>}{c.error&&<p className="mt-2 text-xs text-red-500 break-words">{c.error}</p>}</div>)}</div>}
  <p className="text-xs text-muted-foreground border rounded-xl p-4">Provider credentials remain on the Supabase server. This page never displays API keys.</p>
 </div>;
}
