
import React,{useState} from "react";
import {Link,useNavigate} from "react-router-dom";
import {supabase} from "@/api/supabaseClient";
import {InputOTP,InputOTPGroup,InputOTPSlot} from "@/components/ui/input-otp";
import {Loader2,Mail,ArrowLeft,ShieldCheck} from "lucide-react";

export default function ForgotPassword(){
 const navigate=useNavigate();
 const [email,setEmail]=useState("");
 const [otp,setOtp]=useState("");
 const [loading,setLoading]=useState(false);
 const [error,setError]=useState("");
 const [sent,setSent]=useState(false);

 const sendCode=async e=>{
  e.preventDefault();
  setError("");
  setLoading(true);
  try{
   const cleanEmail=email.trim().toLowerCase();
   const {error}=await supabase.auth.resetPasswordForEmail(cleanEmail);
   if(error)throw error;
   setSent(true);
  }catch(err){
   setError(err.message||"Unable to send recovery code.");
  }finally{
   setLoading(false);
  }
 };

 const verifyCode=async e=>{
  e.preventDefault();
  setError("");
  if(!/^\d{6}$/.test(otp))return setError("Enter your six-digit code.");
  setLoading(true);
  try{
   const {data,error}=await supabase.auth.verifyOtp({
    email:email.trim().toLowerCase(),
    token:otp,
    type:"recovery"
   });
   if(error)throw error;
   if(!data.session)throw new Error("Recovery verification did not create a session. Please request another code.");
   navigate("/reset-password",{replace:true});
  }catch(err){
   setError(err.message||"Invalid or expired recovery code.");
  }finally{
   setLoading(false);
  }
 };

 const resendCode=async()=>{
  setError("");
  setLoading(true);
  try{
   const {error}=await supabase.auth.resetPasswordForEmail(email.trim().toLowerCase());
   if(error)throw error;
   setOtp("");
  }catch(err){
   setError(err.message||"Unable to resend recovery code.");
  }finally{
   setLoading(false);
  }
 };

 return(
  <main className="min-h-screen bg-[#07152e] text-white flex items-center justify-center p-5">
   <section className="w-full max-w-md rounded-2xl border border-blue-900 bg-[#0d2040] p-7 shadow-2xl">
    <div className="text-center mb-7">
     <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-600 text-2xl font-black">M</div>
     <h1 className="text-2xl font-bold">{sent?"Verify recovery code":"Reset your password"}</h1>
     <p className="mt-2 text-sm text-blue-200">
      {sent?"Enter the six-digit code sent to "+email:"We'll email you a secure six-digit recovery code."}
     </p>
    </div>

    {error&&<div role="alert" className="mb-4 rounded-lg bg-red-500/10 p-3 text-sm text-red-200">{error}</div>}

    {!sent?(
     <form onSubmit={sendCode} className="space-y-4">
      <label className="block text-sm text-blue-100">Email address</label>
      <div className="relative">
       <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-blue-300"/>
       <input type="email" required autoComplete="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="you@example.com" className="w-full rounded-lg border border-blue-800 bg-[#07152e] p-3 pl-10 text-white outline-none focus:border-blue-400"/>
      </div>
      <button type="submit" disabled={loading} className="w-full rounded-lg bg-blue-600 p-3 font-semibold hover:bg-blue-500 disabled:opacity-60">
       {loading?<><Loader2 className="inline h-4 w-4 mr-2 animate-spin"/>Sending code...</>:"Send recovery code"}
      </button>
     </form>
    ):(
     <form onSubmit={verifyCode} className="space-y-5">
      <div className="flex justify-center">
       <InputOTP maxLength={6} value={otp} onChange={setOtp} autoFocus autoComplete="one-time-code">
        <InputOTPGroup>
         {[0,1,2,3,4,5].map(i=><InputOTPSlot key={i} index={i}/>)}
        </InputOTPGroup>
       </InputOTP>
      </div>
      <button type="submit" disabled={loading||otp.length!==6} className="w-full rounded-lg bg-blue-600 p-3 font-semibold hover:bg-blue-500 disabled:opacity-60">
       {loading?<><Loader2 className="inline h-4 w-4 mr-2 animate-spin"/>Verifying...</>:"Verify recovery code"}
      </button>
      <div className="flex justify-between text-sm">
       <button type="button" onClick={resendCode} disabled={loading} className="text-blue-300 hover:text-white">Resend code</button>
       <button type="button" onClick={()=>{setSent(false);setOtp("");setError("");}} className="text-blue-300 hover:text-white">Change email</button>
      </div>
     </form>
    )}

    <p className="mt-6 text-center text-sm text-blue-200">
     <Link to="/login" className="inline-flex items-center gap-2 font-semibold text-blue-300 hover:text-white">
      <ArrowLeft className="h-4 w-4"/>Back to login
     </Link>
    </p>
    <p className="mt-5 text-center text-xs text-blue-400">
     <ShieldCheck className="inline h-3 w-3 mr-1"/>MoscoPay secure account recovery
    </p>
   </section>
  </main>
 );
}
