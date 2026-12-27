import { createClient } from "@supabase/supabase-js";
import { identityFor } from "@/utils/account";

export type Recovery =
  | { status: "checking" }
  | { status: "invalid" }
  | {
      status: "verified";
      email: string;
      save: (
        password: string,
      ) => Promise<{ code?: string; status?: number } | null>;
    };

// Thư khôi phục gửi từ Dashboard có thể trả phiên trong phần # của URL.
// Chỉ dùng phiên này để đặt mật khẩu. Không ghi đè phiên đăng nhập của ứng dụng.
export function readRecoveryLink(): Promise<Recovery> | null {
  const params = new URLSearchParams(window.location.hash.slice(1));
  const failed =
    params.get("error_code") === "otp_expired" ||
    new URLSearchParams(window.location.search).get("error_code") ===
      "otp_expired";
  if (params.get("type") !== "recovery" && !failed) return null;
  window.history.replaceState(
    window.history.state,
    "",
    window.location.pathname,
  );
  const access = params.get("access_token");
  const refresh = params.get("refresh_token");
  if (failed || !access || !refresh)
    return Promise.resolve({ status: "invalid" });
  return verifyRecovery(access, refresh).catch(() => ({
    status: "invalid" as const,
  }));
}

async function verifyRecovery(
  access: string,
  refresh: string,
): Promise<Recovery> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) return { status: "invalid" };
  const db = createClient(url, key, {
    auth: {
      storageKey: "valobook-recovery",
      detectSessionInUrl: false,
      persistSession: false,
      autoRefreshToken: false,
    },
  });
  const { data, error } = await db.auth.setSession({
    access_token: access,
    refresh_token: refresh,
  });
  const user = data.user;
  if (error || !user?.email || !data.session) return { status: "invalid" };
  const profile = await db.rpc("valobook_profile");
  if (profile.error || identityFor(profile.data).role === "guest")
    return { status: "invalid" };
  return {
    status: "verified",
    email: user.email,
    async save(password) {
      const current = await db.auth.getUser();
      if (current.error || current.data.user?.id !== user.id)
        return { code: "session_expired" };
      const { error } = await db.auth.updateUser({ password });
      if (error) return { code: error.code, status: error.status };
      await db.auth.signOut({ scope: "local" }).catch(() => undefined);
      return null;
    },
  };
}
