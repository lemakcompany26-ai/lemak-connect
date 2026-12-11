import {useCallback,useEffect,useState} from 'react';
import {supabase} from '@/api/supabaseClient';
import {Button} from '@/components/ui/button';
import {Fingerprint,Loader2} from 'lucide-react';
import {useToast} from '@/components/ui/use-toast';
import {createPlatformCredential,platformAuthenticatorAvailable} from '@/lib/webauthn';

export default function BiometricCard(){
 const {toast}=useToast();
 const [status,setStatus]=useState(null),[busy,setBusy]=useState(false);
 const loadStatus=useCallback(async()=>{
  const supported=await platformAuthenticatorAvailable();
  try{const {data,error}=await supabase.functions.invoke('manage-biometric',{body:{action:'status'}});if(error)throw error;setStatus({supported,registered:!!data?.registered,deviceLabel:data?.deviceLabel,lastUsedAt:data?.lastUsedAt});}
  catch(e){setStatus({supported,registered:false,error:e.message});}
 },[]);
 useEffect(()=>{loadStatus();},[loadStatus]);
 const call=async(action,extra={})=>{
  setBusy(true);
  try{const {data,error}=await supabase.functions.invoke('manage-biometric',{body:{action,...extra}});if(error)throw error;if(data?.ok!==true)throw new Error(data?.error||'Biometric request failed');toast({title:action==='remove'?'Biometric unlock removed':'Biometric unlock enabled'});await loadStatus();}
  catch(e){toast({title:'Biometric action failed',description:e.message,variant:'destructive'});}
  finally{setBusy(false);}
 };
 const register=async()=>{
  setBusy(true);
  try{
   const {data,error}=await supabase.functions.invoke('manage-biometric',{body:{action:'register_begin'}});
   if(error)throw error;if(!data?.options)throw new Error(data?.error||'Could not start registration');
   const credential=await createPlatformCredential(data.options);
   const result=await supabase.functions.invoke('manage-biometric',{body:{action:'register_complete',credential}});
   if(result.error)throw result.error;if(result.data?.ok!==true)throw new Error(result.data?.error||'Registration failed');
   toast({title:'Biometric unlock enabled'});await loadStatus();
  }catch(e){toast({title:'Registration failed',description:e.message,variant:'destructive'});}
  finally{setBusy(false);}
 };
 if(!status)return <div className="rounded-3xl border border-border bg-card p-6 text-sm text-muted-foreground flex items-center gap-2"><Loader2 className="w-4 h-4 animate-spin"/>Loading biometric settings…</div>;
 return <div className="rounded-3xl border border-border bg-card p-6 space-y-4">
  <div><h3 className="font-heading font-bold text-sm flex items-center gap-2"><Fingerprint className="w-4 h-4 text-primary"/>Fingerprint / Face ID unlock</h3><p className="mt-1 text-xs text-muted-foreground">Use your device biometric authenticator for purchase verification.</p></div>
  {!status.supported&&<p className="text-xs text-muted-foreground rounded-lg bg-muted/60 p-3">This device or browser does not support platform biometric authentication.</p>}
  {status.supported&&!status.registered&&<Button className="w-full h-11" disabled={busy} onClick={register}>{busy?<Loader2 className="w-4 h-4 animate-spin"/>:<Fingerprint className="w-4 h-4 mr-2"/>}Enable on this device</Button>}
  {status.registered&&<div className="space-y-3"><div className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3"><div className="text-sm font-semibold text-emerald-700">Enabled</div><div className="text-xs text-muted-foreground">{status.deviceLabel||'This device'}{status.lastUsedAt?' · '+new Date(status.lastUsedAt).toLocaleDateString():''}</div></div><Button variant="outline" className="w-full h-11" disabled={busy} onClick={()=>call('remove')}>Remove this device</Button></div>}
 </div>;
}
