"use client";
import Link from "next/link";
import Image from "next/image";
import { useState } from "react";
import { Search, X } from "lucide-react";
import Icon from "@/components/ui/Icon";
import { useMaps } from "./MapProvider";
import { useLineups } from "../lineups/LineupProvider";
import shared from "../admin/CatalogTable.module.css";
import CatalogTable, { CatalogStatus } from "../admin/CatalogTable";
import { mapUrl, removeMap, mapError } from "@/lib/supabase/maps";
import type { MapRecord } from "@/types/map";
import { routes } from "@/constants/routes";
import { normalize } from "@/utils/search";
import ListFilter from "../ui/ListFilter";
import { Pager } from "../agents/AgentParts";
import ViewToggle from "../ui/ViewToggle";
import { FilterMenu } from "../lineups/FilterDropdown";
import { Dialog } from "../admin/Dialog";
import a from "../admin/Admin.module.css";
import s from "./Maps.module.css";

export function SearchBox({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <div className={s.search}>
      <Search size={17} />
      <input
        type="search"
        aria-label={label}
        value={value}
        placeholder={label + "…"}
        onChange={(e) => onChange(e.target.value)}
      />
      {value && (
        <button
          aria-label="Xóa tìm kiếm"
          type="button"
          onClick={() => onChange("")}
        >
          <X size={15} />
        </button>
      )}
    </div>
  );
}
export function LoadingMaps() {
  const { problem, reload } = useLineups();
  return (
    <div className={s.loading} role="status">
      {problem || "Đang tải bản đồ…"}
      {problem && (
        <button className={a.secondary} onClick={reload}>
          Thử lại
        </button>
      )}
    </div>
  );
}

// W12 lists the original maps in this order. New maps follow alphabetically.
const mapOrder = new Map(
  [
    "ascent",
    "bind",
    "haven",
    "lotus",
    "icebox",
    "sunset",
    "split",
    "fracture",
    "pearl",
    "abyss",
    "breeze",
    "corrode",
    "summit",
  ].map((slug, index) => [slug, index]),
);

const sorts = [
  "Tên A–Z",
  "Số lượng lineup ↓",
  "Số lượng lineup ↑",
  "Mới nhất",
  "Vừa chỉnh sửa",
];
const siteFilters = ["Tất cả", "2 site", "3 site"];
const statuses = ["Competitive", "Ngoài vòng", "Đã ẩn"];

function siteCount(map: MapRecord) {
  // Mid là khu vực đặt ghim, không phải site đặt Spike.
  return map.sites.filter((site) => site !== "Mid").length;
}

function matchesFilter(map: MapRecord, filter: string) {
  switch (filter) {
    case "2 site":
      return siteCount(map) === 2;
    case "3 site":
      return siteCount(map) === 3;
    case "Competitive":
      return map.is_active && map.is_competitive;
    case "Ngoài vòng":
      return map.is_active && !map.is_competitive;
    case "Đã ẩn":
      return !map.is_active;
    default:
      return true;
  }
}

export default function MapLibrary({ admin = false }: { admin?: boolean }) {
  const { maps } = useMaps();
  const revision = admin
    ? maps
        .map(
          (m) =>
            m.id +
            m.updated_at +
            String(m.is_competitive) +
            String(m.is_active),
        )
        .join("|")
    : "public";
  return <Catalog key={revision} admin={admin} />;
}
function Catalog({ admin }: { admin: boolean }) {
  const { maps, visible, loading, problem, reload } = useMaps();
  const lib = useLineups();
  const [query, setQuery] = useState("");
  const [mode, setMode] = useState("Tất cả");
  const [status, setStatus] = useState("");

  const [sort, setSort] = useState(admin ? "Tên A–Z" : "");
  const [grid, setGrid] = useState(!admin);
  const [page, setPage] = useState(1);
  const [target, setTarget] = useState<MapRecord>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  if (loading || problem || lib.loading || lib.problem) return <LoadingMaps />;
  const source = admin ? maps : visible;

  const counts = new Map<string, number>();
  for (const entry of lib.entries) {
    counts.set(entry.mapSlug, (counts.get(entry.mapSlug) ?? 0) + 1);
  }
  function count(map: MapRecord) {
    return counts.get(map.slug) ?? 0;
  }
  const term = normalize(query);
  const filtered = source
    .filter(
      (m) =>
        matchesFilter(m, mode) &&
        matchesFilter(m, status) &&
        normalize(m.name).includes(term),
    )
    .sort((u, v) => {
      switch (sort) {
        case "Tên A–Z":
          return u.name.localeCompare(v.name, "vi");
        case "Số lượng lineup ↓":
          return count(v) - count(u) || u.name.localeCompare(v.name, "vi");
        case "Số lượng lineup ↑":
          return count(u) - count(v) || u.name.localeCompare(v.name, "vi");
        case "Mới nhất":
          return v.created_at.localeCompare(u.created_at);
        case "Vừa chỉnh sửa":
          return v.updated_at.localeCompare(u.updated_at);
        default:
          return (
            (mapOrder.get(u.slug) ?? mapOrder.size) -
              (mapOrder.get(v.slug) ?? mapOrder.size) ||
            u.name.localeCompare(v.name, "vi")
          );
      }
    });
  const size = grid ? 9 : 8,
    total = Math.ceil(filtered.length / size),
    current = Math.max(1, Math.min(total, page)),
    start = (current - 1) * size;
  const inUse = target && count(target) > 0;
  async function remove() {
    if (!target || busy) return;
    setBusy(true);
    try {
      await removeMap(target);
      setTarget(undefined);
      const refreshed = await reload();
      lib.notify(
        refreshed
          ? "Đã xóa bản đồ " + target.name + "."
          : "Đã xóa bản đồ. Hãy tải lại trang để xem thay đổi.",
      );
    } catch (e) {
      setError(mapError(e));
    } finally {
      setBusy(false);
    }
  }
  function go(n: number) {
    setPage(n);
    window.scrollTo({ top: 0, behavior: "instant" });
  }
  function changeSort(next: string) {
    setSort(next);
    setPage(1);
  }
  const sortMenu = (
    <FilterMenu
      field="sort"
      choices={sorts}
      value={sort}
      onChange={changeSort}
    />
  );
  return (
    <section
      className={`${s.page} ${s.catalog} ${admin ? "" : shared.library}`}
    >
      <header className={s.head}>
        <h1>{admin ? "Quản lý bản đồ" : "Bản đồ"}</h1>
        <span className={s.count}>{source.length} bản đồ</span>
        {admin && (
          <Link className={a.primary} href={routes.addMap}>
            <Icon name="plus" size={18} />
            Thêm bản đồ
          </Link>
        )}
      </header>
      <div
        className={admin ? s.tools : s.tools + " " + shared.toolbar}
        data-admin={admin}
      >
        {admin && (
          <SearchBox
            label="Tìm bản đồ"
            value={query}
            onChange={(q) => {
              setQuery(q);
              setPage(1);
            }}
          />
        )}

        <div className={s.tabs} role="group" aria-label="Lọc bản đồ">
          {siteFilters.map((v) => (
            <button
              key={v}
              type="button"
              aria-pressed={mode === v}
              onClick={() => {
                setMode(v);
                setPage(1);
              }}
            >
              {v}
            </button>
          ))}
        </div>

        {admin && (
          <ListFilter
            className={s.statusFilter}
            label="Trạng thái"
            all="Tất cả trạng thái"
            options={statuses}
            value={status}
            onChange={(v) => {
              setStatus(v);
              setPage(1);
            }}
          />
        )}
        {sortMenu}
        <ViewToggle
          value={grid ? "grid" : "list"}
          onChange={(v) => {
            setGrid(v === "grid");
            setPage(1);
          }}
        />
      </div>
      {!grid ? (
        filtered.length ? (
          <CatalogTable
            key={[current, mode, status, query, sort].join("|")}
            title={admin ? "Quản lý bản đồ" : "Bản đồ"}
            kind="maps"
            headings={["Bản đồ", "Số site", "Vị trí", "Lineup"]}
            rows={filtered.slice(start, start + size).map((m) => ({
              name: m.name,
              href: admin ? routes.editMap(m.id) : routes.map(m.slug),
              image: mapUrl(m.image),
              cells: [
                siteCount(m) + " site",
                m.positions.filter((p) => p.enabled).length + " vị trí",
                count(m) + " lineup",
              ],
              controls: admin
                ? {
                    edit: routes.editMap(m.id),
                    status: (
                      <CatalogStatus
                        active={m.is_active}
                        competitive={m.is_competitive}
                      />
                    ),
                    remove: () => {
                      setError("");
                      setTarget(m);
                    },
                  }
                : undefined,
            }))}
          />
        ) : null
      ) : (
        <div key={String(grid) + current} className={s.cards} data-grid="true">
          {filtered.slice(start, start + size).map((m, i) => (
            <article className={s.card} key={m.id}>
              <Link
                className={s.openCard}
                href={admin ? routes.editMap(m.id) : routes.map(m.slug)}
                aria-label={(admin ? "Chỉnh sửa " : "Tra cứu ") + m.name}
                aria-describedby={`info-${m.id}`}
              >
                <div className={s.banner}>
                  <Image
                    className={s.cover}
                    src={mapUrl(m.image)}
                    alt=""
                    unoptimized
                    loading={i < 6 ? "eager" : "lazy"}
                    fill
                  />
                </div>
                <div className={s.caption}>
                  <h2 title={m.name}>{m.name}</h2>
                  <div id={`info-${m.id}`} className={s.metrics}>
                    <span>{count(m)} lineup</span>
                    <span>{siteCount(m)} site</span>
                    {admin && (
                      <span>
                        {m.positions.filter((p) => p.enabled).length} vị trí
                      </span>
                    )}
                  </div>
                </div>
                {admin && (m.is_competitive || !m.is_active) && (
                  <span
                    className={s.flag}
                    data-hot={m.is_active && m.is_competitive}
                  >
                    {m.is_active ? "Competitive" : "Đã ẩn"}
                  </span>
                )}
                <span className={admin ? s.edit : s.arrow}>
                  <Icon
                    name={admin ? "edit" : "route"}
                    size={admin ? 17 : 20}
                  />
                </span>
              </Link>
              {admin && (
                <button
                  type="button"
                  className={s.delete}
                  aria-label={"Xóa " + m.name}
                  onClick={() => {
                    setError("");
                    setTarget(m);
                  }}
                >
                  <Icon name="trash" size={17} />
                </button>
              )}
            </article>
          ))}
        </div>
      )}
      {!filtered.length && (
        <div className={s.empty}>
          Không có bản đồ phù hợp.
          <button
            onClick={() => {
              setQuery("");
              setMode("Tất cả");
              setStatus("");
              setPage(1);
            }}
          >
            Xóa bộ lọc
          </button>
        </div>
      )}
      <Pager
        page={current}
        total={filtered.length}
        size={size}
        label="bản đồ"
        go={go}
      />
      {target && (
        <Dialog
          title="Xóa bản đồ"
          close={() => setTarget(undefined)}
          width={440}
          busy={busy}
        >
          <h2>
            {inUse ? "Bản đồ đang được sử dụng" : "Xóa " + target.name + "?"}
          </h2>
          <p className={s.tip}>
            {inUse
              ? target.name +
                " có " +
                count(target) +
                " lineup. Bạn có thể tắt hiển thị trong phần chỉnh sửa."
              : "Thao tác này sẽ xóa cả các vị trí của bản đồ và không thể hoàn tác."}
          </p>
          {error && (
            <p className={s.error} role="alert">
              {error}
            </p>
          )}
          <div className={a.end}>
            <button
              disabled={busy}
              className={a.secondary}
              onClick={() => setTarget(undefined)}
            >
              Hủy
            </button>
            {inUse || error ? (
              <Link className={a.primary} href={routes.editMap(target.id)}>
                Chỉnh sửa
              </Link>
            ) : (
              <button className={a.primary} disabled={busy} onClick={remove}>
                Xóa bản đồ
              </button>
            )}
          </div>
        </Dialog>
      )}
    </section>
  );
}
