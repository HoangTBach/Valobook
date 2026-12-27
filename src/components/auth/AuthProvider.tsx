"use client";
import {
  createContext,
  useContext,
  useEffect,
  useState,
  useTransition,
  startTransition,
  useRef,
  type ReactNode,
} from "react";
import { usePathname, useRouter } from "next/navigation";
import { configured, supabase } from "@/lib/supabase/client";
import { routes } from "@/constants/routes";
import { identityFor, type Identity } from "@/utils/account";
import { withAppearance, type Appearance } from "./appearance";
import { readRecoveryLink, type Recovery } from "@/lib/supabase/recovery";

type Profile = Identity & { uid: string; ready: boolean; error: string };
type SessionState = Profile & {
  recovery: Recovery | null;
  active: boolean;
  canCreate: boolean;
  signingOut: boolean;
  signOut: () => void;
  updateAppearance: (info: Appearance) => Promise<void>;
};
const Context = createContext<SessionState | null>(null);
const guest: Profile = {
  ...identityFor(null),
  uid: "",
  ready: !configured,
  error: "",
};
export function useProfile() {
  const state = useContext(Context);
  if (!state) throw new Error("Thiếu AuthProvider");
  return state;
}
export default function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<Profile>(guest);
  const [exitError, setExitError] = useState(false);
  const router = useRouter();
  const path = usePathname();
  const attempt = useRef<Promise<Recovery> | null>(null);
  const [recovery, setRecovery] = useState<Recovery | null>(null);

  useEffect(() => {
    if (!configured) return;
    const receive = () => {
      const task = readRecoveryLink();
      if (!task) return;
      attempt.current = task;
      setRecovery({ status: "checking" });
      if (window.location.pathname !== routes.password)
        router.replace(routes.password);
      void task.then((result) => {
        if (attempt.current === task) setRecovery(result);
      });
    };
    receive();
    window.addEventListener("hashchange", receive);
    return () => window.removeEventListener("hashchange", receive);
  }, [router]);

  useEffect(() => {
    if (!user.ready) return;
    try {
      const key = "valobook:sidebar-action";
      if (user.role === "super_admin") sessionStorage.setItem(key, "manage");
      else if (user.role === "creator") sessionStorage.setItem(key, "create");
      else sessionStorage.removeItem(key);
    } catch {
      // Chế độ riêng tư vẫn cho phép xác minh phiên như bình thường.
    }
  }, [user.ready, user.role]);

  const previousPath = useRef(path);
  useEffect(() => {
    const leaving =
      previousPath.current === routes.password && path !== routes.password;
    previousPath.current = path;
    if (leaving) {
      attempt.current = null;
      setRecovery(null);
    }
  }, [path]);

  useEffect(() => {
    if (!configured) return;
    const db = supabase();
    let generation = 0;
    const {
      data: { subscription },
    } = db.auth.onAuthStateChange((event, session) => {
      const request = ++generation;
      const uid = session?.user.id;
      if (!uid) {
        setUser({ ...guest, ready: true });
        return;
      }
      setUser((old) => (old.uid === uid ? old : { ...guest, uid }));
      if (
        event === "PASSWORD_RECOVERY" &&
        window.location.pathname !== routes.password
      )
        router.replace(routes.password);
      // Gọi RPC sau khi callback Auth đã nhả khóa phiên.
      setTimeout(async () => {
        if (request !== generation) return;
        try {
          const { data, error } = await db.rpc("valobook_profile");
          if (error) throw error;
          if (request === generation)
            setUser({
              ...withAppearance(identityFor(data), session.user.user_metadata),
              uid,
              ready: true,
              error: "",
            });
        } catch {
          if (request === generation)
            setUser({
              ...guest,
              uid,
              ready: true,
              error: "Chưa thể xác nhận quyền truy cập. Vui lòng thử lại.",
            });
        }
      }, 0);
    });
    return () => {
      generation++;
      subscription.unsubscribe();
    };
  }, [router]);
  async function updateAppearance(info: Appearance) {
    const uid = user.uid;
    const name = info.name.trim();
    if (!uid || !name || name.length > 40)
      throw new Error("Thông tin không hợp lệ.");
    const { data, error } = await supabase().auth.updateUser({
      data: { valobook_name: name, valobook_avatar: info.avatar },
    });
    if (error || data.user?.id !== uid)
      throw new Error("Không thể lưu thông tin.");
    const metadata = data.user.user_metadata;
    setUser((old) =>
      old.uid === uid ? { ...old, ...withAppearance(old, metadata) } : old,
    );
  }

  const [signingOut, startSignOut] = useTransition();
  function signOut() {
    if (signingOut) return;
    startSignOut(async () => {
      try {
        const { error } = await supabase().auth.signOut({ scope: "local" });
        if (error) throw error;
        setExitError(false);
        startTransition(() => router.replace(routes.home));
      } catch {
        setExitError(true);
      }
    });
  }
  const active = user.role === "super_admin";
  return (
    <Context.Provider
      value={{
        ...user,
        recovery,
        active,
        canCreate: active || user.role === "creator",
        signingOut,
        signOut,
        updateAppearance,
      }}
    >
      {children}
      {exitError && (
        <div role="alert" className="vb-notice">
          Chưa đăng xuất được. Vui lòng thử lại.
          <button
            aria-label="Đóng thông báo"
            onClick={() => setExitError(false)}
          >
            ×
          </button>
        </div>
      )}
    </Context.Provider>
  );
}
