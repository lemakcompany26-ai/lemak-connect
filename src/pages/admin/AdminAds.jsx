
import {useCallback,useEffect,useState} from "react";
import {Megaphone,RefreshCw,Loader2} from "lucide-react";
import {supabase} from "@/api/supabaseClient";
import {Button} from "@/components/ui/button";
import {Tabs,TabsContent,TabsList,TabsTrigger} from "@/components/ui/tabs";
import AdsOverview from "@/components/admin/ads/AdsOverview";
import ProvidersPanel from "@/components/admin/ads/ProvidersPanel";
import PlacementsPanel from "@/components/admin/ads/PlacementsPanel";
import CampaignsPanel from "@/components/admin/ads/CampaignsPanel";
import RevenuePanel from "@/components/admin/ads/RevenuePanel";

export default function AdminAds(){
 const [tab,setTab]=useState("overview"),[overview,setOverview]=useState(null),[loading,setLoading]=useState(true),[error,setError]=useState("");
 const load=useCallback(async()=>{setLoading(true);setError("");try{const {data,error}=await supabase.functions.invoke("ad-admin",{body:{action:"overview"}});if(error)throw error;if(!data?.ok)throw Error(data?.error||"Unable to load advertising overview");setOverview(data)}catch(e){setError(e.message||"Advertising overview failed")}finally{setLoading(false)}},[]);
 useEffect(()=>{load()},[load]);
 return <div className="space-y-6">
  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"><div><h1 className="text-2xl font-extrabold flex items-center gap-2"><Megaphone className="w-6 h-6 text-primary"/>Advertisement Management</h1><p className="text-sm text-muted-foreground">MoscoPay advertising overview and campaign administration.</p></div><Button variant="outline" onClick={load} disabled={loading}><RefreshCw className={"w-4 h-4 mr-2 "+(loading?"animate-spin":"")}/>Refresh</Button></div>
  {error&&<p className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</p>}
  <Tabs value={tab} onValueChange={setTab}>
   <TabsList className="h-auto flex-wrap"><TabsTrigger value="overview">Overview</TabsTrigger><TabsTrigger value="providers">Providers</TabsTrigger><TabsTrigger value="placements">Placements</TabsTrigger><TabsTrigger value="campaigns">Campaigns</TabsTrigger><TabsTrigger value="revenue">Revenue</TabsTrigger></TabsList>
   <TabsContent value="overview" className="mt-5">{loading&&!overview?<div className="p-10 flex justify-center"><Loader2 className="animate-spin"/></div>:<AdsOverview data={overview} loading={loading} onOpenCampaigns={()=>setTab("campaigns")}/>}</TabsContent>
   <TabsContent value="providers" className="mt-5"><ProvidersPanel onChanged={load}/></TabsContent>
   <TabsContent value="placements" className="mt-5"><PlacementsPanel onChanged={load}/></TabsContent>
   <TabsContent value="campaigns" className="mt-5"><CampaignsPanel onChanged={load}/></TabsContent>
   <TabsContent value="revenue" className="mt-5"><RevenuePanel/></TabsContent>
  </Tabs>
 </div>;
}
