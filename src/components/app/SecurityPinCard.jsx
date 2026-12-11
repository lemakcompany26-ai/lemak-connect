import {useCallback,useEffect,useState} from 'react';
import {supabase} from '@/api/supabaseClient';
import {Button} from '@/components/ui/button';
import {Input} from '@/components/ui/input';
import {Label} from '@/components/ui/label';
import {Switch} from '@/components/ui/switch';
import {KeyRound,Loader2,Lock} from 'lucide-react';
import {useToast} from '@/components/ui/use-toast';

const digits=v=>String(v||'').replace(/\D/g,'').slice(0,6);
export default function SecurityPinCard(){
 const {toast}=useToast();
 const [status,setStatus]=useState(null),[busy,setBusy]=useState(false),[view,setView]=useState('idle');
 const [form,setForm]=useState({pin:'',confirm:''}),[changeForm,setChangeForm]=useState({current:'',next:'',confirm:''});
 const loadStatus=useCallback(async()=>{
  try{const {data,error}=await supabase.functions.invoke('manage-pin',{body:{action:'status'}});if(error)throw error;setStatus(data);}
  catch(e){setStatus({error:e.message,hasPin:false,requireForPurchases:false,locked:false});}
 },[]);
 useEffect(()=>{loadStatus();},[loadStatus]);
 const call=async(payload,message,done)=>{
  setBusy(true);
  try{const {data,error}=await supabase.functions.invoke('manage-pin',{body:payload});if(error)throw error;if(data?.ok!==true)throw new Error(data?.error||'Request failed');toast({title:message});done?.();await loadStatus();}
  catch(e){toast({title:'Action failed',description:e.message,variant:'destructive'});}
  finally{setBusy(false);}
 };
 const fields=(v,set,items)=><div className="space-y-3">{items.map(([key,label])=><div key={key} className="space-y-2"><Label htmlFor={'pin-'+key}>{label}</Label><Input id={'pin-'+key} type="password" inputMode="numeric" autoComplete="off" value={v[key]} onChange={e=>set({...v,[key]:digits(e.target.value)})} className="h-11"/></div>)}</div>;
 if(!status)return <div className="rounded-3xl border border-border bg-card p-6 text-sm text-muted-foreground flex items-center gap-2"><Loader2 className="w-4 h-4 animate-spin"/>Loading security settings…</div>;
 return <div className="rounded-3xl border border-border bg-card p-6 space-y-4">
  <div><h3 className="font-heading font-bold text-sm flex items-center gap-2"><KeyRound className="w-4 h-4 text-primary"/>Security</h3><p className="mt-1 text-xs text-muted-foreground">Protect your purchases with a secure transaction PIN.</p></div>
  {status.locked&&<div className="flex items-start gap-2 p-3 rounded-lg bg-destructive/10 text-destructive text-sm"><Lock className="w-4 h-4 mt-0.5"/>Too many incorrect attempts. Your PIN is temporarily locked.</div>}
  {status.error&&<p className="text-xs text-destructive">{status.error}</p>}
  {!status.hasPin&&view!=='create'&&<Button variant="outline" className="w-full h-11" onClick={()=>setView('create')}><KeyRound className="w-4 h-4 mr-2"/>Create transaction PIN</Button>}
  {!status.hasPin&&view==='create'&&<div className="space-y-3">{fields(form,setForm,[['pin','New PIN (4-6 digits)'],['confirm','Confirm PIN']])}<Button className="w-full h-11" disabled={busy||form.pin.length<4||form.pin!==form.confirm} onClick={()=>call({action:'setup',pin:form.pin},'Transaction PIN created',()=>{setView('idle');setForm({pin:'',confirm:''})})}>{busy?<Loader2 className="w-4 h-4 animate-spin"/>:'Create PIN'}</Button><button className="w-full text-xs text-muted-foreground" onClick={()=>setView('idle')}>Cancel</button></div>}
  {status.hasPin&&<div className="space-y-4">
   <div className="flex items-center justify-between gap-4"><div><Label>Require PIN for purchases</Label><p className="text-xs text-muted-foreground mt-1">Ask for your PIN on purchases.</p></div><Switch checked={!!status.requireForPurchases} disabled={busy} onCheckedChange={v=>call({action:'setRequirePurchases',enabled:v},v?'PIN required for purchases':'PIN requirement disabled')}/></div>
   {view==='idle'&&<div className="space-y-2"><Button variant="outline" className="w-full h-11" onClick={()=>setView('change')}>Change PIN</Button><button className="w-full text-xs text-muted-foreground" onClick={()=>setView('reset')}>Forgot your PIN? Reset it</button></div>}
   {view==='change'&&<div className="space-y-3 border-t pt-4">{fields(changeForm,setChangeForm,[['current','Current PIN'],['next','New PIN'],['confirm','Confirm new PIN']])}<Button className="w-full" disabled={busy||changeForm.current.length<4||changeForm.next.length<4||changeForm.next!==changeForm.confirm} onClick={()=>call({action:'change',currentPin:changeForm.current,newPin:changeForm.next},'PIN changed',()=>{setView('idle');setChangeForm({current:'',next:'',confirm:''})})}>Save new PIN</Button><button className="w-full text-xs" onClick={()=>setView('idle')}>Cancel</button></div>}
   {view==='reset'&&<div className="space-y-3 border-t pt-4"><p className="text-xs text-muted-foreground">Reset your PIN from your logged-in session.</p>{fields(form,setForm,[['pin','New PIN'],['confirm','Confirm PIN']])}<Button className="w-full" disabled={busy||form.pin.length<4||form.pin!==form.confirm} onClick={()=>call({action:'reset',newPin:form.pin},'PIN reset',()=>{setView('idle');setForm({pin:'',confirm:''})})}>Reset PIN</Button><button className="w-full text-xs" onClick={()=>setView('idle')}>Cancel</button></div>}
  </div>}
 </div>;
                                                                                                                                              }
