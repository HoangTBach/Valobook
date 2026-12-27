import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
export const configured = Boolean(url && key);
let instance: SupabaseClient | undefined;

// Chỉ khởi tạo ở trình duyệt, không chia sẻ phiên giữa các request phía server.
export function supabase() {
  if (typeof window === "undefined" || !url || !key)
    throw new Error("Dịch vụ tạm thời chưa khả dụng.");
  return (instance ??= createClient(url, key, {
    auth: { flowType: "pkce", detectSessionInUrl: true },
  }));
}
