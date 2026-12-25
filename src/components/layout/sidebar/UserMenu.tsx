import Image from "next/image";
import Link from "next/link";
import { useState, useRef, useEffect } from "react";
import { profile, personal } from "@/constants/navigation";
import Icon from "@/components/ui/Icon";
import s from "./Sidebar.module.css";
export default function UserMenu({ onSelect }: { onSelect?: () => void }) {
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
      {open && (
        <div className={s.accountPanel} id="vb-profile">
          <div>
            {profile.name} · {profile.role}
          </div>
          {personal.map((m) => (
            <Link
              key={m.path}
              href={m.path}
              onClick={() => {
                setOpen(false);
                onSelect?.();
              }}
            >
              <Icon name={m.icon} />
              {m.label}
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
