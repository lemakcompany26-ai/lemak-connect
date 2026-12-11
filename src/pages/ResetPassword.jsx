
import React,{useEffect,useState} from "react";
import {Link,useNavigate} from "react-router-dom";
import {supabase} from "@/api/supabaseClient";
import {Lock,ShieldCheck,Loader2,CheckCircle} from "lucide-react";

export default function ResetPassword(){
 const navigate=useNavigate();
 const [password,setPassword]=useState("");
 const [confirm,setConfirm]=useState("");
 const [ready,setReady]=useState(false);
 const [checking,setChecking]=useState(true);
 const [loading,setLoading]=useState(false);
 const [error,setError]=useState("");
 const [success,setSuccess]=useState(false);

 useEffect(()=>{
  let active=true;

  const checkSession=async()=>{
   try{
    const {data,error}=await supabase.auth.getSession();
    if(error)throw error;
    if(!active)return;

    const verified=sessionStorage.getItem("moscopay_recovery_verified")==="true";
    if(data.session&&verified){
     setReady(true);
    }else{
     setReady(false);
     setError("Your recovery session is missing or expired. Request a new recovery code.");
    }
   }catch(err){
    if(active)setError(err.message||"Unable to verify recovery session.");
   }finally{
    if(active)setChecking(false);
   }
  };

  checkSession();

  const {data:{subscription}}=supabase.auth.onAuthStateChange((event,session)=>{
   if(!active)return;
   if(event==="PASSWORD_RECOVERY"&&session){
    sessionStorage.setItem("moscopay_recovery_verified","true");
    setReady(true);
    setError("");
    setChecking(false);
   }
  });

  return()=>{
   active=false;
   subscription.unsubscribe();
  };
 },[]);

 const submit=async e=>{
  e.preventDefault();
  setError("");

  if(password.length<8)return setError("Password must contain at least 8 characters.");
  if(password!==confirm)return setError("Passwords do not match.");

  setLoading(true);
  try{
   const {data:sessionData,error:sessionError}=await supabase.auth.getSession();
   if(sessionError)throw sessionError;
   if(!sessionData.session)throw new Error("Your recovery session expired. Request another code.");

   const {error}=await supabase.auth.updateUser({password});
   if(error)throw error;

   setSuccess(true);
   sessionStorage.removeItem("moscopay_recovery_verified");

   await supabase.auth.signOut();

   setTimeout(()=>navigate("/login",{replace:true}),1800);
  }catch(err){
   setError(err.message||"Password update failed.");
  }finally{
   setLoading(false);
  }
 };

 return(
  <main className="min-h-screen bg-[#07152e] text-white flex items-center justify-center p-5">
   <section className="w-full max-w-md rounded-2xl border border-blue-900 bg-[#0d2040] p-7 shadow-2xl">
    <div className="text-center mb-7">
     <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-600 text-2xl font-black">M</div>
     <h1 className="text-2xl font-bold">Create new password</h1>
     <p className="mt-2 text-sm text-blue-200">Choose a secure password for your MoscoPay account.</p>
    </div>

    {error&&<div role="alert" className="mb-4 rounded-lg bg-red-500/10 p-3 text-sm text-red-200">{error}</div>}

    {success?(
     <div className="rounded-xl border border-green-500/30 bg-green-500/10 p-5 text-center text-green-300">
      <CheckCircle className="mx-auto mb-3 h-9 w-9"/>
      <p className="font-semibold">Password updated successfully!</p>
      <p className="mt-2 text-sm">Taking you to login...</p>
     </div>
    ):checking?(
     <p className="flex justify-center items-center gap-2 text-sm text-blue-200">
      <Loader2 className="h-4 w-4 animate-spin"/>Checking recovery session...
     </p>
    ):ready?(
     <form onSubmit={submit} className="space-y-4">
      <div>
       <label className="mb-2 block text-sm text-blue-100">New password</label>
       <div className="relative">
        <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-blue-300"/>
        <input type="password" required minLength={8} autoComplete="new-password" value={password} onChange={e=>setPassword(e.target.value)} placeholder="At least 8 characters" className="w-full rounded-lg border border-blue-800 bg-[#07152e] p-3 pl-10 text-white outline-none focus:border-blue-400"/>
       </div>
      </div>

      <div>
       <label className="mb-2 block text-sm text-blue-100">Confirm new password</label>
       <div className="relative">
        <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-blue-300"/>
        <input type="password" required minLength={8} autoComplete="new-password" value={confirm} onChange={e=>setConfirm(e.target.value)} placeholder="Enter password again" className="w-full rounded-lg border border-blue-800 bg-[#07152e] p-3 pl-10 text-white outline-none focus:border-blue-400"/>
       </div>
      </div>

      <button type="submit" disabled={loading} className="w-full rounded-lg bg-blue-600 p-3 font-semibold hover:bg-blue-500 disabled:opacity-60">
       {loading?<><Loader2 className="inline h-4 w-4 mr-2 animate-spin"/>Updating...</>:"Update password"}
      </button>
     </form>
    ):(
     <div className="text-center text-sm text-blue-200">
      <p>Your recovery session is not active.</p>
      <Link to="/forgot-password" className="mt-3 inline-block font-semibold text-blue-300 hover:text-white">Request another code</Link>
     </div>
    )}

    <p className="mt-6 flex justify-center items-center gap-2 text-xs text-blue-400">
     <ShieldCheck className="h-4 w-4"/>MoscoPay secure account recovery
    </p>
    <p className="mt-4 text-center text-sm text-blue-200">
     <Link to="/login" className="text-blue-300 hover:text-white">Back to login</Link>
    </p>
   </section>
  </main>
 );
}
