"use client";

import { useState, useEffect, useRef, type FormEvent } from "react";
import {
  Eye,
  EyeOff,
  ShieldCheck,
  UserRoundPlus,
  LockKeyhole,
  LockKeyholeOpen,
} from "lucide-react";
import { normalize } from "@/utils/search";
import {
  listUsers,
  changeAccess,
  createCreator,
  type ManagedUser,
} from "@/lib/supabase/users";
import { useLineups } from "../lineups/LineupProvider";
import { Pager } from "../agents/AgentParts";
import { SearchBox } from "../maps/MapLibrary";
import { FilterMenu } from "../lineups/FilterDropdown";
import { Dialog } from "./Dialog";
import a from "./Admin.module.css";
import s from "./UserManagement.module.css";

const status = (row: ManagedUser) =>
  row.enabled ? "Đang hoạt động" : "Đã tạm khóa";
const role = (row: ManagedUser) =>
  row.role === "super_admin" ? "Quản trị viên" : "Cộng tác viên";
const pageSize = 8;

function UserDialog({
  row,
  close,
  complete,
}: {
  row: ManagedUser | null;
  close: () => void;
  complete: (message: string) => void;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [visible, show] = useState(false);
  const title = row
    ? row.enabled
      ? "Tạm khóa quyền quản lý"
      : "Mở lại quyền quản lý"
    : "Tạo tài khoản";
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    const data = new FormData(e.currentTarget);
    const name = String(data.get("name") ?? "").trim(),
      email = String(data.get("email") ?? "").trim(),
      password = String(data.get("password") ?? "");
    if (
      !row &&
      (!name ||
        password.trim().length < 8 ||
        new TextEncoder().encode(password).length > 72)
    ) {
      setError("Nhập tên và mật khẩu từ 8 ký tự, tối đa 72 byte.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      if (row) await changeAccess(row);
      else await createCreator(name, email, password);
      complete(
        row
          ? row.enabled
            ? "Đã tạm khóa quyền quản lý."
            : "Đã mở lại quyền quản lý."
          : "Đã tạo tài khoản cho " + name + ".",
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không thể lưu thay đổi.");
      setBusy(false);
    }
  }
  return (
    <Dialog title={title} close={close} busy={busy} width={474}>
      <form onSubmit={submit} className={s.form}>
        <div className={a.emblem}>
          {row ? (
            row.enabled ? (
              <LockKeyhole size={21} />
            ) : (
              <LockKeyholeOpen size={21} />
            )
          ) : (
            <UserRoundPlus size={22} />
          )}
        </div>
        <h2 className={a.deleteTitle}>{title}</h2>
        {row ? (
          <p className={a.deleteText}>
            <b>{row.name}</b>
            {row.enabled
              ? " sẽ không thể thêm, sửa hoặc xóa lineup. Các lineup đã đăng vẫn hiển thị."
              : " sẽ có thể tiếp tục quản lý lineup của mình."}
          </p>
        ) : (
          <>
            <p className={s.note}>
              Cộng tác viên chỉ được tạo và quản lý lineup của mình.
            </p>
            <label>
              Tên hiển thị
              <input
                type="text"
                name="name"
                autoComplete="off"
                required
                maxLength={40}
                placeholder="Nhập tên người dùng"
              />
            </label>
            <label>
              Email
              <input
                type="email"
                name="email"
                autoComplete="off"
                required
                maxLength={254}
                placeholder="ten@example.com"
              />
            </label>
            <label htmlFor="creator-password">Mật khẩu ban đầu</label>
            <div className={s.password}>
              <input
                id="creator-password"
                name="password"
                required
                minLength={8}
                maxLength={72}
                type={visible ? "text" : "password"}
                autoComplete="new-password"
                placeholder="Ít nhất 8 ký tự"
              />
              <button
                type="button"
                aria-label={visible ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
                onClick={() => show(!visible)}
              >
                {visible ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
            <small>
              Gửi mật khẩu riêng cho người dùng và nhắc họ đổi mật khẩu sau khi
              đăng nhập.
            </small>
          </>
        )}
        {error && (
          <p role="alert" className={a.error}>
            {error}
          </p>
        )}
        <div className={a.end}>
          <button
            className={a.secondary}
            type="button"
            disabled={busy}
            onClick={close}
          >
            Hủy
          </button>
          <button type="submit" className={a.primary} disabled={busy}>
            {busy
              ? "Đang lưu…"
              : row
                ? row.enabled
                  ? "Tạm khóa"
                  : "Mở khóa"
                : "Tạo tài khoản"}
          </button>
        </div>
      </form>
    </Dialog>
  );
}

export default function UserManagement() {
  const { notify } = useLineups();
  const [users, setUsers] = useState<ManagedUser[]>();
  const [error, setError] = useState(false);
  const [query, search] = useState("");
  const [state, filter] = useState("");
  const [page, go] = useState(1);
  const [dialog, open] = useState<ManagedUser | null | undefined>();
  const generation = useRef(0);
  async function load() {
    const request = ++generation.current;
    try {
      const rows = await listUsers();
      if (request === generation.current) {
        setUsers(rows);
        setError(false);
      }
    } catch {
      if (request === generation.current) setError(true);
    }
  }
  useEffect(() => {
    void Promise.resolve().then(load);
  }, []);
  const q = normalize(query.trim());
  const rows = (users ?? []).filter(
    (u) =>
      (!state || status(u) === state) &&
      normalize(u.name + " " + u.email).includes(q),
  );
  const current = Math.min(page, Math.ceil(rows.length / pageSize) || 1);
  return (
    <section className={s.page}>
      <header>
        <h1>Quản lý người dùng</h1>
        {users && <span>{users.length} tài khoản</span>}
        <button
          className={a.primary}
          onClick={() => open(null)}
          disabled={!users || error}
        >
          <UserRoundPlus size={17} />
          Tạo tài khoản
        </button>
      </header>
      <div className={s.tools}>
        <SearchBox
          label="Tìm theo tên hoặc email"
          value={query}
          onChange={(v) => {
            search(v);
            go(1);
          }}
        />
        <FilterMenu
          field="status"
          choices={["Đang hoạt động", "Đã tạm khóa"]}
          value={state}
          onChange={(v) => {
            filter(v);
            go(1);
          }}
        />
      </div>
      {error ? (
        <div role="alert" className={s.empty}>
          Chưa tải được danh sách. <button onClick={load}>Thử lại</button>
        </div>
      ) : !users ? (
        <p className={s.empty} role="status">
          Đang tải người dùng…
        </p>
      ) : !rows.length ? (
        <div className={s.empty}>
          Không tìm thấy người dùng.{" "}
          <button
            onClick={() => {
              search("");
              filter("");
              go(1);
            }}
          >
            Xóa bộ lọc
          </button>
        </div>
      ) : (
        <div className={s.frame}>
          <table aria-label="Danh sách người dùng">
            <thead>
              <tr>
                {[
                  "Người dùng",
                  "Vai trò",
                  "Lineup",
                  "Trạng thái",
                  "Thao tác",
                ].map((t) => (
                  <th key={t}>{t}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows
                .slice((current - 1) * pageSize, current * pageSize)
                .map((row) => (
                  <tr key={row.id}>
                    <td>
                      <div className={s.person}>
                        <span aria-hidden>
                          {row.name.slice(0, 1).toUpperCase()}
                        </span>
                        <div>
                          <strong>{row.name}</strong>
                          <small>{row.email}</small>
                        </div>
                      </div>
                    </td>
                    <td>
                      <span className={s.role}>
                        {row.role === "super_admin" && (
                          <ShieldCheck size={16} />
                        )}
                        {role(row)}
                      </span>
                    </td>
                    <td>
                      {row.total} <span className={s.mobile}>lineup</span>
                    </td>
                    <td>
                      <span className={s.status} data-enabled={row.enabled}>
                        {status(row)}
                      </span>
                    </td>
                    <td>
                      {row.role === "super_admin" ? (
                        <span className={s.owner}>Chủ sở hữu</span>
                      ) : (
                        <button
                          type="button"
                          className={s.action}
                          onClick={() => open(row)}
                          aria-label={
                            (row.enabled ? "Tạm khóa " : "Mở khóa ") + row.name
                          }
                        >
                          {row.enabled ? (
                            <LockKeyhole size={15} />
                          ) : (
                            <LockKeyholeOpen size={15} />
                          )}
                          {row.enabled ? "Tạm khóa" : "Mở khóa"}
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      )}
      {users && !error && (
        <Pager
          page={current}
          total={rows.length}
          size={pageSize}
          label="tài khoản"
          go={go}
        />
      )}
      {dialog !== undefined && (
        <UserDialog
          row={dialog}
          close={() => open(undefined)}
          complete={(text) => {
            open(undefined);
            notify(text);
            if (!dialog) {
              search("");
              filter("");
              go(1);
            }
            void load();
          }}
        />
      )}
    </section>
  );
}
