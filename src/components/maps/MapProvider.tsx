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
import { mapImage } from "@/constants/maps";
import { listMaps, mapUrl } from "@/lib/supabase/maps";
import { configured } from "@/lib/supabase/client";
import type { MapRecord } from "@/types/map";

type Catalog = {
  maps: MapRecord[];
  visible: MapRecord[];
  image: (slug: string) => string;
  loading: boolean;
  problem: string;
  reload: () => Promise<boolean>;
};
const Context = createContext<Catalog | null>(null);
export function useMaps() {
  const v = useContext(Context);
  if (!v) throw new Error("Thiếu MapProvider");
  return v;
}
export default function MapProvider({ children }: { children: ReactNode }) {
  const { active, ready } = useProfile();
  const [snapshot, setSnapshot] = useState<{
    rows: MapRecord[];
    admin: boolean;
  } | null>(null);
  const [problem, setProblem] = useState(
    configured ? "" : "Chưa thể kết nối thư viện bản đồ.",
  );
  const version = useRef(0);
  const reload = useCallback(async () => {
    if (!configured) return false;
    const current = ++version.current;
    try {
      const items = await listMaps();
      if (current !== version.current) return false;
      setSnapshot({ rows: items, admin: active });
      setProblem("");
      return true;
    } catch {
      if (current === version.current)
        setProblem("Chưa tải được bản đồ. Hãy thử lại.");
      return false;
    }
  }, [active]);
  useEffect(() => {
    if (!ready) return;
    void Promise.resolve().then(reload);
    function refresh() {
      if (document.visibilityState === "visible") void reload();
    }
    window.addEventListener("online", refresh);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      window.removeEventListener("online", refresh);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [ready, reload]);
  const value = useMemo(() => {
    // Chỉ dùng dữ liệu đã tải với quyền hiện tại, kể cả sau khi đăng xuất.
    const rows = ready && snapshot?.admin === active ? snapshot.rows : null;
    const all = rows ?? [];
    const visible = all.filter((m) => m.is_active);
    const maps = active ? all : visible;
    return {
      maps,
      visible,
      loading: !problem && !rows,
      // Giữ bản nháp đang sửa nếu việc cập nhật nền bị gián đoạn.
      problem: rows ? "" : problem,
      reload,
      image: (slug: string) => {
        const m = maps.find((m) => m.slug === slug);
        return m ? mapUrl(m.image) : mapImage(slug);
      },
    };
  }, [active, ready, snapshot, reload, problem]);
  return <Context.Provider value={value}>{children}</Context.Provider>;
}
