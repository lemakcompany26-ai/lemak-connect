import {supabase} from '@/api/supabaseClient';

export function biometricSupported(){return typeof window!=='undefined'&&!!window.PublicKeyCredential;}
export async function platformAuthenticatorAvailable(){
 if(!biometricSupported())return false;
 try{return await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable();}
 catch{return false;}
}
function decode(v){
 const s=String(v).replace(/-/g,'+').replace(/_/g,'/');
 const raw=atob(s+'='.repeat((4-s.length%4)%4));
 return Uint8Array.from(raw,c=>c.charCodeAt(0));
}
function encode(v){
 const bytes=new Uint8Array(v);let s='';
 bytes.forEach(b=>s+=String.fromCharCode(b));
 return btoa(s).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
}
export async function createPlatformCredential(options){
 const publicKey={...options,challenge:decode(options.challenge),user:{...options.user,id:decode(options.user.id)},excludeCredentials:(options.excludeCredentials||[]).map(c=>({...c,id:decode(c.id)}))};
 const credential=await navigator.credentials.create({publicKey});
 if(!credential)throw new Error('Biometric registration was cancelled.');
 return {id:credential.id,rawId:encode(credential.rawId),type:credential.type,response:{clientDataJSON:encode(credential.response.clientDataJSON),attestationObject:encode(credential.response.attestationObject)}};
}
export async function requestBiometricApproval(){
 const begin=await supabase.functions.invoke('manage-biometric',{body:{action:'assert_begin'}});
 if(begin.error)throw begin.error;
 if(!begin.data?.options)throw new Error(begin.data?.error||'Could not start biometric unlock');
 const o=begin.data.options;
 const assertion=await navigator.credentials.get({publicKey:{challenge:decode(o.challenge),rpId:o.rpId,userVerification:o.userVerification||'required',allowCredentials:(o.allowCredentials||[]).map(c=>({...c,id:decode(c.id)}))}});
 if(!assertion)throw new Error('Biometric verification was cancelled.');
 const credential={id:assertion.id,rawId:encode(assertion.rawId),type:assertion.type,response:{clientDataJSON:encode(assertion.response.clientDataJSON),authenticatorData:encode(assertion.response.authenticatorData),signature:encode(assertion.response.signature),userHandle:assertion.response.userHandle?encode(assertion.response.userHandle):null}};
 const result=await supabase.functions.invoke('manage-biometric',{body:{action:'assert_complete',credential}});
 if(result.error)throw result.error;
 if(!result.data?.approvalToken)throw new Error(result.data?.error||'Biometric verification failed');
 return result.data.approvalToken;
}
