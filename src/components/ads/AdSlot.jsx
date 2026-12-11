
import {useEffect,useRef,useState} from "react";
import {Link} from "react-router-dom";
import {ExternalLink,Megaphone} from "lucide-react";
import {supabase} from "@/api/supabaseClient";
import {Image} from "@/components/ui/image";
import {getAdSessionId} from "./adSession";
import AdSenseUnit from "./AdSenseUnit";
import NetworkAdUnit from "./NetworkAdUnit";

const THEMES={
 light:{shell:"rounded-2xl border border-border bg-card overflow-hidden",label:"text-[10px] uppercase tracking-widest text-muted-foreground",title:"text-foreground",body:"text-muted-foreground",link:"text-primary",iconBox:"bg-accent text-primary"},
 dark:{shell:"rounded-2xl border border-mk-border bg-mk-card overflow-hidden",label:"text-[10px] uppercase tracking-widest text-slate-500",title:"text-white",body:"text-slate-400",link:"text-mk-blue-soft",iconBox:"bg-mk-blue/15 text-mk-blue-soft"}
};
async function adCall(body){const {data,error}=await supabase.functions.invoke("ad-public",{body});if(error)throw error;return data;}
export default function AdSlot({placement,theme="light",className=""}){
 const [state,setState]=useState({loading:true,ad:null,houseFallback:false});
 const recorded=useRef(false),tokens=THEMES[theme]||THEMES.light;
 useEffect(()=>{let alive=true;recorded.current=false;(async()=>{try{const data=await adCall({action:"serve",placementKey:placement});if(alive)setState({loading:false,ad:data?.ad||null,houseFallback:!!data?.houseFallback});}catch{if(alive)setState({loading:false,ad:null,houseFallback:false});}})();return()=>{alive=false;};},[placement]);
 const ad=state.ad;
 useEffect(()=>{if(!ad||recorded.current)return;recorded.current=true;adCall({action:"impression",placementKey:placement,campaignId:ad.kind==="direct"?ad.campaign?.id:"",providerSlug:ad.kind==="network"?ad.provider?.slug:"direct",source:ad.kind==="direct"?"direct":"network",sessionId:getAdSessionId()}).catch(()=>{});},[ad,placement]);
 const recordClick=()=>{if(ad?.kind==="direct")adCall({action:"click",placementKey:placement,campaignId:ad.campaign?.id,providerSlug:"direct",source:"direct",sessionId:getAdSessionId()}).catch(()=>{});};
 if(state.loading)return null;
 if(!ad){if(!state.houseFallback)return null;return <div className={`${tokens.shell} ${className}`}><div className="flex items-center justify-between gap-3 p-3"><div className="flex min-w-0 items-center gap-2.5"><div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${tokens.iconBox}`}><Megaphone className="h-5 w-5"/></div><div className="min-w-0"><p className={tokens.label}>Advertisement</p><p className={`truncate text-sm font-bold ${tokens.title}`}>Advertise with MoscoPay</p><p className={`truncate text-xs ${tokens.body}`}>Put your business in front of our customers.</p></div></div><Link to="/advertise" className={`shrink-0 rounded-full border border-current px-3 py-1.5 text-xs font-bold ${tokens.link}`}>Advertise</Link></div></div>;}
 if(ad.kind==="network")return <div className={`${tokens.shell} ${className}`}><div className="px-3 pt-2.5"><span className={tokens.label}>Advertisement</span></div><div className="p-2">{ad.provider?.slug==="adsense"?<AdSenseUnit clientId={ad.provider.clientId||ad.provider.publisherId} adUnitId={ad.provider.adUnitId}/>:<NetworkAdUnit provider={ad.provider}/>}</div></div>;
 const c=ad.campaign||{};
 return <div className={`${tokens.shell} ${className}`}><div className="flex items-center justify-between gap-3 px-3 pt-2.5"><span className={tokens.label}>Advertisement</span><span className={`truncate text-[10px] font-semibold uppercase tracking-wide ${tokens.label}`}>Sponsored by {c.advertiserName}</span></div><a href={c.destinationUrl} target="_blank" rel="sponsored noopener noreferrer" onClick={recordClick} className="flex items-stretch gap-3 p-3">{c.imageUrl&&<Image src={c.imageUrl} alt={c.headline||"Advertisement"} className="h-16 w-24 shrink-0 rounded-xl"/>}<div className="min-w-0"><p className={`truncate text-sm font-bold ${tokens.title}`}>{c.headline}</p>{c.description&&<p className={`mt-0.5 line-clamp-2 text-xs ${tokens.body}`}>{c.description}</p>}<span className={`mt-1 inline-flex items-center gap-1 text-[11px] font-semibold ${tokens.link}`}>Visit site <ExternalLink className="h-3 w-3"/></span></div></a></div>;
}
