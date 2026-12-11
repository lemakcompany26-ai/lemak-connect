
import { supabase } from "./supabaseClient";

async function sendEmail(body) {
  const { data, error } = await supabase.functions.invoke("send-email", { body });
  if (error) throw error;
  if (data?.error) throw new Error(data.error);
  return data;
}

export async function sendOTPEmail(email, otp) {
  if (!email || !otp) throw new Error("Email and OTP are required.");
  return sendEmail({
    to: email,
    otp: String(otp),
    type: "otp",
    subject: `MOSCOPAY verification code: ${otp}`,
    brand: "MoscoPay"
  });
}

export async function sendTransactional(to, subject, htmlContent) {
  if (!to || !subject || !htmlContent) {
    throw new Error("Recipient, subject and message are required.");
  }
  return sendEmail({ to, subject, html: htmlContent, type: "transactional" });
}
