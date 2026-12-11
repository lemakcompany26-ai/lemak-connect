
import {useCallback,useEffect,useState} from "react";
import {Loader2} from "lucide-react";
import {supabase} from "@/api/supabaseClient";
import ProfitSummary from "@/components/admin/profit/ProfitSummary";
import ProfitCalculatorForm from "@/components/admin/profit/ProfitCalculatorForm";
import RealTransactionProfit from "@/components/admin/profit/RealTransactionProfit";

export default function AdminProfitCalculator(){
 const [summary,setSummary]=useState(null),[rules,setRules]=useState([]),[txs,setTxs]=useState(null),[error,setError]=useState("");
 const invoke=async action=>{const {data,error}=await supabase.functions.invoke("admin-profit",{body:{action}});if(error)throw error;if(data?.ok===false)throw Error(data.error||"Admin profit request failed");return data};
 const loadSummary=useCallback(async()=>{try{const d=await invoke("summary");setSummary(d.summary||null);setError("")}catch(e){setError(e.message)}},[]);
 useEffect(()=>{loadSummary();invoke("rules").then(d=>setRules(d.rules||[])).catch(e=>setError(e.message));invoke("transactions").then(d=>setTxs(d.transactions||[])).catch(e=>{setTxs([]);setError(e.message)})},[loadSummary]);
 return <div className="space-y-6">
  <div><h1 className="text-2xl font-extrabold">Profit Calculator & Analytics</h1><p className="text-sm text-muted-foreground mt-1">Pricing rules and real transaction profit from Supabase.</p></div>
  {error&&<p className="p-3 rounded-xl bg-red-50 text-red-700 text-sm">{error}</p>}
  <ProfitSummary summary={summary} loading={summary===null} onRefresh={loadSummary}/>
  <ProfitCalculatorForm rules={rules}/>
  {txs===null?<div className="py-10 flex justify-center"><Loader2 className="w-5 h-5 animate-spin"/></div>:<RealTransactionProfit transactions={txs}/>}
 </div>;
}
