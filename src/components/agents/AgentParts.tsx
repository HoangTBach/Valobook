import Image from "next/image";
import type { Agent } from "@/types/agent";
import { agentUrl } from "@/lib/supabase/agents";
import { useAgents } from "./AgentProvider";
import { useLineups } from "../lineups/LineupProvider";
import s from "./Agents.module.css";

export function AgentArt({ a }: { a: Agent }) {
  return (
    <span
      className={s.art}
      style={{
        backgroundImage:
          "linear-gradient(" + a.color + ",var(--color-bg-surface))",
      }}
    >
      <span aria-hidden>{a.name}</span>
      <Image
        loading="eager"
        width={478}
        height={434}
        src={agentUrl(a.portrait)}
        alt=""
        draggable={false}
        unoptimized
      />
    </span>
  );
}
export function AgentStatus() {
  const roster = useAgents(),
    lineups = useLineups();
  const problem = roster.problem || lineups.problem;
  return (
    <div className={s.state} role="status">
      {problem || "Đang tải đặc vụ…"}
      {problem && (
        <button
          onClick={() => {
            lineups.reload();
          }}
        >
          Thử lại
        </button>
      )}
    </div>
  );
}
export function Pager({
  page,
  total,
  size,
  label,
  go,
}: {
  page: number;
  total: number;
  size: number;
  label: string;
  go: (n: number) => void;
}) {
  const pages = Math.ceil(total / size),
    start = Math.max(1, Math.min(pages - 3, page - 1));
  return (
    <footer className={s.footer}>
      <span>
        Hiển thị {total ? (page - 1) * size + 1 : 0}–
        {Math.min(total, page * size)} trong {total} {label}
      </span>
      {pages > 1 && (
        <nav aria-label="Phân trang">
          <button
            aria-label="Trang trước"
            disabled={page === 1}
            onClick={() => go(page - 1)}
          >
            ‹
          </button>
          {Array.from({ length: Math.min(pages, 4) }, (_, i) => start + i).map(
            (n) => (
              <button
                key={n}
                aria-current={n === page ? "page" : undefined}
                aria-label={"Trang " + n}
                onClick={() => go(n)}
              >
                {n}
              </button>
            ),
          )}
          <button
            aria-label="Trang sau"
            disabled={page === pages}
            onClick={() => go(page + 1)}
          >
            ›
          </button>
        </nav>
      )}
    </footer>
  );
}
