"use client";
import {
  createContext,
  useContext,
  useMemo,
  useState,
  useCallback,
  useEffect,
  useRef,
  type ReactNode,
} from "react";
import { useMaps } from "@/components/maps/MapProvider";
import { useProfile } from "@/hooks/useProfile";
import { configured } from "@/lib/supabase/client";
import {
  fetchEntries,
  setRemoved,
  lineupMessage,
} from "@/lib/supabase/lineups";
import type { Entry } from "@/types/management";

type State = {
  entries: Entry[];
  published: Entry[];
  loading: boolean;
  problem: string;
  reload: () => void;

  sync: (row: Entry) => void;
  remove: (row: Entry) => Promise<void>;
  notify: (text: string) => void;
};
const Context = createContext<State | null>(null);
export function useLineups() {
  const value = useContext(Context);
  if (!value) throw new Error("Thiếu LineupProvider");
  return value;
}
export default function LineupProvider({ children }: { children: ReactNode }) {
  const profile = useProfile();
  const catalog = useMaps();
  const [entries, setEntries] = useState<Entry[]>([]);
  const published = useMemo(() => {
    const active = new Set(catalog.visible.map((map) => map.slug));
    return entries.filter((entry) => active.has(entry.mapSlug));
  }, [entries, catalog.visible]);
  const [loading, setLoading] = useState(configured);
  const [problem, setProblem] = useState(
    configured ? "" : "Thư viện tạm thời chưa khả dụng.",
  );
  const [notice, setNotice] = useState<{
    text: string;
    undo?: Entry;
    owner?: string;
  } | null>(null);
  const [restoring, setRestoring] = useState(false);
  const version = useRef(0);
  const hasSnapshot = useRef(false);
  const reload = useCallback(() => {
    if (!configured) {
      window.location.reload();
      return;
    }
    const request = ++version.current;
    fetchEntries()
      .then((rows) => {
        if (request === version.current) {
          hasSnapshot.current = true;
          setEntries(rows);
          setProblem("");
        }
      })
      .catch(() => {
        if (request !== version.current) return;
        // Giữ nguyên bản nháp nếu lần đồng bộ nền bị gián đoạn.
        if (hasSnapshot.current) {
          setNotice(
            (current) =>
              current ?? {
                text: "Chưa thể cập nhật. Bạn đang xem bản đã tải gần nhất.",
              },
          );
          return;
        }
        setProblem("Chưa tải được lineup. Vui lòng thử lại sau.");
      })
      .finally(() => {
        if (request === version.current) setLoading(false);
      });
  }, []);
  useEffect(() => {
    if (!configured) return;
    reload();
    function refresh() {
      if (document.visibilityState === "visible") reload();
    }
    window.addEventListener("online", reload);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      window.removeEventListener("online", reload);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [reload, profile.active]);
  useEffect(() => {
    if (!notice || restoring) return;
    const id = window.setTimeout(
      () => setNotice(null),
      notice.undo ? 10000 : 3500,
    );
    return () => window.clearTimeout(id);
  }, [notice, restoring]);
  function sync(row: Entry) {
    version.current++;
    setLoading(false);
    setEntries((prev) =>
      row.deleted_at
        ? prev.filter((x) => x.id !== row.id)
        : [row, ...prev.filter((x) => x.id !== row.id)].sort((a, b) =>
            b.created_at.localeCompare(a.created_at),
          ),
    );
  }
  function notify(text: string) {
    setNotice({ text });
  }
  async function remove(row: Entry) {
    const hidden = await setRemoved(row, true);
    sync(hidden);
    setNotice({
      text: "Đã xóa lineup của " + row.agent + ".",
      undo: hidden,
      owner: profile.uid,
    });
  }
  async function undo(row: Entry) {
    setRestoring(true);
    try {
      sync(await setRemoved(row, false));
      notify("Đã khôi phục lineup.");
    } catch (e) {
      notify(lineupMessage(e, "Không thể khôi phục lineup."));
      reload();
    } finally {
      setRestoring(false);
    }
  }
  return (
    <Context.Provider
      value={{
        entries,
        published,
        loading: loading || catalog.loading,
        problem: problem || catalog.problem,
        reload: () => {
          if (catalog.problem) void catalog.reload();
          reload();
        },

        sync,
        remove,
        notify,
      }}
    >
      {children}
      {notice && (!notice.owner || notice.owner === profile.uid) && (
        <div role="status" className="vb-notice">
          {notice.text}
          {notice.undo && profile.active && (
            <button
              disabled={restoring}
              onClick={() => void undo(notice.undo!)}
            >
              Hoàn tác
            </button>
          )}
          <button aria-label="Đóng thông báo" onClick={() => setNotice(null)}>
            ×
          </button>
        </div>
      )}
    </Context.Provider>
  );
}
