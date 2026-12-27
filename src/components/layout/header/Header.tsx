import Link from "next/link";
import Image from "next/image";
import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import Icon from "@/components/ui/Icon";
import SearchBar from "@/components/search/SearchBar";
import { sectionFor } from "@/constants/navigation";
import { routes } from "@/constants/routes";
import { useProfile } from "@/hooks/useProfile";
import { useMaps } from "@/components/maps/MapProvider";
import { patch } from "@/constants/maps";
import s from "./Header.module.css";
type Props = { path: string; expanded: boolean; onToggle: () => void };

function LineupTrail() {
  const query = useSearchParams().get("q")?.trim();
  return query ? (
    <>
      <Link href={routes.home}>Lineup</Link>
      <Icon name="right" />
      <strong aria-current="page">Tìm kiếm</strong>
    </>
  ) : (
    <strong aria-current="page">Lineup</strong>
  );
}

export default function Header({ path, expanded, onToggle }: Props) {
  const section = sectionFor(path);
  const { visible } = useMaps();
  const map = visible.find((m) => routes.map(m.slug) === path);
  const adminMaps = section?.path === routes.adminMaps;
  const profile = useProfile();
  return (
    <header className={s.header}>
      <Link className={s.mobileBrand} href={routes.home}>
        <Image
          width={30}
          height={27}
          unoptimized
          src="/icons/brand.svg"
          alt=""
        />
        ValoBook
      </Link>
      <div className={s.left}>
        <button
          type="button"
          aria-label={expanded ? "Thu gọn thanh bên" : "Mở thanh bên"}
          className={s.toggle}
          aria-expanded={expanded}
          aria-controls="vb-sidebar"
          onClick={onToggle}
        >
          <Icon name="toggle" />
        </button>
        <span className={s.divider} />
        <nav className={s.trail} aria-label="Vị trí hiện tại">
          <span>
            {section?.path === routes.admin || adminMaps
              ? "Quản trị"
              : section?.path === routes.saved
                ? "Cá nhân"
                : "Thư viện"}
          </span>
          <Icon name="right" />
          {adminMaps && path !== routes.adminMaps ? (
            <>
              <Link href={routes.adminMaps}>Quản lý bản đồ</Link>
              <Icon name="right" />
              <strong>
                {path === routes.addMap ? "Thêm bản đồ" : "Chỉnh sửa"}
              </strong>
            </>
          ) : map ? (
            <>
              <Link href={routes.maps}>Bản đồ</Link>
              <Icon name="right" />
              <strong>{map.name}</strong>
            </>
          ) : section?.path === routes.admin && path !== routes.admin ? (
            <>
              <Link href={routes.admin}>Quản lý lineup</Link>
              <Icon name="right" />
              <strong aria-current="page">
                {path === routes.addLineup ? "Thêm lineup" : "Chỉnh sửa"}
              </strong>
            </>
          ) : path === routes.home ? (
            <Suspense fallback={<strong>Lineup</strong>}>
              <LineupTrail />
            </Suspense>
          ) : (
            <strong aria-current="page">
              {section?.label ?? "Không tìm thấy trang"}
            </strong>
          )}
        </nav>
      </div>
      <div className={s.tools}>
        <SearchBar key={path} />
        <button
          type="button"
          className={s.mobileAccount}
          onClick={onToggle}
          aria-label="Mở thanh bên"
          aria-expanded={expanded}
        >
          {profile.canCreate ? (
            <Image
              src={profile.avatar}
              width={32}
              height={32}
              unoptimized
              alt=""
            />
          ) : (
            <Icon name="agents" />
          )}
        </button>
        <span className={s.divider} />
        <span className={s.patch}>
          <Icon name="status" />
          Patch {patch}
        </span>
      </div>
    </header>
  );
}
