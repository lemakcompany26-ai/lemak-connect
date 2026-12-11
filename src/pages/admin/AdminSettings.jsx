import{useEffect,useState}from"react";
import{Loader2,ShieldCheck,AlertTriangle}from"lucide-react";
import{supabase}from"@/api/supabaseClient";
import EmailSettingsCard from"@/components/admin/EmailSettingsCard";
export default function AdminSettings(){
 const[status,setStatus]=useState("loading"),[error,setError]=useState("");
 useEffect(()=>{let live=true;(async()=>{try{
  const{data,error}=await supabase.functions.invoke("admin-system-health",{body:{}});
  if(error)throw error;
  if(live)setStatus(data?"ready":"unknown");
 }catch(e){if(live){setStatus("unavailable");setError(e.message||"Unable to verify admin services.");}}})();
 return()=>{live=false};},[]);
 return <div className="space-y-6">
  <div><h1 className="font-heading text-2xl font-extrabold">Settings</h1><p className="text-sm text-muted-foreground mt-1">MoscoPay platform configuration and service status.</p></div>
  <EmailSettingsCard/>
  <div className="rounded-2xl border border-border bg-card p-5 space-y-3">
   <div className="flex items-center gap-2 font-bold"><ShieldCheck className="w-5 h-5 text-primary"/>Secure backend configuration</div>
   {status==="loading"?<div className="flex items-center gap-2 text-sm text-muted-foreground"><Loader2 className="w-4 h-4 animate-spin"/>Checking admin service…</div>:status==="ready"?<p className="text-sm text-muted-foreground">The admin system-health endpoint responded. Sensitive settings should be managed through an authenticated server-side settings endpoint.</p>:<p className="text-sm text-destructive">{error}</p>}
   <div className="rounded-xl bg-muted/50 p-3 flex gap-2 text-xs text-muted-foreground"><AlertTriangle className="w-4 h-4 shrink-0"/>The deployed backend does not currently expose a general-purpose settings read/write action. This page intentionally does not write settings directly from the browser.</div>
  </div>
 </div>;
}
