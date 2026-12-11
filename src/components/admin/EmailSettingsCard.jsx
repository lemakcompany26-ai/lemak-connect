
import {useEffect,useState} from "react";
import {Loader2,Mail} from "lucide-react";
import {supabase} from "@/api/supabaseClient";

export default function EmailSettingsCard(){
 const [status,setStatus]=useState(null);
 const [error,setError]=useState("");

 useEffect(()=>{
  let active=true;
  (async()=>{
   try{
    const {data,error}=await supabase.functions.invoke("admin-system-health",{method:"GET"});
    if(error)throw error;
    if(data?.error)throw new Error(data.error);
    if(active)setStatus(data?.providers?.RESEND_API_KEY==="configured");
   }catch(e){
    if(active)setError(e?.message||"Could not check email configuration.");
   }
  })();
  return()=>{active=false};
 },[]);

 return <div className="rounded-2xl border border-border bg-card p-6">
  <div className="mb-4 flex items-center justify-between gap-3">
   <h3 className="flex items-center gap-2 text-sm font-bold"><Mail className="h-4 w-4 text-primary"/>Email — Transactional</h3>
   {status!==null&&<span className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${status?"bg-emerald-500/10 text-emerald-600":"bg-destructive/10 text-destructive"}`}>{status?"Configured":"Not Configured"}</span>}
  </div>
  {status===null&&!error&&<div className="flex justify-center py-6"><Loader2 className="h-4 w-4 animate-spin text-primary"/></div>}
  {error&&<p className="text-sm text-destructive">{error}</p>}
  {status!==null&&<div className="space-y-3 text-sm">
   <div><div className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Provider</div><div className="mt-0.5 font-semibold">Resend</div></div>
   <div><div className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">API configuration</div><div className={`mt-0.5 font-semibold ${status?"text-emerald-600":"text-destructive"}`}>{status?"RESEND_API_KEY configured":"RESEND_API_KEY missing"}</div></div>
   <p className="border-t border-border pt-3 text-xs text-muted-foreground">Email delivery is handled by the Supabase send-email function. Secret keys are never displayed in this panel.</p>
  </div>}
 </div>;
}
