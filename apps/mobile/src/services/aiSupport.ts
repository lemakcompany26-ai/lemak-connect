import { supabase } from "../api/supabase";

export async function askAI(message: string) {
  const { data: session } = await supabase.auth.getSession();
  if (!session.session) throw new Error("Please sign in to use AI support.");

  const { data, error } = await supabase.functions.invoke("ai-support", {
    body: { message: message.trim() }
  });

  if (error) throw new Error(data?.error || error.message);
  if (!data?.reply) throw new Error(data?.error || "No reply received.");
  return data.reply as string;
}
