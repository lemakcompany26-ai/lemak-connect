import {useEffect,useState} from 'react';
import {Search,Loader2} from 'lucide-react';
import {supabase} from '@/api/supabaseClient';
import {Input} from '@/components/ui/input';
import {Tabs,TabsList,TabsTrigger} from '@/components/ui/tabs';
import {formatNaira,formatDate,TRANSACTION_STATUS_STYLES} from '@/lib/format';

const FILTERS=['all','successful','pending','failed','refunded'];
export default function AdminTransactions(){
 const [transactions,setTransactions]=useState(null),[filter,setFilter]=useState('all'),[search,setSearch]=useState(''),[error,setError]=useState('');
 useEffect(()=>{let active=true;(async()=>{
  try{
   const {data,error}=await supabase.from('transactions').select('*').order('created_at',{ascending:false}).limit(200);
   if(error)throw error;
   if(active)setTransactions(data||[]);
  }catch(e){if(active){setError(e.message);setTransactions([]);}}
 })();return()=>{active=false};},[]);
 const filtered=(transactions||[]).filter(t=>{
  const status=t.status==='completed'?'successful':t.status;
  const match=filter==='all'||(filter==='pending'?['pending','processing'].includes(status):status===filter);
  const q=search.toLowerCase();
  return match&&(!q||[t.transaction_id,t.recipient,t.service,t.service_type,t.user_id].some(v=>String(v||'').toLowerCase().includes(q)));
 });
 return <div className="space-y-6">
  <div className="flex flex-col sm:flex-row sm:items-center gap-3">
   <div><h1 className="font-heading text-2xl font-extrabold">Transactions</h1><p className="text-sm text-muted-foreground mt-1">Platform-wide transaction log.</p></div>
   <div className="relative sm:ml-auto sm:w-72"><Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground"/><Input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search reference, phone, service…" className="pl-10"/></div>
  </div>
  <Tabs value={filter} onValueChange={setFilter}><TabsList>{FILTERS.map(f=><TabsTrigger key={f} value={f} className="capitalize text-xs">{f}</TabsTrigger>)}</TabsList></Tabs>
  <div className="rounded-2xl border border-border bg-card overflow-hidden">
   {transactions===null&&<div className="p-10 flex justify-center"><Loader2 className="w-5 h-5 animate-spin text-primary"/></div>}
   {error&&<p className="p-4 text-sm text-destructive">{error}</p>}
   {transactions!==null&&<div className="overflow-x-auto"><table className="w-full text-sm">
    <thead><tr className="border-b bg-muted/50 text-xs text-muted-foreground">{['Reference','Service','Recipient','Amount','Fee','Status','Date'].map(x=><th key={x} className="text-left font-semibold px-4 py-3">{x}</th>)}</tr></thead>
    <tbody className="divide-y divide-border">{filtered.map(t=>{
     const status=t.status==='completed'?'successful':t.status;
     return <tr key={t.id} className="hover:bg-muted/30">
      <td className="px-4 py-3 font-mono text-xs text-primary font-semibold">{t.transaction_id||'—'}</td>
      <td className="px-4 py-3 capitalize">{(t.service||t.service_type||t.type||'').replaceAll('_',' ')}</td>
      <td className="px-4 py-3">{t.recipient||'—'}</td>
      <td className="px-4 py-3 font-bold">{formatNaira(t.amount||0)}</td>
      <td className="px-4 py-3 text-muted-foreground">{formatNaira(t.fee||0)}</td>
      <td className="px-4 py-3"><span className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full border ${TRANSACTION_STATUS_STYLES[status]||''}`}>{status}</span></td>
      <td className="px-4 py-3 text-xs text-muted-foreground">{formatDate(t.created_at)}</td>
     </tr>;
    })}{filtered.length===0&&<tr><td colSpan="7" className="px-4 py-10 text-center text-muted-foreground">No transactions found.</td></tr>}</tbody>
   </table></div>}
  </div>
 </div>;
}
