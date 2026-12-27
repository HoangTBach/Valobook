"use client";
import { useEffect, useRef, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { routes } from "@/constants/routes";
import MobileNav from "./MobileNav";
import Header from "./header/Header";
import Sidebar from "./sidebar/Sidebar";
import { useSidebar } from "@/hooks/useSidebar";
import s from "./MainLayout.module.css";
export default function MainLayout({ children }: { children: ReactNode }) {
  const path = usePathname();

  const shell = useRef<HTMLDivElement>(null);

  // Chỉ ẩn vạch nháy khi dùng chuột, không can thiệp vào focus hay việc bôi đen.
  useEffect(() => {
    const keyboard = () => shell.current?.removeAttribute("data-pointer");
    document.addEventListener("keydown", keyboard, true);
    return () => document.removeEventListener("keydown", keyboard, true);
  }, []);

  const { narrow, collapsed, drawer, open, onClose, toggle, close } =
    useSidebar();
  if (path === routes.login || path === routes.password) return children;
  if (path === routes.addLineup) return <main>{children}</main>;
  return (
    <div
      ref={shell}
      className={s.shell}
      data-collapsed={!narrow && collapsed}
      onPointerDownCapture={(event) =>
        event.currentTarget.setAttribute("data-pointer", "")
      }
    >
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
        <MobileNav path={path} />
      </div>
    </div>
  );
}
