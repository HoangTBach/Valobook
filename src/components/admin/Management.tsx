"use client";
import Link from "next/link";
import { useState } from "react";
import { routes } from "@/constants/routes";
import type { Filters } from "@/types/lineup";
import type { Entry } from "@/types/management";
import { emptyFilters, matchesFilters, paginate } from "@/utils/lineups";
import { lineupSearch } from "@/utils/search";
import { sortLineups } from "@/utils/management";
import { useProfile } from "@/hooks/useProfile";
import { useLineups } from "@/components/lineups/LineupProvider";
import LineupCard from "../lineups/LineupCard";
import ViewToggle from "../ui/ViewToggle";
import type { View } from "@/types/lineup";
import LineupTable from "@/components/lineups/LineupTable";
import FilterDropdown, {
  FilterMenu,
} from "@/components/lineups/FilterDropdown";
import Icon from "@/components/ui/Icon";
import { DeleteDialog } from "./Dialog";
import s from "./Admin.module.css";
import f from "@/components/lineups/LineupFilters.module.css";
import b from "@/components/lineups/LineupBrowser.module.css";

const sortOrders: Record<string, string> = {
  "Mới nhất": "new",
  "Cũ nhất": "old",
  "Tên A–Z": "name",
  "Vừa sửa": "edited",
};
export default function Management() {
  const { managed: entries } = useLineups();
  const { active } = useProfile();
  const [query, setQuery] = useState(""),
    [sort, setSort] = useState("Mới nhất");
  const [view, setView] = useState<View>("list");
  const [page, setPage] = useState(1);
  const [filters, setFilters] = useState<Filters>(emptyFilters);
  const [deleting, setDeleting] = useState<Entry>();
  const test = lineupSearch(query);
  const filtered = sortLineups(
    entries.filter((row) => matchesFilters(row, filters) && test(row)),
    sortOrders[sort],
  );
  const result = paginate(filtered, view, page);
  function change(field: keyof Filters, value: string) {
    setPage(1);
    setFilters({ ...filters, [field]: value });
  }
  function go(n: number) {
    setPage(n);
    window.scrollTo({ top: 0, behavior: "instant" });
  }
  const start = Math.min(
    Math.max(1, result.page - 2),
    Math.max(1, result.pages - 4),
  );
  return (
    <section className={b.page + " " + s.manage}>
      <div className={b.heading}>
        <h1>{active ? "Quản lý lineup" : "Lineup của tôi"}</h1>
        <span role="status" className={b.count}>
          {result.total} lineup
        </span>
        <Link className={b.add + " " + s.add} href={routes.addLineup}>
          <Icon name="plus" size={18} />
          Thêm lineup
        </Link>
      </div>
      <div className={f.toolbar + " " + s.filters} data-view="list">
        <div className={f.fields}>
          <div className={f.search}>
            <Icon name="search" size={18} />
            <input
              aria-label="Tìm tên lineup"
              value={query}
              maxLength={100}
              placeholder="Tìm tên lineup..."
              onChange={(e) => {
                setQuery(e.target.value);
                setPage(1);
              }}
            />
            {query && (
              <button
                aria-label="Xóa tìm kiếm"
                onClick={() => {
                  setQuery("");
                  setPage(1);
                }}
              >
                <Icon name="close" size={15} />
              </button>
            )}
          </div>
          {(["map", "agent", "side"] as const).map((field) => (
            <FilterDropdown
              admin
              key={field}
              field={field}
              change={change}
              value={filters[field]}
            />
          ))}
        </div>
        <div className={s.displayTools}>
          <FilterMenu
            field="sort"
            choices={Object.keys(sortOrders)}
            value={sort}
            includeDefault={false}
            onChange={(value) => {
              setSort(value);
              setPage(1);
            }}
          />
          <ViewToggle
            value={view}
            onChange={(v) => {
              setView(v);
              setPage(1);
            }}
          />
        </div>
      </div>
      {result.total ? (
        <>
          {view === "grid" ? (
            <div className={b.grid} key={result.page}>
              {result.items.map((item) => (
                <LineupCard
                  key={item.id}
                  item={item}
                  onDelete={(id) =>
                    setDeleting(entries.find((row) => row.id === id))
                  }
                />
              ))}
            </div>
          ) : (
            <LineupTable
              key={result.page}
              items={result.items}
              onDelete={(id) => setDeleting(entries.find((e) => e.id === id))}
            />
          )}
          <footer className={b.footer + " " + s.footer}>
            <span>
              Hiển thị {result.first}–{result.last} trong {result.total} lineup
            </span>
            {result.pages > 1 && (
              <nav className={b.pages} aria-label="Phân trang">
                <button
                  aria-label="Trang trước"
                  disabled={result.page === 1}
                  onClick={() => go(result.page - 1)}
                >
                  ‹
                </button>
                {Array.from(
                  { length: Math.min(5, result.pages) },
                  (_, i) => start + i,
                ).map((n) => (
                  <button
                    key={n}
                    aria-current={n === result.page ? "page" : undefined}
                    onClick={() => go(n)}
                  >
                    {n}
                  </button>
                ))}
                <button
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
      ) : (
        <div className={b.empty}>
          <h2>{entries.length ? "Không tìm thấy lineup" : "Chưa có lineup"}</h2>
          {entries.length > 0 && (
            <button
              onClick={() => {
                setPage(1);
                setFilters(emptyFilters);
                setQuery("");
              }}
            >
              Xóa bộ lọc
            </button>
          )}
        </div>
      )}
      {deleting && (
        <DeleteDialog
          row={deleting}
          close={() => setDeleting(undefined)}
          after={() => setDeleting(undefined)}
        />
      )}
    </section>
  );
}
