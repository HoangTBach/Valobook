"use client";
import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  Link2,
  LockKeyhole,
  Mail,
  MailCheck,
  ShieldAlert,
} from "lucide-react";
import { routes } from "@/constants/routes";
import { useProfile } from "@/hooks/useProfile";
import { supabase, configured } from "@/lib/supabase/client";
import { authMessage, validatePassword } from "@/utils/account";
import type { Recovery } from "@/lib/supabase/recovery";
import s from "./AuthScreen.module.css";

type Mode = "password" | "link" | "reset";
const states = {
  password: {
    title: "Đăng nhập",
    text: "Dùng tài khoản ValoBook đã được cấp cho bạn.",
    button: "Đăng nhập",
  },
  link: {
    title: "Đăng nhập bằng liên kết",
    text: "Nhận liên kết đăng nhập một lần qua email của bạn.",
    button: "Gửi liên kết đăng nhập",
  },
  reset: {
    title: "Quên mật khẩu?",
    text: "Nhập email của tài khoản để nhận liên kết đặt lại mật khẩu.",
    button: "Gửi liên kết đặt lại",
  },
};
function Frame({ children }: { children: ReactNode }) {
  return (
    <main className={s.screen}>
      <header className={s.header}>
        <Link href="/" aria-label="Trang chủ ValoBook" className={s.brand}>
          <Image
            src="/icons/brand.svg"
            alt=""
            width={34}
            height={30}
            unoptimized
          />
          ValoBook
        </Link>
        <Link className={s.back} href="/">
          <ArrowLeft size={17} />
          Về thư viện
        </Link>
      </header>
      <div className={s.stage}>
        <div className={s.card}>
          <div className={s.scene}>
            <Image
              src="/images/auth/valobook.webp"
              alt=""
              fill
              unoptimized
              loading="eager"
              className={s.artwork}
            />
          </div>
          <section className={s.formArea}>
            <div className={s.inner}>{children}</div>
          </section>
        </div>
      </div>
    </main>
  );
}

function PasswordField({
  id,
  label,
  value,
  onChange,
  current = false,
  extra,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (v: string) => void;
  current?: boolean;
  extra?: ReactNode;
}) {
  const [visible, toggle] = useState(false);
  return (
    <div className={s.field}>
      <div className={s.row}>
        <label htmlFor={id}>{label}</label>
        {extra}
      </div>
      <div className={s.input}>
        <LockKeyhole size={17} />
        <input
          id={id}
          name={id}
          type={visible ? "text" : "password"}
          required
          autoComplete={current ? "current-password" : "new-password"}
          placeholder={
            current
              ? "Nhập mật khẩu"
              : id === "confirm"
                ? "Nhập lại mật khẩu"
                : "Ít nhất 8 ký tự"
          }
          value={value}
          onChange={(e) => onChange(e.target.value)}
        />
        <button
          type="button"
          aria-label={(visible ? "Ẩn " : "Hiện ") + label.toLowerCase()}
          aria-pressed={visible}
          onClick={() => toggle(!visible)}
        >
          {visible ? <EyeOff size={18} /> : <Eye size={18} />}
        </button>
      </div>
    </div>
  );
}
function EmailLogin({ initial = "password" }: { initial?: Mode }) {
  const [mode, setMode] = useState<Mode>(initial);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  function switchMode(next: Mode) {
    setPassword("");
    setError("");
    setSent(false);
    setMode(next);
  }
  async function login(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    const address = email.trim();
    try {
      const auth = supabase().auth;
      if (mode === "password") {
        const { error } = await auth.signInWithPassword({
          email: address,
          password,
        });
        if (error) {
          setError(authMessage(error.code, error.status));
          return;
        }
        setPassword("");
      } else {
        const { error } =
          mode === "reset"
            ? await auth.resetPasswordForEmail(address, {
                redirectTo: window.location.origin + routes.password,
              })
            : await auth.signInWithOtp({
                email: address,
                options: {
                  shouldCreateUser: false,
                  emailRedirectTo: window.location.origin + routes.login,
                },
              });
        if (error?.code === "over_email_send_rate_limit") {
          setError(
            "Đã đạt giới hạn gửi email. Hãy kiểm tra hộp thư và chờ khoảng một giờ trước khi yêu cầu lại.",
          );
          return;
        }
        // Không tiết lộ địa chỉ nào đã có tài khoản.
        if (
          error &&
          !["otp_disabled", "user_not_found", "signup_disabled"].includes(
            error.code ?? "",
          )
        ) {
          setError(authMessage(error.code, error.status));
          return;
        }
        setSent(true);
      }
    } catch {
      setError(authMessage(undefined, 0));
    } finally {
      setBusy(false);
    }
  }
  if (sent)
    return (
      <div className={s.result} role="status">
        <MailCheck className={s.success} size={36} />
        <h1>Kiểm tra hộp thư</h1>
        <p>
          Nếu <strong>{email.trim()}</strong> có tài khoản, bạn sẽ nhận được
          liên kết {mode === "reset" ? "đặt lại mật khẩu" : "đăng nhập"}. Hãy mở
          thư trên cùng trình duyệt và thiết bị này.
        </p>
        <button className={s.secondary} onClick={() => switchMode("password")}>
          <ArrowLeft size={16} />
          Quay lại đăng nhập
        </button>
      </div>
    );
  return (
    <>
      <h1>{states[mode].title}</h1>
      <p>{states[mode].text}</p>
      <form className={s.form} onSubmit={login} aria-busy={busy}>
        <div className={s.field}>
          <label htmlFor="email">Email</label>
          <div className={s.input}>
            <Mail size={18} />
            <input
              id="email"
              name="email"
              type="email"
              autoComplete="username"
              autoCapitalize="none"
              spellCheck={false}
              required
              maxLength={254}
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                setError("");
              }}
              placeholder="ban@example.com"
            />
          </div>
        </div>
        {mode === "password" && (
          <PasswordField
            id="password"
            label="Mật khẩu"
            value={password}
            current
            onChange={(v) => {
              setPassword(v);
              setError("");
            }}
            extra={
              <button
                className={s.text}
                type="button"
                disabled={busy}
                onClick={() => switchMode("reset")}
              >
                Quên mật khẩu?
              </button>
            }
          />
        )}
        {error && (
          <p role="alert" className={s.alert}>
            {error}
          </p>
        )}
        <button className={s.primary} disabled={busy} type="submit">
          {busy ? "Đang xử lý…" : states[mode].button}
          {!busy && <ArrowRight size={18} />}
        </button>
      </form>
      {mode === "password" ? (
        <>
          <div className={s.or}>hoặc</div>
          <button
            className={s.secondary}
            disabled={busy}
            onClick={() => switchMode("link")}
          >
            <Link2 size={19} />
            Đăng nhập bằng liên kết
          </button>
        </>
      ) : (
        <button
          className={s.return}
          disabled={busy}
          onClick={() => switchMode("password")}
        >
          <ArrowLeft size={16} />
          Quay lại đăng nhập
        </button>
      )}
    </>
  );
}

function ChangePassword({
  recovery,
}: {
  recovery?: Extract<Recovery, { status: "verified" }>;
}) {
  const [password, setPassword] = useState(""),
    [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false),
    [done, setDone] = useState(false);
  async function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    const invalid = validatePassword(password, confirm);
    if (invalid) {
      setError(invalid);
      return;
    }
    setError("");
    setBusy(true);
    try {
      const error = recovery
        ? await recovery.save(password)
        : (await supabase().auth.updateUser({ password })).error;
      if (error?.code === "session_expired") {
        setError(
          "Phiên đặt lại mật khẩu đã hết hạn. Hãy yêu cầu liên kết mới.",
        );
        return;
      }
      if (error) {
        setError(authMessage(error.code, error.status));
        return;
      }
      setPassword("");
      setConfirm("");
      setDone(true);
    } catch {
      setError(authMessage(undefined, 0));
    } finally {
      setBusy(false);
    }
  }
  if (done)
    return (
      <div className={s.result} role="status">
        <CheckCircle2 className={s.success} size={36} />
        <h1>Đã đổi mật khẩu</h1>
        <p>Hãy dùng mật khẩu mới trong lần đăng nhập tiếp theo.</p>
        <Link
          className={s.primary}
          href={recovery ? routes.login : routes.home}
        >
          {recovery ? "Đăng nhập" : "Về thư viện"} <ArrowRight size={18} />
        </Link>
      </div>
    );
  return (
    <>
      <h1>Đặt mật khẩu mới</h1>
      {recovery ? (
        <p>
          Đặt mật khẩu cho <strong>{recovery.email}</strong>.
        </p>
      ) : (
        <p>Chọn mật khẩu riêng cho tài khoản ValoBook.</p>
      )}
      <form className={s.form} onSubmit={save}>
        <PasswordField
          id="new-password"
          label="Mật khẩu mới"
          value={password}
          onChange={setPassword}
        />
        <PasswordField
          id="confirm"
          label="Xác nhận mật khẩu"
          value={confirm}
          onChange={setConfirm}
        />
        {error && (
          <p className={s.alert} role="alert">
            {error}
          </p>
        )}
        <button className={s.primary} type="submit" disabled={busy}>
          {busy ? "Đang lưu…" : "Lưu mật khẩu"}
          <ArrowRight size={18} />
        </button>
      </form>
    </>
  );
}
export default function AuthScreen({
  changePassword = false,
}: {
  changePassword?: boolean;
}) {
  const { uid, ready, error, canCreate, active, signOut, recovery } =
    useProfile();
  const router = useRouter();
  const go = ready && !recovery && !changePassword && canCreate && !error;
  useEffect(() => {
    if (!go) return;
    router.replace(active ? routes.admin : routes.addLineup);
  }, [go, router, active]);
  if (recovery && changePassword)
    return (
      <Frame>
        {recovery.status === "checking" ? (
          <p role="status">Đang kiểm tra liên kết…</p>
        ) : recovery.status === "verified" ? (
          <ChangePassword key={recovery.email} recovery={recovery} />
        ) : (
          <div className={s.result} role="alert">
            <ShieldAlert size={34} />
            <h1>Không thể dùng liên kết này</h1>
            <p>
              Liên kết có thể đã hết hạn hoặc đã được sử dụng. Hãy yêu cầu liên
              kết mới từ ValoBook và mở thư trên cùng trình duyệt.
            </p>
            <Link className={s.primary} href={routes.login}>
              Về trang đăng nhập
            </Link>
          </div>
        )}
      </Frame>
    );
  if (!configured || error)
    return (
      <Frame>
        <div className={s.result} role="alert">
          <ShieldAlert size={34} />
          <h1>Chưa thể đăng nhập</h1>
          <p>
            {error ||
              "Tính năng đăng nhập tạm thời chưa khả dụng. Vui lòng thử lại sau."}
          </p>
          <button
            className={s.secondary}
            onClick={() => window.location.reload()}
          >
            Thử lại
          </button>
          {uid && (
            <button className={s.text} onClick={signOut}>
              Đăng xuất
            </button>
          )}
        </div>
      </Frame>
    );
  if (!ready || go)
    return (
      <Frame>
        <p role="status">Đang kiểm tra tài khoản…</p>
      </Frame>
    );
  if (!uid)
    return (
      <Frame>
        <EmailLogin initial={changePassword ? "reset" : "password"} />
      </Frame>
    );
  if (!canCreate)
    return (
      <Frame>
        <div className={s.result}>
          <ShieldAlert size={34} />
          <h1>Chưa có quyền truy cập</h1>
          <p>
            Tài khoản của bạn chưa được cấp quyền tạo lineup. Liên hệ quản trị
            viên nếu bạn cần quyền này.
          </p>
          <button className={s.secondary} onClick={signOut}>
            Đăng xuất
          </button>
        </div>
      </Frame>
    );
  return (
    <Frame>
      <ChangePassword />
    </Frame>
  );
}
