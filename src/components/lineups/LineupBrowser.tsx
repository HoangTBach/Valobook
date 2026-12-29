"use client";
import Link from "next/link";
import {
  startTransition,
  useOptimistic,
  useState,
  useSyncExternalStore,
} from "react";
import { useSearchParams } from "next/navigation";
import { routes } from "@/constants/routes";
import { useProfile } from "@/hooks/useProfile";
import { useAgents } from "../agents/AgentProvider";
import { useSaved } from "@/hooks/useSaved";
import { emptyFilters, matchesFilters, paginate } from "@/utils/lineups";
import { lineupSearch } from "@/utils/search";
import type { Filters, View } from "@/types/lineup";
import { useLineups } from "./LineupProvider";
import Icon from "@/components/ui/Icon";
import LineupCard from "./LineupCard";
import LineupTable from "./LineupTable";
import LineupFilters from "./LineupFilters";
import s from "./LineupBrowser.module.css";

const compact = "(max-width: 640px)";
function subscribe(fn: () => void) {
  const media = window.matchMedia(compact);
  media.addEventListener("change", fn);
  return () => media.removeEventListener("change", fn);
}
type Props = { savedOnly?: boolean };
export default function LineupBrowser({ savedOnly = false }: Props) {
  const { visible: agents } = useAgents();
  const { ids, toggle, ready } = useSaved();
  const { published: lineups, loading, problem, reload } = useLineups();
  const pending = loading || (savedOnly && !ready);
  const { canCreate } = useProfile();
  const params = useSearchParams();
  const urlQuery = (params.get("q") ?? "").slice(0, 100);
  const [query, setQuery] = useOptimistic(urlQuery);
  const [filters, setFilters] = useState<Filters>(emptyFilters);
  const mode: View =
    params.get("view") === "grid"
      ? "grid"
      : params.get("view") === "list" || urlQuery
        ? "list"
        : "grid";
  const [page, setPage] = useState(1);
  const mobile = useSyncExternalStore(
    subscribe,
    () => window.matchMedia(compact).matches,
    () => false,
  );
  const view = mobile ? "grid" : mode;
  const term = query.trim();
  const search = lineupSearch(term);
  const result = paginate(
    lineups.filter(
      (item) =>
        (!savedOnly || ids.has(item.id)) &&
        matchesFilters(item, filters) &&
        search(item),
    ),
    view,
    page,
  );
  const heading = term
    ? "Kết quả cho “" + term + "”"
    : savedOnly
      ? "Đã lưu"
      : "Tra cứu lineup";
  const noSaved = savedOnly && !ids.size;
  function filter(key: keyof Filters, value: string) {
    setFilters((old) => {
      const next = { ...old, [key]: value };
      if (
        key === "agent" &&
        value &&
        old.skill &&
        !agents
          .find((a) => a.name === value)
          ?.skills.some((k) => k.skill === old.skill)
      )
        next.skill = "";
      return next;
    });
    setPage(1);
  }
  // Đổi bộ lọc ngay trên trang, không tải lại khi đang nhập.
  function updateView(value: string, next: View) {
    const url = new URL(window.location.href);
    if (value) url.searchParams.set("q", value);
    else url.searchParams.delete("q");
    if (next === (value ? "list" : "grid")) url.searchParams.delete("view");
    else url.searchParams.set("view", next);
    setPage(1);
    startTransition(() => {
      setQuery(value);
      window.history.replaceState(null, "", url.pathname + url.search);
    });
  }
  function find(value: string) {
    updateView(value, mode);
  }
  function go(n: number) {
    setPage(n);
    window.scrollTo({ top: 0, behavior: "instant" });
  }
  return (
    <section
      className={s.page}
      aria-busy={pending}
      aria-labelledby="lineup-title"
    >
      <div className={s.heading}>
        <h1 id="lineup-title">{heading}</h1>
        {!pending && !problem && (
          <span className={s.count} role="status">
            {result.total} lineup
          </span>
        )}
        {canCreate && !term && (
          <Link className={s.add} prefetch={false} href={routes.addLineup}>
            <Icon name="plus" size={18} />
            Thêm lineup
          </Link>
        )}
      </div>
      <LineupFilters
        filters={filters}
        change={filter}
        query={query}
        onQuery={find}
        view={view}
        onView={(next) => updateView(query, next)}
      />
      {(mobile || view === "list") && filters.site && (
        <div className={s.chips}>
          <button type="button" onClick={() => filter("site", "")}>
            {filters.site}
            {filters.site !== "Mid" && " Site"}
            <Icon name="close" size={15} />
          </button>
        </div>
      )}
      {problem ? (
        <div className={s.empty} role="alert">
          <Icon name="redo" size={28} />
          <h2>{problem}</h2>
          <button onClick={reload}>Thử lại</button>
        </div>
      ) : pending ? (
        <div className={s.loading} role="status">
          {savedOnly ? "Đang tải danh sách đã lưu…" : "Đang tải lineup…"}
        </div>
      ) : !result.total ? (
        <div className={s.empty}>
          <Icon name={noSaved ? "saved" : "search"} size={30} />
          <h2>{noSaved ? "Chưa có lineup đã lưu" : "Không tìm thấy lineup"}</h2>
          {noSaved ? (
            <Link href={routes.home}>Tra cứu lineup</Link>
          ) : (
            <button
              type="button"
              onClick={() => {
                setFilters(emptyFilters);
                find("");
              }}
            >
              Xóa bộ lọc và từ khóa
            </button>
          )}
        </div>
      ) : (
        <>
          {view === "list" ? (
            <LineupTable
              savedOnly={savedOnly}
              key={result.page}
              items={result.items}
            />
          ) : (
            <div className={s.grid} key={result.page}>
              {result.items.map((item) => (
                <LineupCard
                  savedOnly={savedOnly}
                  key={item.id}
                  item={item}
                  saved={ids.has(item.id)}
                  onToggle={toggle}
                />
              ))}
            </div>
          )}
          <footer className={s.footer}>
            <span>
              {term &&
              result.pages === 1 &&
              lineups.some(
                (item) => item.agent.toLowerCase() === term.toLowerCase(),
              )
                ? result.total + " lineup của " + term
                : "Hiển thị " +
                  result.first +
                  "–" +
                  result.last +
                  " trong " +
                  result.total +
                  " lineup"}
            </span>
            {result.pages > 1 && (
              <nav className={s.pages} aria-label="Phân trang lineup">
                <button
                  type="button"
                  aria-label="Trang trước"
                  disabled={result.page === 1}
                  onClick={() => go(result.page - 1)}
                >
                  ‹
                </button>
                {Array.from({ length: result.pages }, (_, i) => i + 1).map(
                  (n) => (
                    <button
                      type="button"
                      key={n}
                      aria-label={"Trang " + n}
                      aria-current={n === result.page ? "page" : undefined}
                      onClick={() => go(n)}
                    >
                      {n}
                    </button>
                  ),
                )}
                <button
                  type="button"
                  aria-label="Trang sau"
                  disabled={result.page === result.pages}
                  onClick={() => go(result.page + 1)}
                >
                  ›
                </button>
              </nav>
            )}
          </footer>
        </>
      )}
    </section>
  );
}
