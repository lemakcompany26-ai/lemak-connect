import{useEffect,useState}from"react";
import{Link}from"react-router-dom";
import{Users,ReceiptText,TrendingUp,Wallet,Store,Loader2}from"lucide-react";
import{supabase}from"@/api/supabaseClient";
import{Card,CardContent}from"@/components/ui/card";
import{formatNaira,formatDate,TRANSACTION_STATUS_STYLES}from"@/lib/format";
export default function AdminDashboard(){
 const[data,setData]=useState(null),[error,setError]=useState("");
 useEffect(()=>{let live=true;(async()=>{try{
  const{data:d,error:e}=await supabase.functions.invoke("admin-overview",{method:"GET"});
  if(e)throw e;if(!d)throw Error("No dashboard data returned");if(live)setData(d);
 }catch(e){if(live)setError(e.message||"Could not load admin overview");}})();return()=>{live=false};},[]);
 if(error)return <div className="p-4 rounded-xl bg-destructive/10 text-destructive text-sm">{error}</div>;
 if(!data)return <div className="py-20 flex justify-center"><Loader2 className="w-6 h-6 animate-spin text-primary"/></div>;
 const t=data.totals||{},stats=[
  {label:"Total Users",value:t.users??0,sub:"Registered accounts",icon:Users},
  {label:"Transactions",value:t.transactions??0,sub:`${t.successful??0} successful · ${t.pending??0} pending`,icon:ReceiptText},
  {label:"Transaction Volume",value:formatNaira(t.transactionAmount||0),sub:`${formatNaira(t.fees||0)} in fees`,icon:TrendingUp},
  {label:"Wallet Funding",value:formatNaira(t.walletFunded||0),sub:"Successful payments",icon:Wallet},
  {label:"Marketplace Sellers",value:t.approvedSellers??0,sub:`${t.pendingSellers??0} pending review`,icon:Store}
 ];
 return <div className="space-y-6">
  <div><h1 className="font-heading text-2xl font-extrabold">MoscoPay Admin Overview</h1><p className="text-sm text-muted-foreground mt-1">Platform activity at a glance.</p></div>
  <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">{stats.map(s=><Card key={s.label}><CardContent className="p-5"><div className="w-9 h-9 rounded-xl bg-primary/10 flex items-center justify-center text-primary"><s.icon className="w-4 h-4"/></div><div className="mt-3 text-xl font-heading font-extrabold">{s.value}</div><div className="text-xs text-muted-foreground mt-0.5">{s.label}</div><div className="text-[11px] text-muted-foreground/70 mt-1">{s.sub}</div></CardContent></Card>)}</div>
  <div className="grid lg:grid-cols-2 gap-6">
   <Card><CardContent className="p-5"><div className="flex justify-between mb-4"><h3 className="font-heading font-bold text-sm">Recent Transactions</h3><Link to="/admin/transactions" className="text-xs font-semibold text-primary">View all</Link></div><div className="space-y-3">{(data.recentTransactions||[]).length===0&&<p className="text-sm text-muted-foreground py-4">No transactions yet.</p>}{(data.recentTransactions||[]).map((tx,i)=><div key={tx.transaction_id||i} className="flex justify-between gap-3 text-sm"><div className="min-w-0"><div className="font-semibold truncate capitalize">{(tx.service_type||"transaction").replaceAll("_"," ")} · {tx.recipient||"—"}</div><div className="text-xs text-muted-foreground">{tx.transaction_id||"—"} · {formatDate(tx.created_at)}</div></div><div className="text-right shrink-0"><div className="font-bold">{formatNaira(tx.amount||0)}</div><span className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full border ${TRANSACTION_STATUS_STYLES[tx.status]||""}`}>{tx.status}</span></div></div>)}</div></CardContent></Card>
   <Card><CardContent className="p-5"><div className="flex justify-between mb-4"><h3 className="font-heading font-bold text-sm">Newest Users</h3><Link to="/admin/users" className="text-xs font-semibold text-primary">Manage users</Link></div><div className="space-y-3">{(data.recentUsers||[]).length===0&&<p className="text-sm text-muted-foreground py-4">No users yet.</p>}{(data.recentUsers||[]).map((u,i)=><div key={u.user_id||i} className="flex justify-between gap-3 text-sm"><div className="min-w-0"><div className="font-semibold truncate">{u.full_name||"User"} <span className="text-muted-foreground font-normal">@{u.username||"—"}</span></div><div className="text-xs text-muted-foreground truncate">{u.email||u.user_id}</div></div><span className="text-[10px] text-muted-foreground">{formatDate(u.created_at)}</span></div>)}</div></CardContent></Card>
  </div>
 </div>;
   }
