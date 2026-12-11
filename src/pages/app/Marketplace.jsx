import {useEffect,useState} from "react";
import {useNavigate} from "react-router-dom";
import {Store,Loader2} from "lucide-react";
import {supabase} from "@/api/supabaseClient";
import {Tabs,TabsContent,TabsList,TabsTrigger} from "@/components/ui/tabs";
import {useToast} from "@/components/ui/use-toast";
import {useApp} from "@/lib/AppContext";
import ListingCard from "@/components/marketplace/ListingCard";
import ListingFilters from "@/components/marketplace/ListingFilters";
import DemoListings from "@/components/marketplace/DemoListings";
import DeliverDialog from "@/components/marketplace/DeliverDialog";
import ReportProblemDialog from "@/components/marketplace/ReportProblemDialog";
import PayoutSettingsCard from "@/components/marketplace/PayoutSettingsCard";
import PurchaseDialog from "@/components/marketplace/PurchaseDialog";
import {DEFAULT_PLATFORMS} from "@/components/marketplace/platforms";
import SellerStatusCard from "@/components/marketplace/SellerStatusCard";
import SellerApplicationForm from "@/components/marketplace/SellerApplicationForm";
import OrderCard from "@/components/marketplace/OrderCard";
import OrderChatDialog from "@/components/marketplace/OrderChatDialog";
import {formatNaira} from "@/lib/format";
import {firePurchaseConversion} from "@/lib/ads";
import AdSlot from "@/components/ads/AdSlot";

const EMPTY={search:"",platform:"",accountKind:"",monetised:"",minFollowers:"",maxFollowers:"",minPrice:"",maxPrice:"",sort:""};
const DEFAULT_SELL_FORM_URL="https://docs.google.com/forms/d/e/1FAIpQLScImMvathwSUGku7WKY_R4E9eo2Ps9k23Fs8qWpU0GmneNAIQ/viewform?usp=headers";
const mapListing=l=>({...l,accountKind:l.account_kind,followersCount:l.followers_count,listingId:l.listing_code,deliveryTime:l.delivery_time,verificationStatus:l.verification_status,sellerName:l.seller?.fullName||l.seller_name});
const mapOrder=o=>({...o,transactionId:o.transaction_id,listingTitle:o.listing_title,buyerUserId:o.buyer_user_id,sellerUserId:o.seller_user_id,created_date:o.created_at});

export default function Marketplace(){
 const {profile,wallet,refresh}=useApp(),{toast}=useToast(),navigate=useNavigate();
 const [listings,setListings]=useState(null),[applications,setApplications]=useState(null),[orders,setOrders]=useState(null),[settings,setSettings]=useState({});
 const [tab,setTab]=useState("browse"),[buying,setBuying]=useState(null),[chatOrder,setChatOrder]=useState(null),[delivering,setDelivering]=useState(null),[reporting,setReporting]=useState(null),[filters,setFilters]=useState(EMPTY),[busy,setBusy]=useState(false),[userId,setUserId]=useState(null);

 const load=async()=>{
  try{
   const {data:auth}=await supabase.auth.getUser();const uid=auth?.user?.id;setUserId(uid||null);
   const {data:pub,error:pe}=await supabase.functions.invoke("get-public-marketplace",{body:{}});
   if(pe)throw pe;setListings((pub?.listings||[]).map(mapListing));
   if(!uid){setApplications([]);setOrders([]);return}
   const [s,o,st]=await Promise.all([
    supabase.from("marketplace_sellers").select("*").eq("user_id",uid).order("created_at",{ascending:false}),
    supabase.from("marketplace_orders").select("*").or(`buyer_user_id.eq.${uid},seller_user_id.eq.${uid}`).order("created_at",{ascending:false}),
    supabase.from("admin_settings").select("key,value").in("key",["google_sell_form_url","marketplace_platforms"])
   ]);
   if(s.error)throw s.error;if(o.error)throw o.error;
   setApplications((s.data||[]).map(x=>({...x,userId:x.user_id})));
   setOrders((o.data||[]).map(mapOrder));
   if(!st.error)setSettings(Object.fromEntries((st.data||[]).map(x=>[x.key,x.value])));
  }catch(e){setListings(p=>p===null?[]:p);setApplications(p=>p===null?[]:p);setOrders(p=>p===null?[]:p);toast({title:"Marketplace could not refresh",description:e.message,variant:"destructive"})}
 };
 useEffect(()=>{load()},[]);
 const myApplications=(applications||[]),myBuyingOrders=(orders||[]).filter(o=>o.buyerUserId===userId),mySellingOrders=(orders||[]).filter(o=>o.sellerUserId===userId&&o.buyerUserId!==userId);
 const approvedSeller=myApplications.find(a=>a.status==="approved"),sellUrl=settings.google_sell_form_url||DEFAULT_SELL_FORM_URL;
 const adminPlatforms=String(settings.marketplace_platforms||"").split(",").map(s=>s.trim()).filter(Boolean),filterPlatforms=adminPlatforms.length?adminPlatforms:DEFAULT_PLATFORMS;
 const f=filters;let visible=listings||[];const q=f.search.trim().toLowerCase();
 if(q)visible=visible.filter(l=>[l.title,l.platform,l.niche,l.sellerName,l.listingId,l.category].some(v=>String(v||"").toLowerCase().includes(q)));
 if(f.platform)visible=visible.filter(l=>l.platform===f.platform);
 if(f.accountKind)visible=visible.filter(l=>l.accountKind===f.accountKind);
 if(f.monetised)visible=visible.filter(l=>(l.monetised===true)===(f.monetised==="yes"));
 if(f.minFollowers)visible=visible.filter(l=>(l.followersCount||0)>=Number(f.minFollowers));
 if(f.maxFollowers)visible=visible.filter(l=>(l.followersCount||0)<=Number(f.maxFollowers));
 if(f.minPrice)visible=visible.filter(l=>(l.price||0)>=Number(f.minPrice));
 if(f.maxPrice)visible=visible.filter(l=>(l.price||0)<=Number(f.maxPrice));
 if(f.sort==="price_asc")visible=[...visible].sort((a,b)=>a.price-b.price);
 else if(f.sort==="price_desc")visible=[...visible].sort((a,b)=>b.price-a.price);
 else if(f.sort==="followers_desc")visible=[...visible].sort((a,b)=>(b.followersCount||0)-(a.followersCount||0));

 const purchase=async()=>{
  if(!buying||busy)return;setBusy(true);
  try{const {data,error}=await supabase.functions.invoke("marketplace-order",{body:{action:"purchase",listingId:buying.id}});
   if(error)throw error;if(data?.error)throw Error(data.error);
   firePurchaseConversion({value:buying.price,transactionId:data.transactionId||data.transaction_id});
   toast({title:"Order placed",description:"Your payment is held in escrow until delivery is confirmed."});setBuying(null);await load();await refresh();
  }catch(e){toast({title:"Purchase failed",description:e.message,variant:"destructive"})}finally{setBusy(false)}
 };
 const orderAction=async(action,order)=>{
  if(action==="deliver"){setDelivering(order);return}if(action==="report_problem"){setReporting(order);return}
  setBusy(true);try{const {data,error}=await supabase.functions.invoke("marketplace-order",{body:{action,orderId:order.id}});if(error)throw error;if(data?.error)throw Error(data.error);
   toast({title:action==="confirm"?"Account confirmed":action==="start_test"?"Testing started":"Action completed"});await load();await refresh();
  }catch(e){toast({title:"Action failed",description:e.message,variant:"destructive"})}finally{setBusy(false)}
 };
 const reportProblem=async(reason,details)=>{
  if(!reporting)return;setBusy(true);try{const {data,error}=await supabase.functions.invoke("marketplace-order",{body:{action:"report_problem",orderId:reporting.id,reason,details}});if(error)throw error;if(data?.error)throw Error(data.error);toast({title:"Problem reported",description:"A dispute was opened."});setReporting(null);await load()}catch(e){toast({title:"Could not report problem",description:e.message,variant:"destructive"})}finally{setBusy(false)}
 };
 const savePayout=async values=>{
  setBusy(true);try{const {data,error}=await supabase.functions.invoke("marketplace-order",{body:{action:"save_payout_settings",...values}});if(error)throw error;if(data?.error)throw Error(data.error);toast({title:"Payout settings saved"});await load()}catch(e){toast({title:"Could not save payout settings",description:e.message,variant:"destructive"})}finally{setBusy(false)}
 };
 const deliverListing=async accountUrl=>{
  if(!delivering)return;setBusy(true);try{const {data,error}=await supabase.functions.invoke("marketplace-order",{body:{action:"deliver",orderId:delivering.id,accountUrl}});if(error)throw error;if(data?.error)throw Error(data.error);toast({title:"Delivery submitted"});setDelivering(null);await load()}catch(e){toast({title:"Delivery failed",description:e.message,variant:"destructive"})}finally{setBusy(false)}
 };

 return <div className="rounded-3xl bg-mk-bg border border-mk-border p-4 sm:p-6 space-y-6">
  <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3"><div><h1 className="font-heading text-2xl font-extrabold text-white flex items-center gap-2.5"><Store className="w-6 h-6 text-mk-blue"/>Marketplace</h1><p className="text-sm text-slate-400 mt-1">Buy and sell trusted digital services. Fast · Secure · Reliable.</p></div>{wallet&&<div className="text-xs text-slate-400">Wallet balance: <span className="font-bold text-white">{formatNaira(wallet.balance)}</span></div>}</div>
  <AdSlot placement="marketplace_sponsored" theme="dark"/>
  <Tabs value={tab} onValueChange={setTab}><TabsList className="bg-mk-card2 border border-mk-border h-auto flex-wrap"><TabsTrigger value="browse">Browse</TabsTrigger><TabsTrigger value="sell">Sell</TabsTrigger><TabsTrigger value="submissions">My Submissions</TabsTrigger><TabsTrigger value="orders">My Orders</TabsTrigger></TabsList>
   <TabsContent value="browse" className="mt-5 space-y-5"><ListingFilters value={filters} onChange={setFilters} platforms={filterPlatforms}/>
    {listings===null&&<div className="py-16 flex justify-center"><Loader2 className="w-5 h-5 animate-spin text-mk-blue"/></div>}
    {listings?.length===0&&<div className="space-y-5"><div className="py-10 text-center border border-dashed border-mk-border rounded-2xl"><Store className="w-10 h-10 text-slate-600 mx-auto"/><p className="mt-3 text-sm text-slate-400">No approved listings available yet.</p></div><DemoListings/></div>}
    {listings?.length>0&&<><div className="flex items-center justify-between text-xs text-slate-500"><span>{visible.length} listings · approved sellers only</span><button className="text-mk-blue-soft" onClick={()=>setFilters(EMPTY)}>Clear filters</button></div>{visible.length===0?<p className="py-12 text-center text-sm text-slate-400">No listings match your filters.</p>:<div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">{visible.map(l=><ListingCard key={l.id} listing={l} onBuy={setBuying} onView={x=>navigate(`/app/marketplace/listing/${x.id}`)}/>)}</div>}</>}
   </TabsContent>
   <TabsContent value="sell" className="mt-5 space-y-5">{approvedSeller&&<div className="max-w-2xl mx-auto"><PayoutSettingsCard seller={approvedSeller} busy={busy} onSave={savePayout}/></div>}<SellerApplicationForm profile={profile} sellUrl={sellUrl} onSubmitted={()=>{load();setTab("submissions")}}/></TabsContent>
   <TabsContent value="submissions" className="mt-5 space-y-3">{applications===null&&<Loader2 className="animate-spin"/>}{applications?.length===0&&<p className="py-14 text-center text-sm text-slate-400">You haven't submitted a seller application yet.</p>}{myApplications.map(a=><SellerStatusCard key={a.id} application={a}/>)}</TabsContent>
   <TabsContent value="orders" className="mt-5 space-y-6"><div className="space-y-3"><h3 className="text-sm font-bold text-white uppercase">Buying</h3>{myBuyingOrders.length===0&&<p className="text-xs text-slate-500">No purchase orders yet.</p>}{myBuyingOrders.map(o=><OrderCard key={o.id} order={o} mode="buying" busy={busy} onAction={orderAction} onChat={setChatOrder}/>)}</div><div className="space-y-3"><h3 className="text-sm font-bold text-white uppercase">Selling</h3>{mySellingOrders.length===0&&<p className="text-xs text-slate-500">No sale orders yet.</p>}{mySellingOrders.map(o=><OrderCard key={o.id} order={o} mode="selling" busy={busy} onAction={orderAction} onChat={setChatOrder}/>)}</div></TabsContent>
  </Tabs>
  <PurchaseDialog listing={buying} busy={busy} onClose={()=>setBuying(null)} onConfirm={purchase}/>
  <DeliverDialog order={delivering} busy={!!delivering&&busy} onClose={()=>setDelivering(null)} onConfirm={deliverListing}/>
  <ReportProblemDialog order={reporting} busy={!!reporting&&busy} onClose={()=>setReporting(null)} onConfirm={reportProblem}/>
  <OrderChatDialog order={chatOrder} onClose={()=>setChatOrder(null)}/>
 </div>
                                                }
