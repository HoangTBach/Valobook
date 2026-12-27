import { useEffect, useRef, useState, type ReactNode } from "react";
import { lineupMessage } from "@/lib/supabase/lineups";
import Icon from "@/components/ui/Icon";
import { useLineups } from "@/components/lineups/LineupProvider";
import type { Entry } from "@/types/management";
import s from "./Admin.module.css";
export function Dialog({
  title,
  close,
  width = 560,
  children,
  busy = false,
}: {
  title: string;
  close: () => void;
  children: ReactNode;
  width?: number;
  busy?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = ref.current!;
    el.showModal();
    return () => el.close();
  }, []);
  return (
    <dialog
      ref={ref}
      className={s.modal}
      style={{ width }}
      aria-label={title}
      onCancel={(e) => {
        e.stopPropagation();
        e.preventDefault();
        if (!busy) close();
      }}
      onClick={(e) => {
        if (!busy && e.target === e.currentTarget) close();
      }}
    >
      <div className={s.inset}>
        <button
          type="button"
          className={s.close}
          onClick={close}
          disabled={busy}
          aria-label="Đóng"
        >
          <Icon name="close" size={21} />
        </button>
        {children}
      </div>
    </dialog>
  );
}
export function DeleteDialog({
  row,
  close,
  after,
}: {
  row: Entry;
  close: () => void;
  after: () => void;
}) {
  const { remove } = useLineups();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function confirm() {
    setBusy(true);
    try {
      await remove(row);
      after();
    } catch (e) {
      setError(lineupMessage(e, "Không xóa được lineup."));
      setBusy(false);
    }
  }
  return (
    <Dialog title="Xóa lineup" close={close} busy={busy} width={476}>
      <div className={s.emblem}>
        <Icon name="trash" size={21} />
      </div>
      <h2 className={s.deleteTitle}>Xóa lineup này?</h2>
      <p className={s.deleteText}>
        “{row.goal}” của {row.agent} sẽ bị xóa khỏi thư viện và danh sách đã
        lưu.
      </p>
      {error && (
        <p role="alert" className={s.error}>
          {error}
        </p>
      )}
      <div className={s.end}>
        <button className={s.secondary} disabled={busy} onClick={close}>
          <Icon name="close" size={16} /> Hủy
        </button>
        <button className={s.primary} disabled={busy} onClick={confirm}>
          <Icon name="trash" size={17} />
          {busy ? "Đang xóa…" : "Xóa lineup"}
        </button>
      </div>
    </Dialog>
  );
}
