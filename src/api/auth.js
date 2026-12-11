import {supabase} from "./supabaseClient";

export async function getUser(){
  const {data,error}=await supabase.auth.getUser();
  if(error)throw error;
  return data.user||null;
}

export async function getSession(){
  const {data,error}=await supabase.auth.getSession();
  if(error)throw error;
  return data.session;
}

export async function loginWithPassword(email,password){
  const {data,error}=await supabase.auth.signInWithPassword({email,password});
  if(error)throw error;
  return data;
}

export async function loginWithOTP(email){
  const {error}=await supabase.auth.signInWithOtp({email});
  if(error)throw error;
  return true;
}

export async function signupWithEmail(email,password,metadata={}){
  const {data,error}=await supabase.auth.signUp({
    email,password,options:{data:metadata}
  });
  if(error)throw error;
  return data;
}

export async function verifyEmailOTP(email,token,type="signup"){
  const {data,error}=await supabase.auth.verifyOtp({email,token,type});
  if(error)throw error;
  return data;
}

export async function resendSignupOTP(email){
  const {error}=await supabase.auth.resend({type:"signup",email});
  if(error)throw error;
  return true;
}

export async function loginWithGoogle(redirectTo){
  const {data,error}=await supabase.auth.signInWithOAuth({
    provider:"google",options:{redirectTo}
  });
  if(error)throw error;
  return data;
}

export async function requestPasswordReset(email,redirectTo){
  const {error}=await supabase.auth.resetPasswordForEmail(email,{redirectTo});
  if(error)throw error;
  return true;
}

export async function updatePassword(password){
  const {data,error}=await supabase.auth.updateUser({password});
  if(error)throw error;
  return data.user;
}

export async function logout(){
  const {error}=await supabase.auth.signOut();
  if(error)throw error;
  return true;
    }
