import { useLayoutEffect, useRef, type SyntheticEvent } from "react";
import Image from "next/image";
import NavigationLink from "../NavigationLink";
import {
  administration,
  library,
  personal,
  sectionFor,
  type MenuItem,
} from "@/constants/navigation";
import { useSaved } from "@/hooks/useSaved";
import { useProfile } from "@/hooks/useProfile";

import { routes } from "@/constants/routes";
import Icon from "@/components/ui/Icon";
import UserMenu from "./UserMenu";
import SidebarItem from "./SidebarItem";
import PinnedMaps from "./PinnedMaps";
import s from "./Sidebar.module.css";

export default function Sidebar({
  path,
  collapsed = false,
  onClose,
}: {
  path: string;
  collapsed?: boolean;
  onClose?: () => void;
}) {
  const tip = useRef<HTMLSpanElement>(null);
  const active = sectionFor(path);
  const { ids, ready } = useSaved();
  const profile = useProfile();

  const savedCount = ids.size;
  useLayoutEffect(() => {
    if (!ready) return;
    try {
      localStorage.setItem("valobook:saved-count", String(savedCount));
    } catch {
      // Nếu trình duyệt chặn bộ nhớ, số thật vẫn được hiển thị sau khi tải.
    }
  }, [ready, savedCount]);

  function row(item: MenuItem) {
    return (
      <SidebarItem
        key={item.path}
        href={item.path}
        icon={item.icon}
        label={item.label}
        active={active?.path === item.path}
        count={
          item.path === routes.saved
            ? ready
              ? savedCount
              : "pending"
            : undefined
        }
        onSelect={onClose}
      />
    );
  }
  function hideTip() {
    tip.current?.removeAttribute("data-show");
  }
  function showTip(e: SyntheticEvent) {
    if (!collapsed || !tip.current) return;
    const el = (e.target as Element).closest<HTMLElement>("[data-tip]");
    if (!el) return hideTip();
    const b = el.getBoundingClientRect();
    tip.current.textContent = el.dataset.tip ?? "";
    tip.current.style.top = b.y + b.height / 2 + "px";
    tip.current.dataset.show = "true";
  }
  return (
    <aside
      id="vb-sidebar"
      className={s.sidebar}
      aria-label="ValoBook"
      data-mini={collapsed}
      data-admin={profile.active}
    >
      <div className={s.brandRow}>
        <NavigationLink
          href="/"
          onClick={onClose}
          className={s.brand}
          aria-label="ValoBook, trang chủ"
        >
          <Image
            src="/icons/brand.svg"
            width={34}
            height={31}
            alt=""
            unoptimized
          />
          <span className={s.label}>ValoBook</span>
        </NavigationLink>
        {onClose && (
          <button
            type="button"
            aria-label="Đóng menu"
            className={s.dismiss}
            onClick={onClose}
          >
            <Icon name="close" />
          </button>
        )}
      </div>
      <nav
        className={s.scroll}
        aria-label="Điều hướng chính"
        onPointerOver={showTip}
        onFocus={showTip}
        onPointerLeave={hideTip}
        onBlur={hideTip}
        onScroll={hideTip}
        onClick={hideTip}
        onKeyDown={(e) => {
          if (e.key === "Escape") hideTip();
        }}
      >
        <section className={s.group}>
          <h2>Thư viện</h2>
          {library.map(row)}
        </section>
        <section className={s.group}>
          <h2>Cá nhân</h2>
          {personal.map(row)}
          {!profile.ready && (
            <span className={s.link} data-pending="create" aria-disabled="true">
              <Icon name="grid" />
              <span className={s.label}>Lineup của tôi</span>
            </span>
          )}
          {profile.role === "creator" && (
            <SidebarItem
              href={routes.admin}
              label="Lineup của tôi"
              icon="grid"
              active={active?.path === routes.admin}
              onSelect={onClose}
            />
          )}
        </section>
        {(profile.active || !profile.ready) && (
          <section
            className={s.group + " " + s.adminGroup}
            aria-label="Quản trị"
            data-pending={!profile.ready ? "manage" : undefined}
          >
            <h2>Quản trị</h2>
            {administration.map((item) =>
              profile.ready ? (
                row(item)
              ) : (
                <span
                  key={item.path}
                  className={s.link}
                  aria-disabled="true"
                  aria-current={active?.path === item.path ? "page" : undefined}
                >
                  <Icon name={item.icon} />
                  <span className={s.label}>{item.label}</span>
                </span>
              ),
            )}
          </section>
        )}
        <PinnedMaps path={path} onSelect={onClose} />
      </nav>
      {collapsed && <span className={s.tip} aria-hidden="true" ref={tip} />}
      <UserMenu key={profile.uid} onSelect={onClose} />
    </aside>
  );
}
