
import{supabase}from"@/api/supabaseClient";

export async function sendEmail({to,subject,html,otp,type="transactional"}){
 if(!to)throw new Error("Recipient email is required.");
 const{data,error}=await supabase.functions.invoke("send-email",{body:{to,subject,html,otp,type}});
 if(error)throw error;
 if(data?.error)throw new Error(data.error);
 return{success:true,provider:"supabase_resend",data};
}

export const sendOTP=(email,otp)=>sendEmail({
 to:email,otp:String(otp),
 type:"otp",
 subject:"MOSCOPAY VERIFICATION CODE",
 html:`<div style="font-family:Arial,sans-serif;max-width:480px;margin:auto;padding:24px;border:1px solid #dbeafe;border-radius:16px"><h2 style="color:#123b75">MOSCOPAY</h2><p>Your verification code is:</p><h1 style="letter-spacing:10px;background:#eff6ff;padding:18px;text-align:center;border-radius:10px;color:#123b75">${String(otp).replace(/[^\d]/g,"")}</h1><p>This code is private. Never share it with anyone.</p></div>`
});

export const sendReceipt=(email,order)=>sendEmail({
 to:email,
 type:"transactional",
 subject:`MoscoPay receipt #${order.id}`,
 html:`<div style="font-family:Arial,sans-serif;max-width:500px;margin:auto;padding:24px;border:1px solid #dbeafe;border-radius:16px"><h2 style="color:#123b75">MoscoPay</h2><h3>Transaction receipt</h3><p>Reference: ${order.id}</p><p>Amount: ₦${Number(order.total||0).toLocaleString("en-NG")}</p><p>Thank you for using MoscoPay.</p></div>`
});

export const sendVerification=(email,otp)=>sendOTP(email,otp);
