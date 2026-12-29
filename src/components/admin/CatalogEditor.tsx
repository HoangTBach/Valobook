import { useState, type FormEvent, type ReactNode } from "react";
import Link from "next/link";
import { Dialog } from "./Dialog";
import Icon from "../ui/Icon";
import a from "./Admin.module.css";
import s from "./CatalogEditor.module.css";

type Props = {
  label: string;
  back: string;
  editing: boolean;
  busy: boolean;
  error: string;
  onSubmit: (e: FormEvent<HTMLFormElement>) => void;
  children: ReactNode;
};
export default function CatalogEditor({
  label,
  back,
  editing,
  busy,
  error,
  onSubmit,
  children,
}: Props) {
  const [dirty, mark] = useState(false);
  const [confirm, ask] = useState(false);
  return (
    <>
      <form
        className={s.page}
        onSubmit={onSubmit}
        onChange={() => mark(true)}
        onClick={(e) => {
          if (
            e.target instanceof Element &&
            e.target.closest('[role="option"],[role="switch"],[data-change]')
          )
            mark(true);
        }}
      >
        <header className={s.head}>
          <div>
            <Link
              href={back}
              aria-label={"Về quản lý " + label}
              onNavigate={(e) => {
                if (busy || dirty) e.preventDefault();
                if (!busy && dirty) ask(true);
              }}
            >
              <Icon name="back" size={20} />
            </Link>
            <h1>
              {editing ? "Chỉnh sửa " : "Thêm "}
              {label}
            </h1>
            <button disabled={busy} type="submit" className={a.primary}>
              <Icon name="save" size={17} />
              {busy ? "Đang lưu…" : editing ? "Lưu thay đổi" : "Lưu " + label}
            </button>
          </div>
          {error && (
            <p role="alert" className={a.error}>
              {error}
            </p>
          )}
        </header>
        <fieldset disabled={busy} className={s.panels}>
          {children}
        </fieldset>
      </form>
      {confirm && (
        <Dialog
          title="Bỏ thay đổi"
          width={440}
          close={() => ask(false)}
          busy={false}
        >
          <h2 className={a.deleteTitle}>Bỏ thay đổi?</h2>
          <p className={a.deleteText}>
            Các thay đổi chưa lưu sẽ mất khi quay về danh sách.
          </p>
          <div className={a.end}>
            <button className={a.secondary} onClick={() => ask(false)}>
              Tiếp tục sửa
            </button>
            <Link
              href={back}
              replace
              className={a.primary}
              onClick={() => ask(false)}
            >
              Bỏ thay đổi
            </Link>
          </div>
        </Dialog>
      )}
    </>
  );
}

export function EditorPanel({
  icon,
  title,
  children,
}: {
  icon: "agents" | "target" | "weapons" | "sliders";
  title: string;
  children: ReactNode;
}) {
  return (
    <section className={s.panel}>
      <h2>
        <Icon name={icon} size={20} />
        {title}
      </h2>
      {children}
    </section>
  );
}

export function Visibility({
  label,
  active,
  toggle,
}: {
  label: string;
  active: boolean;
  toggle: (a: boolean) => void;
}) {
  return (
    <button
      className={s.toggle}
      aria-label={label}
      type="button"
      role="switch"
      aria-checked={active}
      onClick={() => toggle(!active)}
    >
      <span>
        {label}
        <small>
          {active
            ? "Mọi người có thể xem và tìm kiếm."
            : "Chỉ hiển thị trong trang quản lý."}
        </small>
      </span>
      <i />
    </button>
  );
}
