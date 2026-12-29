import NavigationLink from "../NavigationLink";
import { routes } from "@/constants/routes";
import Image from "next/image";
import { useProfile } from "@/hooks/useProfile";
import { useState, useRef, useEffect } from "react";

import { LogOut } from "lucide-react";
import EditProfile from "./EditProfile";
import Icon from "@/components/ui/Icon";
import s from "./Sidebar.module.css";
export default function UserMenu({ onSelect }: { onSelect?: () => void }) {
  const profile = useProfile();
  const { uid, signOut, ready } = profile;
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(false);
  const account = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open) return;
    const outside = (e: Event) => {
      if (!account.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("focusin", outside);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("focusin", outside);
    };
  }, [open]);
  if (!ready) return <div className={s.account} aria-busy="true" />;
  if (!uid)
    return (
      <div className={s.account}>
        <NavigationLink
          href={routes.login}
          className={s.link + " " + s.loginLink}
          aria-label="Đăng nhập"
          onClick={onSelect}
        >
          <Icon name="agents" />
          <span className={s.label}>Đăng nhập</span>
        </NavigationLink>
      </div>
    );
  return (
    <div
      ref={account}
      className={s.account}
      onKeyDown={(e) => {
        if (e.key === "Escape" && open) {
          e.preventDefault();
          setOpen(false);
          trigger.current?.focus();
        }
      }}
    >
      <button
        type="button"
        ref={trigger}
        className={s.profile}
        aria-expanded={open}
        aria-controls="vb-profile"
        aria-label={"Tài khoản " + profile.name}
        onClick={() => setOpen(!open)}
      >
        <Image
          alt=""
          className={s.avatar}
          src={profile.avatar}
          width={38}
          height={38}
        />
        <span className={s.identity}>
          <strong>{profile.name}</strong>
          <small>{profile.roleLabel}</small>
        </span>
        <Icon name="down" />
      </button>
      <div
        id="vb-profile"
        className={s.accountPanel}
        aria-hidden={!open}
        inert={!open}
      >
        <div className={s.accountInfo}>
          <strong>{profile.name}</strong>
          <span aria-hidden="true"> · </span>
          {profile.roleLabel}
        </div>
        <button
          type="button"
          className={s.menuAction}
          aria-haspopup="dialog"
          onClick={() => {
            setOpen(false);
            setEditing(true);
          }}
        >
          <Icon name="edit" size={16} />
          Chỉnh sửa thông tin
        </button>
        {profile.canCreate && (
          <NavigationLink
            className={s.menuAction}
            href={routes.password}
            onClick={() => {
              setOpen(false);
              onSelect?.();
            }}
          >
            <Icon name="lock" size={16} />
            Đổi mật khẩu
          </NavigationLink>
        )}
        <hr className={s.separator} />
        <button
          type="button"
          className={s.signOut}
          onClick={() => {
            setOpen(false);
            signOut();
            onSelect?.();
          }}
        >
          <LogOut size={16} aria-hidden />
          Đăng xuất
        </button>
      </div>
      {editing && (
        <EditProfile
          close={() => {
            setEditing(false);
            requestAnimationFrame(() =>
              trigger.current?.focus({ preventScroll: true }),
            );
          }}
        />
      )}
    </div>
  );
}
