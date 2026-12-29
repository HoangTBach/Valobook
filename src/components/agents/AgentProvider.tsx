"use client";
import {
  createContext,
  useContext,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { useProfile } from "@/hooks/useProfile";
import { fetchAgents, agentUrl } from "@/lib/supabase/agents";
import type { Agent } from "@/types/agent";
type State = {
  agents: Agent[];
  visible: Agent[];
  bySlug: Map<string, Agent>;
  avatar: (slug: string) => string;
  loading: boolean;
  problem: string;
  reload: () => Promise<void>;
  sync: (row: Agent, remove?: boolean) => void;
};
const Context = createContext<State | null>(null);
export function useAgents() {
  const value = useContext(Context);
  if (!value) throw new Error("Thiếu AgentProvider");
  return value;
}
export default function AgentProvider({ children }: { children: ReactNode }) {
  const { active, ready } = useProfile();
  const [snapshot, setSnapshot] = useState<{
    admin: boolean;
    items: Agent[];
  } | null>(null);
  const [problem, setProblem] = useState("");
  const request = useRef(0);
  const reload = useCallback(async () => {
    if (!ready) return;
    const rev = ++request.current;
    try {
      const items = await fetchAgents();
      if (rev === request.current) {
        setSnapshot({ admin: active, items });
        setProblem("");
      }
    } catch {
      if (rev === request.current)
        setProblem("Chưa tải được danh sách đặc vụ.");
    }
  }, [active, ready]);
  useEffect(() => {
    void Promise.resolve().then(reload);
    function refresh() {
      if (document.visibilityState === "visible") void reload();
    }
    document.addEventListener("visibilitychange", refresh);
    window.addEventListener("online", refresh);
    return () => {
      document.removeEventListener("visibilitychange", refresh);
      window.removeEventListener("online", refresh);
    };
  }, [reload]);
  const state = useMemo(() => {
    const valid = ready && snapshot?.admin === active;
    const agents = valid ? snapshot.items : [];
    const visible = agents.filter((a) => a.is_active);
    const bySlug = new Map(agents.map((a) => [a.slug, a]));
    function sync(row: Agent, remove = false) {
      request.current++;
      setProblem("");
      setSnapshot((s) => {
        if (!s || s.admin !== active) return s;
        const items = s.items.filter((a) => a.slug !== row.slug);
        if (!remove) items.push(row);
        items.sort((a, b) => a.sort_order - b.sort_order);
        return { ...s, items };
      });
    }
    function avatar(slug: string) {
      const a = bySlug.get(slug);
      return a ? agentUrl(a.avatar) : "/images/agents/" + slug + ".webp";
    }
    return {
      agents,
      visible,
      bySlug,
      avatar,
      loading: !valid && !problem,
      problem: valid ? "" : problem,
      reload,
      sync,
    };
  }, [snapshot, ready, active, problem, reload]);
  return <Context.Provider value={state}>{children}</Context.Provider>;
}
