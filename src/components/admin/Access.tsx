"use client";
import { useEffect, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import Link from "next/link";
import { useProfile } from "@/hooks/useProfile";
import { useLineups } from "@/components/lineups/LineupProvider";
import { routes } from "@/constants/routes";
import s from "./Admin.module.css";

export default function Access({
  children,
  create = false,
  accounts = false,
}: {
  children: ReactNode;
  create?: boolean;
  accounts?: boolean;
}) {
  const lib = useLineups();
  const loading = !accounts && (lib.loading || (create && lib.managing));
  const problem = accounts
    ? ""
    : lib.problem || (create ? lib.accessProblem : "");
  const reload = lib.reload;
  const { uid, ready, active, canCreate, error, signingOut, signOut } =
    useProfile();
  const router = useRouter();
  const path = usePathname();
  useEffect(() => {
    if (ready && !uid && !signingOut && path.startsWith("/admin/"))
      router.replace(routes.login);
  }, [uid, ready, router, path, signingOut]);
  if (signingOut)
    return (
      <p role="status" className={s.wait}>
        Đang đăng xuất…
      </p>
    );
  if (!ready || !uid)
    return (
      <p role="status" className={s.wait}>
        Đang kiểm tra tài khoản…
      </p>
    );
  const allowed = create ? canCreate : active;
  if (allowed && !problem)
    return loading ? (
      <p role="status" className={s.wait}>
        Đang tải lineup…
      </p>
    ) : (
      children
    );
  return (
    <div className={s.center}>
      <section className={s.access}>
        <h1>
          {error || problem
            ? "Chưa thể mở trang"
            : "Bạn chưa có quyền truy cập"}
        </h1>
        <p role="alert">
          {error ||
            problem ||
            "Tài khoản hiện tại chưa được cấp quyền cho trang này."}
        </p>
        {error || problem ? (
          <button
            className={s.secondary}
            onClick={() => (error ? window.location.reload() : reload())}
          >
            Thử lại
          </button>
        ) : canCreate ? (
          <Link href={routes.addLineup} className={s.primary}>
            Thêm lineup
          </Link>
        ) : (
          <button className={s.secondary} onClick={signOut}>
            Đăng xuất
          </button>
        )}
        <Link href="/" className={s.home}>
          Về thư viện
        </Link>
      </section>
    </div>
  );
}
