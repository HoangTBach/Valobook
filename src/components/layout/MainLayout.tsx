"use client";
import { useLayoutEffect, useEffect, useRef, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { itemFor } from "@/constants/search";
import Header from "./header/Header";
import Sidebar from "./sidebar/Sidebar";
import { useLayoutPath } from "@/hooks/useLayoutPath";
import { useSidebar } from "@/hooks/useSidebar";
import s from "./MainLayout.module.css";
export default function MainLayout({ children }: { children: ReactNode }) {
  const path = useLayoutPath();
  const router = useRouter();
  // Chuyển liên kết đã lưu từ bản xem trước cũ sang đường dẫn nội bộ hợp lệ.
  useEffect(() => {
    if (
      window.location.pathname !== "/" ||
      !window.location.hash.startsWith("#/")
    )
      return;
    const destination = itemFor(window.location.hash.slice(1));
    if (destination) router.replace(destination.path);
  }, [router]);
  const lastPath = useRef(path);
  useLayoutEffect(() => {
    if (lastPath.current !== path) {
      lastPath.current = path;
      window.scrollTo({ top: 0, behavior: "instant" });
    }
  }, [path]);
  const { narrow, collapsed, drawer, open, onClose, toggle, close } =
    useSidebar();
  return (
    <div className={s.shell} data-collapsed={!narrow && collapsed}>
      {!narrow && (
        <div className={s.rail}>
          <Sidebar path={path} collapsed={collapsed} />
        </div>
      )}
      <dialog
        className={s.drawer}
        ref={drawer}
        aria-label="Điều hướng"
        onClose={onClose}
        onClick={(e) => {
          if (e.target === e.currentTarget) close();
        }}
      >
        {narrow && <Sidebar path={path} onClose={close} />}
      </dialog>
      <div className={s.workspace}>
        <Header
          path={path}
          expanded={narrow ? open : !collapsed}
          onToggle={toggle}
        />
        <main className={s.content}>{children}</main>
      </div>
    </div>
  );
}
