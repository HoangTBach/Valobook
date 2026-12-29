"use client";
import { useState, useEffect, useSyncExternalStore } from "react";
import Image from "next/image";
import Link from "next/link";
import { Eye, EyeOff } from "lucide-react";
import type { Weapon } from "@/types/weapon";
import type { View } from "@/types/lineup";
import { routes } from "@/constants/routes";
import { categories, aliases, sorts, sortWeapons } from "@/utils/weapons";
import { normalize } from "@/utils/search";
import {
  deleteWeapon,
  toggleWeapon,
  weaponError,
  weaponImage,
} from "@/lib/supabase/weapons";
import { useWeapons } from "./WeaponProvider";
import { Price, WeaponStatus } from "./WeaponParts";
import CatalogTable from "../admin/CatalogTable";
import { SearchBox } from "../maps/MapLibrary";
import { Pager } from "../agents/AgentParts";
import { FilterMenu } from "../lineups/FilterDropdown";
import { Dialog } from "../admin/Dialog";
import Icon from "../ui/Icon";
import ViewToggle from "../ui/ViewToggle";
import a from "../admin/Admin.module.css";
import s from "./Weapons.module.css";

function Card({
  w,

  actions,
}: {
  w: Weapon;

  actions?: React.ReactNode;
}) {
  const body = (
    <>
      <span className={s.art}>
        <Image
          unoptimized
          loading="eager"
          alt=""
          src={weaponImage(w.image)}
          width={512}
          height={164}
          draggable={false}
        />
      </span>
      <span className={s.caption}>
        <span>
          <strong title={w.name}>{w.name}</strong>
          <small>{w.category}</small>
        </span>
        <Price price={w.price} />
      </span>
    </>
  );
  return (
    <article className={s.card} data-hidden={!w.is_active}>
      {w.is_active ? (
        <Link
          href={routes.weapon(w.slug)}
          className={s.open}
          prefetch={false}
          aria-label={"Xem " + w.name}
        >
          {body}
        </Link>
      ) : (
        <div className={s.open}>{body}</div>
      )}
      {actions}
    </article>
  );
}

const featured = [
  "vandal",
  "phantom",
  "operator",
  "sheriff",
  "spectre",
  "odin",
  "guardian",
  "ghost",
  "outlaw",
];
const groups = [
  "Súng trường",
  "Súng ngắm",
  "Súng ngắn",
  "Tiểu liên",
  "Súng máy",
  "Shotgun",
  "Cận chiến",
];
const mobileQuery = "(max-width: 640px)";
function subscribeScreen(update: () => void) {
  const media = window.matchMedia(mobileQuery);
  media.addEventListener("change", update);
  return () => media.removeEventListener("change", update);
}

export default function WeaponLibrary({ admin = false }: { admin?: boolean }) {
  const catalog = useWeapons();
  const small = useSyncExternalStore(
    subscribeScreen,
    () => window.matchMedia(mobileQuery).matches,
    () => false,
  );
  const [category, filter] = useState(""),
    [query, search] = useState(""),
    [status, setStatus] = useState("");
  const [sort, order] = useState(admin ? "Tên A–Z" : ""),
    [view, switchView] = useState<View>(admin ? "list" : "grid"),
    [page, go] = useState(1);
  const [deleting, ask] = useState<Weapon | null>(null);
  const [busy, pending] = useState(""),
    [error, warn] = useState(""),
    [notice, notify] = useState("");
  useEffect(() => {
    if (!notice) return;
    const timeout = window.setTimeout(() => notify(""), 3000);
    return () => window.clearTimeout(timeout);
  }, [notice]);
  if (catalog.loading || catalog.problem) return <WeaponStatus />;
  const items = admin ? catalog.items : catalog.visible;
  const term = normalize(query);
  const list = sortWeapons(
    items.filter(
      (w) =>
        (!category || category === w.category) &&
        (!status || w.is_active === (status === "Hiển thị")) &&
        normalize([w.name, w.category, aliases[w.category]].join(" ")).includes(
          term,
        ),
    ),
    sort,
  );
  if (!admin && !category && !sort) {
    const rank = (w: Weapon) =>
      featured.includes(w.slug) ? featured.indexOf(w.slug) : featured.length;
    list.sort((a, b) => rank(a) - rank(b));
  }
  const size = view === "list" || admin ? 8 : small ? 6 : 9;
  const current = Math.min(page, Math.ceil(list.length / size) || 1);
  const select = (setter: (v: string) => void) => (v: string) => {
    setter(v);
    go(1);
  };
  function clear() {
    filter("");
    setStatus("");
    search("");
    go(1);
  }
  function message(value: string) {
    notify(value);
    warn("");
  }
  async function act(w: Weapon, remove = false) {
    if (busy) return;
    pending(w.slug);
    message("");
    try {
      if (remove) {
        await deleteWeapon(w);
        catalog.sync(w, true);
        ask(null);
        message("Đã xóa " + w.name + ".");
      } else {
        const saved = await toggleWeapon(w);
        catalog.sync(saved);
        message((saved.is_active ? "Đã hiển thị " : "Đã ẩn ") + w.name + ".");
      }
    } catch (e) {
      warn(weaponError(e));
    } finally {
      pending("");
    }
  }
  function visibility(w: Weapon) {
    return (
      <button
        className={s.visibility}
        role="switch"
        aria-checked={w.is_active}
        aria-label={"Hiển thị " + w.name}
        title={(w.is_active ? "Ẩn " : "Hiện ") + w.name}
        disabled={!!busy}
        onClick={() => act(w)}
      >
        {w.is_active ? <Eye size={15} /> : <EyeOff size={15} />}
        <span>{w.is_active ? "Hiển thị" : "Đã ẩn"}</span>
      </button>
    );
  }
  function actions(w: Weapon) {
    return (
      <div className={s.actions}>
        {visibility(w)}
        <Link
          href={routes.editWeapon(w.slug)}
          aria-label={"Chỉnh sửa " + w.name}
          title="Chỉnh sửa"
        >
          <Icon name="edit" size={16} />
        </Link>
        <button
          aria-label={"Xóa " + w.name}
          title="Xóa"
          disabled={!!busy}
          onClick={() => {
            message("");
            ask(w);
          }}
        >
          <Icon name="trash" size={16} />
        </button>
      </div>
    );
  }
  const sorting = (
    <FilterMenu
      field="sort"
      choices={admin ? [...sorts, "Vừa chỉnh sửa"] : sorts}
      value={sort}
      onChange={select(order)}
    />
  );
  return (
    <section className={s.page} data-admin={admin}>
      <header className={s.head}>
        <h1>{admin ? "Quản lý vũ khí" : "Kho vũ khí"}</h1>
        <span className={s.badge}>{list.length} vũ khí</span>
        {admin && (
          <Link
            className={a.primary}
            href={routes.addWeapon}
            aria-label="Thêm vũ khí"
          >
            <Icon name="plus" size={18} />
            <span>Thêm vũ khí</span>
          </Link>
        )}
        {!admin && sorting}
      </header>
      <div className={s.filters}>
        {admin ? (
          <>
            <SearchBox
              label="Tìm vũ khí"
              value={query}
              onChange={select(search)}
            />
            <FilterMenu
              field="weapon"
              choices={categories}
              value={category}
              onChange={select(filter)}
            />
            <FilterMenu
              field="status"
              choices={["Hiển thị", "Đã ẩn"]}
              value={status}
              onChange={select(setStatus)}
            />
          </>
        ) : small ? (
          <>
            <FilterMenu
              field="weapon"
              choices={groups}
              value={category}
              onChange={select(filter)}
            />
            <span className={s.range}>
              {list.length ? (current - 1) * size + 1 : 0}–
              {Math.min(current * size, list.length)} trong {list.length}
            </span>
          </>
        ) : (
          <div className={s.pills} aria-label="Loại vũ khí" role="group">
            {["", ...groups].map((c) => (
              <button
                key={c}
                aria-pressed={category === c}
                onClick={() => select(filter)(c)}
              >
                {c || "Tất cả"}
              </button>
            ))}
          </div>
        )}
        {admin && sorting}
        <ViewToggle
          value={view}
          onChange={(v) => {
            switchView(v);
            go(1);
          }}
        />
      </div>
      {list.length ? (
        admin && view === "list" ? (
          <CatalogTable
            key={current}
            title="Quản lý vũ khí"
            kind="weapons"
            headings={["Vũ khí", "Loại vũ khí", "Giá mua", "Băng đạn"]}
            rows={list.slice((current - 1) * size, current * size).map((w) => ({
              name: w.name,
              href: w.is_active
                ? routes.weapon(w.slug)
                : routes.editWeapon(w.slug),
              image: weaponImage(w.image),
              cells: [
                w.category,
                <Price key="price" price={w.price} />,
                w.magazine ? w.magazine + " viên" : "—",
              ],
              controls: {
                edit: routes.editWeapon(w.slug),
                status: visibility(w),
                remove: () => {
                  message("");
                  ask(w);
                },
                busy: !!busy,
              },
            }))}
          />
        ) : (
          <div
            className={s.results}
            key={[category, status, view, current, sort, query].join("|")}
          >
            <div className={view === "list" ? s.list : s.grid}>
              {list.slice((current - 1) * size, current * size).map((w) => (
                <Card key={w.slug} w={w} actions={admin ? actions(w) : null} />
              ))}
            </div>
          </div>
        )
      ) : (
        <div className={s.state}>
          {category || query || status ? (
            <>
              <span>Không tìm thấy vũ khí phù hợp.</span>
              <button onClick={clear}>Xóa bộ lọc</button>
            </>
          ) : (
            "Chưa có vũ khí."
          )}
        </div>
      )}
      <Pager
        page={current}
        size={size}
        total={list.length}
        label="vũ khí"
        go={(n) => {
          go(n);
          window.scrollTo({ top: 0 });
        }}
      />
      {deleting && (
        <Dialog
          title="Xóa vũ khí"
          busy={!!busy}
          close={() => {
            ask(null);
            warn("");
          }}
          width={460}
        >
          <div className={a.emblem}>
            <Icon name="trash" />
          </div>
          <h2 className={a.deleteTitle}>Xóa {deleting.name}?</h2>
          <p className={a.deleteText}>
            Vũ khí và thông số sẽ bị xóa vĩnh viễn. Bạn có thể ẩn vũ khí nếu
            muốn giữ lại dữ liệu.
          </p>
          {error && (
            <p role="alert" className={a.error}>
              {error}
            </p>
          )}
          <div className={a.end}>
            <button
              className={a.secondary}
              disabled={!!busy}
              onClick={() => {
                ask(null);
                warn("");
              }}
            >
              Hủy
            </button>
            <button
              className={a.primary}
              disabled={!!busy}
              onClick={() => act(deleting, true)}
            >
              {busy ? "Đang xóa…" : "Xóa vũ khí"}
            </button>
          </div>
        </Dialog>
      )}
      {!deleting && (notice || error) && (
        <div
          className={"vb-notice " + s.notice}
          role={error ? "alert" : "status"}
        >
          {error || notice}
          {error && (
            <button
              onClick={() => {
                message("");
                void catalog.reload();
              }}
            >
              Tải lại
            </button>
          )}
          <button aria-label="Đóng thông báo" onClick={() => message("")}>
            ×
          </button>
        </div>
      )}
    </section>
  );
}
