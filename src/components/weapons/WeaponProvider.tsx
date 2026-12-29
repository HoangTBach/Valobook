"use client";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { useProfile } from "@/hooks/useProfile";
import { fetchWeapons } from "@/lib/supabase/weapons";
import type { Weapon } from "@/types/weapon";

type Catalog = {
  items: Weapon[];
  visible: Weapon[];
  loading: boolean;
  problem: string;
  reload: () => Promise<void>;
  sync: (item: Weapon, remove?: boolean) => void;
};
const Context = createContext<Catalog | null>(null);
export function useWeapons() {
  const value = useContext(Context);
  if (!value) throw new Error("Thiếu WeaponProvider");
  return value;
}
export default function WeaponProvider({ children }: { children: ReactNode }) {
  const { active, ready } = useProfile();
  const [snapshot, setSnapshot] = useState<{
    admin: boolean;
    items: Weapon[];
  } | null>(null);
  const [error, setError] = useState(false);
  const generation = useRef(0);
  const invalidate = useCallback(() => {
    generation.current++;
  }, []);
  const reload = useCallback(async () => {
    if (!ready) return;
    const rev = ++generation.current;
    try {
      const items = await fetchWeapons();
      if (rev === generation.current) {
        setSnapshot({ admin: active, items });
        setError(false);
      }
    } catch {
      if (rev === generation.current) setError(true);
    }
  }, [ready, active]);
  useEffect(() => {
    void Promise.resolve().then(reload);
    const refresh = () => {
      if (document.visibilityState === "visible") void reload();
    };
    window.addEventListener("online", refresh);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      invalidate();
      window.removeEventListener("online", refresh);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [reload, invalidate]);
  const value = useMemo(() => {
    const valid = ready && snapshot?.admin === active;
    const items = valid ? snapshot.items : [];
    function sync(item: Weapon, remove = false) {
      invalidate();
      setSnapshot((old) => {
        if (!old || old.admin !== active) return old;
        const list = old.items.filter((w) => w.slug !== item.slug);
        if (!remove) list.push(item);
        return { admin: active, items: list };
      });
    }
    return {
      items,
      visible: items.filter((w) => w.is_active),
      loading: !valid && !error,
      problem: !valid && error ? "Chưa tải được kho vũ khí." : "",
      reload,
      sync,
    };
  }, [ready, active, snapshot, reload, error, invalidate]);
  return <Context.Provider value={value}>{children}</Context.Provider>;
}
