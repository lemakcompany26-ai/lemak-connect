import React,{useState} from "react";
import {Link,useNavigate,useSearchParams} from "react-router-dom";
import {supabase} from "@/api/supabaseClient";

export default function Login(){
  const navigate=useNavigate();
  const [params]=useSearchParams();
  const [email,setEmail]=useState("");
  const [password,setPassword]=useState("");
  const [loading,setLoading]=useState(false);
  const [googleLoading,setGoogleLoading]=useState(false);
  const [error,setError]=useState("");

  const destination=()=>{
    const path=params.get("returnTo")||"/dashboard";
    return path.startsWith("/")&&!path.startsWith("//")?path:"/dashboard";
  };

  const login=async e=>{
    e.preventDefault();
    setError("");
    if(!email.trim()||!password)return setError("Enter your email and password.");
    setLoading(true);
    try{
      const {error}=await supabase.auth.signInWithPassword({
        email:email.trim(),password
      });
      if(error)throw error;
      navigate(destination(),{replace:true});
    }catch(err){
      setError(err.message||"Login failed. Please try again.");
    }finally{
      setLoading(false);
    }
  };

  const googleLogin=async()=>{
    setError("");
    setGoogleLoading(true);
    try{
      const {error}=await supabase.auth.signInWithOAuth({
        provider:"google",
        options:{redirectTo:window.location.origin+destination()}
      });
      if(error)throw error;
    }catch(err){
      setError(err.message||"Google sign-in failed.");
      setGoogleLoading(false);
    }
  };

  return <main className="min-h-screen bg-[#07152e] text-white flex items-center justify-center p-5">
    <section className="w-full max-w-md rounded-2xl border border-blue-900 bg-[#0d2040] p-7 shadow-2xl">
      <div className="text-center mb-7">
        <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-600 text-2xl font-black">M</div>
        <h1 className="text-3xl font-bold">MoscoPay</h1>
        <p className="mt-2 text-sm text-blue-200">Sign in to your account</p>
      </div>

      {error&&<div role="alert" className="mb-4 rounded-lg border border-red-500/40 bg-red-500/10 p-3 text-sm text-red-200">{error}</div>}

      <form onSubmit={login} className="space-y-4">
        <div>
          <label className="mb-2 block text-sm text-blue-100">Email address</label>
          <input type="email" autoComplete="email" required value={email} onChange={e=>setEmail(e.target.value)} placeholder="you@example.com" className="w-full rounded-lg border border-blue-800 bg-[#07152e] p-3 text-white outline-none focus:border-blue-400"/>
        </div>
        <div>
          <label className="mb-2 block text-sm text-blue-100">Password</label>
          <input type="password" autoComplete="current-password" required value={password} onChange={e=>setPassword(e.target.value)} placeholder="Enter your password" className="w-full rounded-lg border border-blue-800 bg-[#07152e] p-3 text-white outline-none focus:border-blue-400"/>
        </div>
        <div className="text-right">
          <Link to="/forgot-password" className="text-sm text-blue-300 hover:text-white">Forgot password?</Link>
        </div>
        <button type="submit" disabled={loading} className="w-full rounded-lg bg-blue-600 p-3 font-semibold hover:bg-blue-500 disabled:opacity-60">
          {loading?"Signing in...":"Sign in"}
        </button>
      </form>

      <div className="my-5 flex items-center gap-3 text-xs text-blue-300">
        <span className="h-px flex-1 bg-blue-800"/><span>OR</span><span className="h-px flex-1 bg-blue-800"/>
      </div>

      <button type="button" onClick={googleLogin} disabled={googleLoading} className="w-full rounded-lg border border-blue-700 bg-[#10294f] p-3 font-medium hover:bg-[#173762] disabled:opacity-60">
        {googleLoading?"Connecting...":"Continue with Google"}
      </button>

      <p className="mt-6 text-center text-sm text-blue-200">
        Don't have an account? <Link to="/register" className="font-semibold text-blue-300 hover:text-white">Create account</Link>
      </p>
    </section>
  </main>;
}
