import React,{useState} from "react";
import {Link} from "react-router-dom";
import {supabase} from "@/api/supabaseClient";

export default function ForgotPassword(){
  const [email,setEmail]=useState("");
  const [loading,setLoading]=useState(false);
  const [error,setError]=useState("");
  const [sent,setSent]=useState(false);

  const submit=async e=>{
    e.preventDefault();
    setError("");
    setLoading(true);
    try{
      const {error}=await supabase.auth.resetPasswordForEmail(email.trim(),{
        redirectTo:window.location.origin+"/reset-password"
      });
      if(error)throw error;
      setSent(true);
    }catch(err){
      setError(err.message||"Unable to send reset email.");
    }finally{
      setLoading(false);
    }
  };

  return <main className="min-h-screen bg-[#07152e] text-white flex items-center justify-center p-5">
    <section className="w-full max-w-md rounded-2xl border border-blue-900 bg-[#0d2040] p-7 shadow-2xl">
      <div className="text-center mb-7">
        <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-600 text-2xl font-black">M</div>
        <h1 className="text-2xl font-bold">Reset your password</h1>
        <p className="mt-2 text-sm text-blue-200">We'll email you a secure password reset link.</p>
      </div>

      {sent?(
        <div className="rounded-xl border border-green-500/40 bg-green-500/10 p-4 text-center">
          <p className="font-semibold text-green-300">Reset email requested</p>
          <p className="mt-2 text-sm text-blue-100">Check your inbox and follow the password reset link.</p>
        </div>
      ):(
        <form onSubmit={submit} className="space-y-4">
          {error&&<div role="alert" className="rounded-lg bg-red-500/10 p-3 text-sm text-red-200">{error}</div>}
          <div>
            <label className="mb-2 block text-sm text-blue-100">Email address</label>
            <input type="email" required autoComplete="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="you@example.com" className="w-full rounded-lg border border-blue-800 bg-[#07152e] p-3 text-white outline-none focus:border-blue-400"/>
          </div>
          <button type="submit" disabled={loading} className="w-full rounded-lg bg-blue-600 p-3 font-semibold hover:bg-blue-500 disabled:opacity-60">
            {loading?"Sending...":"Send reset link"}
          </button>
        </form>
      )}

      <p className="mt-6 text-center text-sm text-blue-200">
        <Link to="/login" className="font-semibold text-blue-300 hover:text-white">Back to login</Link>
      </p>
    </section>
  </main>;
}
