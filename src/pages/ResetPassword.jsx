import React,{useEffect,useState} from "react";
import {Link,useNavigate} from "react-router-dom";
import {supabase} from "@/api/supabaseClient";

export default function ResetPassword(){
  const navigate=useNavigate();
  const [password,setPassword]=useState("");
  const [confirm,setConfirm]=useState("");
  const [ready,setReady]=useState(false);
  const [loading,setLoading]=useState(false);
  const [error,setError]=useState("");
  const [success,setSuccess]=useState(false);

  useEffect(()=>{
    let active=true;
    supabase.auth.getSession().then(({data,error})=>{
      if(!active)return;
      if(error)setError(error.message);
      setReady(!!data.session);
      if(!data.session)setError("This reset link is invalid or expired. Request a new one.");
    });
    const {data:{subscription}}=supabase.auth.onAuthStateChange(event=>{
      if(event==="PASSWORD_RECOVERY"&&active){
        setReady(true);
        setError("");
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
      const {error}=await supabase.auth.updateUser({password});
      if(error)throw error;
      setSuccess(true);
      await supabase.auth.signOut();
      setTimeout(()=>navigate("/login",{replace:true}),1800);
    }catch(err){
      setError(err.message||"Password update failed.");
    }finally{
      setLoading(false);
    }
  };

  return <main className="min-h-screen bg-[#07152e] text-white flex items-center justify-center p-5">
    <section className="w-full max-w-md rounded-2xl border border-blue-900 bg-[#0d2040] p-7 shadow-2xl">
      <div className="text-center mb-7">
        <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-600 text-2xl font-black">M</div>
        <h1 className="text-2xl font-bold">Create new password</h1>
        <p className="mt-2 text-sm text-blue-200">Choose a secure password for your MoscoPay account.</p>
      </div>

      {error&&<div role="alert" className="mb-4 rounded-lg bg-red-500/10 p-3 text-sm text-red-200">{error}</div>}
      {success?(
        <div className="rounded-lg bg-green-500/10 p-4 text-center text-green-300">
          Password updated successfully. Redirecting to login...
        </div>
      ):ready?(
        <form onSubmit={submit} className="space-y-4">
          <input type="password" required minLength={8} autoComplete="new-password" value={password} onChange={e=>setPassword(e.target.value)} placeholder="New password" className="w-full rounded-lg border border-blue-800 bg-[#07152e] p-3 text-white outline-none focus:border-blue-400"/>
          <input type="password" required minLength={8} autoComplete="new-password" value={confirm} onChange={e=>setConfirm(e.target.value)} placeholder="Confirm new password" className="w-full rounded-lg border border-blue-800 bg-[#07152e] p-3 text-white outline-none focus:border-blue-400"/>
          <button disabled={loading} className="w-full rounded-lg bg-blue-600 p-3 font-semibold hover:bg-blue-500 disabled:opacity-60">
            {loading?"Updating...":"Update password"}
          </button>
        </form>
      ):(
        <p className="text-center text-sm text-blue-200">Checking your reset link...</p>
      )}

      <p className="mt-6 text-center text-sm text-blue-200">
        <Link to="/login" className="text-blue-300 hover:text-white">Back to login</Link>
      </p>
    </section>
  </main>;
}
