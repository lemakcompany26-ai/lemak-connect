import {useEffect,useState} from 'react';
import {supabase} from '@/api/supabaseClient';
import {CheckCircle2,Fingerprint,KeyRound,Loader2} from 'lucide-react';
import {Button} from '@/components/ui/button';
import {Input} from '@/components/ui/input';
import {Label} from '@/components/ui/label';
import {platformAuthenticatorAvailable,requestBiometricApproval} from '@/lib/webauthn';

export default function TransactionPinInput({value,onChange,biometricToken,onBiometricToken,onGateChange}){
 const [pinRequired,setPinRequired]=useState(false),[bioRegistered,setBioRegistered]=useState(false),[biometricReady,setBiometricReady]=useState(false),[busy,setBusy]=useState(false),[bioError,setBioError]=useState('');
 useEffect(()=>{
  let active=true;
  Promise.all([
   supabase.functions.invoke('manage-pin',{body:{action:'status'}}),
   supabase.functions.invoke('manage-biometric',{body:{action:'status'}})
  ]).then(async([p,b])=>{
   if(!active)return;
   if(!p.error)setPinRequired(!!p.data?.requireForPurchases);
   if(!b.error&&b.data?.registered){setBioRegistered(true);setBiometricReady(await platformAuthenticatorAvailable());}
  }).catch(()=>{});
  return()=>{active=false};
 },[]);
 const gate=pinRequired||bioRegistered;
 useEffect(()=>{onGateChange?.(gate);},[gate,onGateChange]);
 const unlock=async()=>{
  setBusy(true);setBioError('');
  try{onBiometricToken(await requestBiometricApproval());onChange('');}
  catch(e){setBioError(e.message||'Biometric verification failed');}
  finally{setBusy(false);}
 };
 if(!gate)return null;
 const verified=<div className="flex items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3"><div className="flex items-center gap-2 text-sm font-semibold text-emerald-700"><CheckCircle2 className="w-4 h-4"/>Biometric verified</div><button type="button" className="text-xs" onClick={()=>onBiometricToken('')}>Verify again</button></div>;
 if(biometricToken)return verified;
 return <div className="space-y-2">
  {pinRequired&&<><Label htmlFor="txn-pin">Transaction PIN</Label><div className="relative"><KeyRound className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground"/><Input id="txn-pin" type="password" inputMode="numeric" autoComplete="off" value={value} onChange={e=>onChange(e.target.value.replace(/\D/g,'').slice(0,6))} placeholder="Enter your PIN" className="pl-10 h-12 tracking-[0.3em]"/></div></>}
  {!pinRequired&&!biometricReady&&<><Label htmlFor="txn-pin">Transaction PIN</Label><Input id="txn-pin" type="password" inputMode="numeric" value={value} onChange={e=>onChange(e.target.value.replace(/\D/g,'').slice(0,6))} placeholder="Enter your PIN" className="h-12"/></>}
  {biometricReady&&<Button type="button" variant="outline" className="w-full h-11" disabled={busy} onClick={unlock}>{busy?<Loader2 className="w-4 h-4 mr-2 animate-spin"/>:<Fingerprint className="w-4 h-4 mr-2"/>}Use fingerprint / Face ID</Button>}
  {bioError&&<p className="text-xs text-destructive">{bioError}</p>}
 </div>;
}
