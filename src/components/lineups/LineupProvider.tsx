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
import { useAgents } from "../agents/AgentProvider";
import { useMaps } from "@/components/maps/MapProvider";
import { useProfile } from "@/hooks/useProfile";
import { configured, supabase } from "@/lib/supabase/client";
import {
  downloadGuide,
  fetchEntries,
  setRemoved,
  lineupMessage,
} from "@/lib/supabase/lineups";
import type { Entry } from "@/types/management";
import { GuideImages } from "@/lib/guideImages";

type State = {
  photos: GuideImages;
  entries: Entry[];
  managed: Entry[];
  managing: boolean;
  accessProblem: string;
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
  // Tách bộ nhớ ảnh khi đăng nhập, đăng xuất hoặc thay đổi quyền.
  const { photos, creator } = useMemo(
    () => ({
      photos: new GuideImages(downloadGuide),
      creator: profile.role === "creator" ? profile.uid : "",
    }),
    [profile.uid, profile.role],
  );
  useEffect(() => () => photos.clear(), [photos]);
  const catalog = useMaps();
  const agents = useAgents();
  const [raw, setEntries] = useState<Entry[]>([]);
  // Tên và kỹ năng lấy từ danh mục, liên kết bằng slug và phím cố định.
  const entries = useMemo(
    () =>
      raw.map((row) => {
        const a = agents.bySlug.get(row.agentSlug);
        if (!a) return row;
        const skill =
          a.skills.find((s) => s.key === row.key)?.skill ?? row.skill;
        return row.agent === a.name && skill === row.skill
          ? row
          : { ...row, agent: a.name, skill };
      }),
    [raw, agents.bySlug],
  );
  const published = useMemo(() => {
    const active = new Set(catalog.visible.map((map) => map.slug));
    return entries.filter(
      (entry) =>
        active.has(entry.mapSlug) &&
        agents.bySlug.get(entry.agentSlug)?.is_active,
    );
  }, [entries, catalog.visible, agents.bySlug]);
  const [ownership, setOwnership] = useState<{
    uid: string;
    ids: Set<string>;
    problem: string;
  }>();
  const mine = creator && ownership?.uid === creator ? ownership : undefined;
  const managed = profile.active
    ? entries
    : entries.filter((e) => mine?.ids.has(e.id));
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
    if (creator) {
      void supabase()
        .rpc("valobook_my_lineups")
        .then(({ data, error }) => {
          if (request === version.current)
            setOwnership({
              uid: creator,
              ids: new Set<string>(Array.isArray(data) ? data : []),
              problem:
                error || !Array.isArray(data)
                  ? "Chưa tải được lineup của bạn."
                  : "",
            });
        });
    }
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
  }, [creator]);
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
    if (creator)
      setOwnership((prev) => {
        if (prev?.uid !== creator) return prev;
        const ids = new Set(prev.ids);
        ids.add(row.id);
        return { ...prev, ids };
      });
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
        photos,
        entries,
        managed,
        managing: !!creator && !mine,
        accessProblem: mine?.problem ?? "",
        published,
        loading: loading || catalog.loading || agents.loading,
        problem: problem || catalog.problem || agents.problem,
        reload: () => {
          if (catalog.problem) void catalog.reload();
          if (agents.problem) void agents.reload();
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
          {notice.undo && profile.canCreate && (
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
