import Image from "next/image";
import { useProfile } from "@/hooks/useProfile";
import { useState, useRef, useEffect } from "react";
import { profile } from "@/constants/navigation";
import Icon from "@/components/ui/Icon";
import s from "./Sidebar.module.css";
export default function UserMenu({ onSelect }: { onSelect?: () => void }) {
  const { active, signIn, signOut } = useProfile();
  const [open, setOpen] = useState(false);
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
  if (!active)
    return (
      <div className={s.account}>
        <button
          type="button"
          className={s.link}
          aria-label="Đăng nhập"
          title="Đăng nhập bằng tài khoản mẫu"
          onClick={() => {
            signIn();
            onSelect?.();
          }}
        >
          <Icon name="agents" />
          <span className={s.label}>Đăng nhập</span>
        </button>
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
          <small>{profile.role}</small>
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
          {profile.role}
        </div>
        <button
          type="button"
          className={s.signOut}
          onClick={() => {
            setOpen(false);
            signOut();
            onSelect?.();
          }}
        >
          Đăng xuất
        </button>
      </div>
    </div>
  );
}
