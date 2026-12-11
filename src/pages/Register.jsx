
import React,{useState} from "react";
import {Link,useLocation} from "react-router-dom";
import {supabase} from "@/api/supabaseClient";
import {Button} from "@/components/ui/button";
import {Input} from "@/components/ui/input";
import {Label} from "@/components/ui/label";
import {UserPlus,Mail,Lock,Loader2,User,AtSign,Phone} from "lucide-react";
import {InputOTP,InputOTPGroup,InputOTPSlot} from "@/components/ui/input-otp";
import AuthLayout from "@/components/AuthLayout";
import GoogleIcon from "@/components/GoogleIcon";
import {toast} from "@/components/ui/use-toast";
import {safeReturnTo} from "@/lib/authReturnTo";
import SignupPromoInput from "@/components/app/SignupPromoInput";

export default function Register(){
 const location=useLocation();
 const [fullName,setFullName]=useState("");
 const [username,setUsername]=useState("");
 const [phone,setPhone]=useState("");
 const [promoCode,setPromoCode]=useState("");
 const [referralCode,setReferralCode]=useState("");
 const [email,setEmail]=useState("");
 const [password,setPassword]=useState("");
 const [confirmPassword,setConfirmPassword]=useState("");
 const [error,setError]=useState("");
 const [loading,setLoading]=useState(false);
 const [showOtp,setShowOtp]=useState(false);
 const [otpCode,setOtpCode]=useState("");

 React.useEffect(()=>{
  const ref=new URLSearchParams(location.search).get("ref");
  if(ref){
   const code=ref.toUpperCase().slice(0,40);
   setReferralCode(code);
   const pending=JSON.parse(localStorage.getItem("moscopay_pending_onboarding")||"{}");
   localStorage.setItem("moscopay_pending_onboarding",JSON.stringify({...pending,referralCode:code}));
  }
 },[location.search]);

 const handleSubmit=async e=>{
  e.preventDefault();
  setError("");
  if(password!==confirmPassword)return setError("Passwords do not match");
  if(!fullName.trim()||!username.trim()||!phone.trim())return setError("Please fill in your full name, username and phone number");
  if(password.length<8)return setError("Password must be at least 8 characters");

  const pending={
   fullName:fullName.trim(),
   username:username.trim().toLowerCase(),
   phone:phone.trim(),
   promoCode:promoCode.trim(),
   referralCode:referralCode.trim()
  };
  localStorage.setItem("moscopay_pending_onboarding",JSON.stringify(pending));
  setLoading(true);

  try{
   const {data,error}=await supabase.auth.signUp({
    email:email.trim().toLowerCase(),
    password,
    options:{
     data:{
      full_name:pending.fullName,
      username:pending.username,
      phone:pending.phone,
      promo_code:pending.promoCode||null,
      referral_code:pending.referralCode||null
     },
     emailRedirectTo:window.location.origin+safeReturnTo()
    }
   });
   if(error)throw error;
   if(data.session){
    localStorage.removeItem("moscopay_pending_onboarding");
    window.location.href=safeReturnTo();
   }else{
    setShowOtp(true);
    toast({title:"MoscoPay verification code sent",description:"Check your email for your six-digit code."});
   }
  }catch(err){
   setError(err.message||"Registration failed");
  }finally{
   setLoading(false);
  }
 };

 const handleVerify=async()=>{
  setError("");
  if(otpCode.length!==6)return setError("Enter the six-digit code");
  setLoading(true);
  try{
   const {error}=await supabase.auth.verifyOtp({
    email:email.trim().toLowerCase(),
    token:otpCode,
    type:"signup"
   });
   if(error)throw error;
   localStorage.removeItem("moscopay_pending_onboarding");
   window.location.href=safeReturnTo();
  }catch(err){
   setError(err.message||"Invalid verification code");
  }finally{
   setLoading(false);
  }
 };

 const handleResend=async()=>{
  setError("");
  setLoading(true);
  try{
   const {error}=await supabase.auth.resend({
    type:"signup",
    email:email.trim().toLowerCase()
   });
   if(error)throw error;
   toast({title:"MoscoPay code sent",description:"Check your email for the new code."});
  }catch(err){
   setError(err.message||"Failed to resend code");
  }finally{
   setLoading(false);
  }
 };

 const handleGoogle=async()=>{
  setError("");
  const ref=new URLSearchParams(location.search).get("ref");
  if(ref)localStorage.setItem("moscopay_pending_onboarding",JSON.stringify({referralCode:ref.toUpperCase().slice(0,40)}));
  setLoading(true);
  try{
   const {error}=await supabase.auth.signInWithOAuth({
    provider:"google",
    options:{redirectTo:window.location.origin+safeReturnTo()}
   });
   if(error)throw error;
  }catch(err){
   setError(err.message||"Google sign-up failed");
   setLoading(false);
  }
 };

 if(showOtp)return(
  <AuthLayout icon={Mail} title="Verify your MoscoPay email" subtitle={`We sent a code to ${email}`}>
   {error&&<div className="mb-4 p-3 rounded-lg bg-destructive/10 text-destructive text-sm">{error}</div>}
   <div className="flex justify-center mb-6">
    <InputOTP maxLength={6} value={otpCode} onChange={setOtpCode} autoFocus autoComplete="one-time-code">
     <InputOTPGroup>
      {[0,1,2,3,4,5].map(i=><InputOTPSlot key={i} index={i}/>)}
     </InputOTPGroup>
    </InputOTP>
   </div>
   <Button className="w-full h-12 font-medium" onClick={handleVerify} disabled={loading||otpCode.length!==6}>
    {loading?<><Loader2 className="w-4 h-4 mr-2 animate-spin"/>Verifying...</>:"Verify"}
   </Button>
   <p className="text-center text-sm text-muted-foreground mt-4">
    Didn't receive the code?{" "}
    <button onClick={handleResend} disabled={loading} className="text-primary font-medium hover:underline">Resend</button>
   </p>
  </AuthLayout>
 );

 return(
  <AuthLayout icon={UserPlus} title="Create your MoscoPay account" subtitle="Sign up to get started"
   footer={<>Already have an account?{" "}
    <Link to={"/login"+(safeReturnTo()!=="/app"?"?returnTo="+encodeURIComponent(safeReturnTo()):"")} className="text-primary font-medium hover:underline">Log in</Link>
   </>}>
   <Button variant="outline" className="w-full h-12 text-sm font-medium mb-6" onClick={handleGoogle} disabled={loading}>
    <GoogleIcon className="w-5 h-5 mr-2"/>Continue with Google
   </Button>

   <div className="relative mb-6">
    <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-border"/></div>
    <div className="relative flex justify-center text-xs uppercase"><span className="bg-card px-3 text-muted-foreground">or</span></div>
   </div>

   {error&&<div className="mb-4 p-3 rounded-lg bg-destructive/10 text-destructive text-sm">{error}</div>}

   <form onSubmit={handleSubmit} className="space-y-4">
    <div className="space-y-2">
     <Label htmlFor="fullName">Full Name</Label>
     <div className="relative">
      <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground"/>
      <Input id="fullName" type="text" autoComplete="name" placeholder="Adaeze Okafor" value={fullName} onChange={e=>setFullName(e.target.value)} className="pl-10 h-12" required/>
     </div>
    </div>

    <div className="grid grid-cols-2 gap-3">
     <div className="space-y-2">
      <Label htmlFor="username">Username</Label>
      <div className="relative">
       <AtSign className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground"/>
       <Input id="username" type="text" autoComplete="username" placeholder="adaeze_o" value={username} onChange={e=>setUsername(e.target.value)} className="pl-10 h-12" required/>
      </div>
     </div>
     <div className="space-y-2">
      <Label htmlFor="phone">Phone Number</Label>
      <div className="relative">
       <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground"/>
       <Input id="phone" type="tel" autoComplete="tel" placeholder="08012345678" value={phone} onChange={e=>setPhone(e.target.value)} className="pl-10 h-12" required/>
      </div>
     </div>
    </div>

    <div className="space-y-2">
     <Label htmlFor="promoCode">Promo Code <span className="text-muted-foreground font-normal">(optional)</span></Label>
     <SignupPromoInput value={promoCode} onChange={setPromoCode}/>
    </div>

    <div className="space-y-2">
     <Label htmlFor="email">Email</Label>
     <div className="relative">
      <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground"/>
      <Input id="email" type="email" autoComplete="email" placeholder="you@example.com" value={email} onChange={e=>setEmail(e.target.value)} className="pl-10 h-12" required/>
     </div>
    </div>

    <div className="space-y-2">
     <Label htmlFor="password">Password</Label>
     <div className="relative">
      <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground"/>
      <Input id="password" type="password" autoComplete="new-password" placeholder="••••••••" value={password} onChange={e=>setPassword(e.target.value)} className="pl-10 h-12" required/>
     </div>
    </div>

    <div className="space-y-2">
     <Label htmlFor="confirm">Confirm Password</Label>
     <div className="relative">
      <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground"/>
      <Input id="confirm" type="password" autoComplete="new-password" placeholder="••••••••" value={confirmPassword} onChange={e=>setConfirmPassword(e.target.value)} className="pl-10 h-12" required/>
     </div>
    </div>

    <Button type="submit" className="w-full h-12 font-medium" disabled={loading}>
     {loading?<><Loader2 className="w-4 h-4 mr-2 animate-spin"/>Creating account...</>:"Create MoscoPay account"}
    </Button>
   </form>

   <p className="mt-6 text-center text-xs text-muted-foreground">
    By creating an account you agree to our{" "}
    <Link to="/terms" className="text-primary hover:underline">Terms of Service</Link> and{" "}
    <Link to="/privacy" className="text-primary hover:underline">Privacy Policy</Link>.
   </p>
  </AuthLayout>
 );
}
