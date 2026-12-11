
import {useEffect,useState} from "react";
import {Outlet,useNavigate,NavLink} from "react-router-dom";
import {LayoutDashboard,Users,ReceiptText,BadgePercent,Ticket,Store,Settings,Activity,ShieldCheck,Phone,Calculator,BriefcaseBusiness,Megaphone} from "lucide-react";
import {supabase} from "@/api/supabaseClient";
import {useAuth} from "@/lib/AuthContext";
import Logo from "@/components/Logo";
import {cn} from "@/lib/utils";

const STAFF=["admin","super_admin","moderator"];
const NAV=[
 {to:"/admin",label:"Overview",icon:LayoutDashboard},
 {to:"/admin/users",label:"Users",icon:Users},
 {to:"/admin/transactions",label:"Transactions",icon:ReceiptText},
 {to:"/admin/pricing",label:"Pricing & Fees",icon:BadgePercent},
 {to:"/admin/promos",label:"Promo Codes",icon:Ticket},
 {to:"/admin/marketplace",label:"Marketplace",icon:Store},
 {to:"/admin/virtual-numbers",label:"Virtual Numbers",icon:Phone},
 {to:"/admin/expert-product-management",label:"Lemak Expert Product",icon:BriefcaseBusiness},
 {to:"/admin/profit-calculator",label:"Profit Calculator",icon:Calculator},
 {to:"/admin/ads",label:"Advertisement Management",icon:Megaphone},
 {to:"/admin/settings",label:"Settings",icon:Settings},
 {to:"/admin/system-health",label:"System Health",icon:Activity}
];
export default function AdminShell(){
 const navigate=useNavigate(),{logout,user,isLoadingAuth}=useAuth();
 const [checking,setChecking]=useState(true),[authorized,setAuthorized]=useState(false),[role,setRole]=useState("");
 useEffect(()=>{let active=true;(async()=>{try{if(isLoadingAuth)return;if(!user){navigate("/login",{replace:true});return;}const {data,error}=await supabase.from("user_roles").select("role").eq("user_id",user.id).maybeSingle();if(error)throw error;const r=data?.role||"";if(!active)return;if(STAFF.includes(r)){setRole(r);setAuthorized(true);}else navigate("/app",{replace:true});}catch(e){console.error("Admin role check failed:",e);if(active)navigate("/app",{replace:true});}finally{if(active)setChecking(false);}})();return()=>{active=false;};},[navigate,user,isLoadingAuth]);
 if(checking||isLoadingAuth||!authorized)return <div className="fixed inset-0 flex items-center justify-center bg-background"><div className="h-8 w-8 animate-spin rounded-full border-4 border-primary/20 border-t-primary"/></div>;
 return <div className="min-h-screen bg-background"><aside className="fixed inset-y-0 left-0 z-40 hidden w-64 flex-col bg-secondary lg:flex"><div className="border-b border-white/10 px-5 py-5"><Logo light/></div><div className="border-b border-white/10 px-5 py-3"><div className="flex items-center gap-2 text-xs font-semibold text-white/70"><ShieldCheck className="h-4 w-4 text-blue-300"/>Admin Panel</div><div className="mt-1 text-[11px] capitalize text-white/40">{role.replace("_"," ")}</div></div><nav className="scrollbar-thin flex-1 space-y-1 overflow-y-auto p-3">{NAV.map(item=><NavLink key={item.to} to={item.to} end={item.to==="/admin"} className={({isActive})=>cn("flex h-11 items-center gap-3 rounded-xl px-3.5 text-sm transition-colors",isActive?"bg-primary font-semibold text-white shadow-md shadow-primary/30":"text-white/75 hover:bg-white/10")}><item.icon className="h-5 w-5 shrink-0"/><span>{item.label}</span></NavLink>)}</nav><div className="border-t border-white/10 p-3"><button onClick={()=>logout()} className="flex h-11 w-full items-center gap-3 rounded-xl px-3.5 text-sm text-white/80 hover:bg-white/10">Sign out</button></div></aside><div className="lg:pl-64"><div className="safe-top flex gap-2 overflow-x-auto border-b border-border px-4 py-3 lg:hidden">{NAV.map(item=><NavLink key={item.to} to={item.to} end={item.to==="/admin"} className={({isActive})=>cn("shrink-0 rounded-full px-3 py-2 text-xs font-semibold",isActive?"bg-primary text-white":"bg-muted text-muted-foreground")}>{item.label}</NavLink>)}</div><main className="safe-inline mx-auto max-w-6xl px-4 py-6"><Outlet/></main></div></div>;
}
