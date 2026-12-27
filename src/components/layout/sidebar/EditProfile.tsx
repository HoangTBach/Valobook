import { useState, type FormEvent } from "react";
import Image from "next/image";
import { Check } from "lucide-react";
import { Dialog } from "@/components/admin/Dialog";
import { avatars } from "@/components/auth/appearance";
import { useLineups } from "@/components/lineups/LineupProvider";
import { useProfile } from "@/hooks/useProfile";
import a from "@/components/admin/Admin.module.css";
import s from "./EditProfile.module.css";

export default function EditProfile({ close }: { close: () => void }) {
  const profile = useProfile();
  const { notify } = useLineups();
  const [name, setName] = useState(profile.name);
  const [avatar, setAvatar] = useState(
    () =>
      avatars.find((item) => item.src === profile.avatar) ??
      avatars.find((item) => item.id === "jett")!,
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const changed = name.trim() !== profile.name || avatar.src !== profile.avatar;

  async function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!changed || busy || !name.trim()) return;
    setBusy(true);
    setError("");
    try {
      await profile.updateAppearance({ name: name.trim(), avatar: avatar.id });
      close();
      notify("Đã cập nhật thông tin.");
    } catch {
      setBusy(false);
      setError("Chưa lưu được thông tin. Vui lòng thử lại.");
    }
  }

  return (
    <Dialog title="Chỉnh sửa thông tin" close={close} width={448} busy={busy}>
      <form onSubmit={save} className={s.form}>
        <h2>Chỉnh sửa thông tin</h2>
        <div className={s.identity}>
          <Image alt="" src={avatar.src} width={54} height={54} unoptimized />
          <div>
            <strong>{name.trim() || profile.name}</strong>
            <span>{profile.roleLabel}</span>
          </div>
        </div>
        <label className={s.name}>
          <span>
            Tên hiển thị <small aria-hidden="true">{name.length}/40</small>
          </span>
          <input
            value={name}
            required
            disabled={busy}
            maxLength={40}
            aria-label="Tên hiển thị"
            autoComplete="nickname"
            onChange={(e) => {
              setName(e.target.value);
              setError("");
            }}
          />
        </label>
        <fieldset disabled={busy}>
          <legend>
            Ảnh đại diện <small>{avatar.label}</small>
          </legend>
          <div className={s.avatars}>
            {avatars.map((item) => (
              <label key={item.id} title={item.label}>
                <input
                  type="radio"
                  name="avatar"
                  value={item.id}
                  aria-label={item.label}
                  checked={item.id === avatar.id}
                  onChange={() => {
                    setAvatar(item);
                    setError("");
                  }}
                />
                <Image
                  src={item.src}
                  alt=""
                  width={48}
                  height={48}
                  unoptimized
                />
                {item.id === avatar.id && (
                  <Check size={13} strokeWidth={3} aria-hidden />
                )}
              </label>
            ))}
          </div>
        </fieldset>
        {error && (
          <p className={a.error} role="alert">
            {error}
          </p>
        )}
        <div className={a.end}>
          <button
            type="button"
            className={a.secondary}
            onClick={close}
            disabled={busy}
          >
            Hủy
          </button>
          <button
            type="submit"
            className={a.primary}
            disabled={busy || !changed || !name.trim()}
          >
            {busy ? "Đang lưu…" : "Lưu thay đổi"}
          </button>
        </div>
      </form>
    </Dialog>
  );
}
