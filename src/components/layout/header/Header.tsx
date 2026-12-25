import Link from "next/link";
import Icon from "@/components/ui/Icon";
import SearchBar from "@/components/search/SearchBar";
import { personal, sectionFor } from "@/constants/navigation";
import { itemFor } from "@/constants/search";
import { patch } from "@/constants/maps";
import s from "./Header.module.css";
type Props = { path: string; expanded: boolean; onToggle: () => void };

export default function Header({ path, expanded, onToggle }: Props) {
  const section = sectionFor(path);
  const current = itemFor(path);
  return (
    <header className={s.header}>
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
            {personal.some((m) => m.path === section?.path)
              ? "Cá nhân"
              : "Thư viện"}
          </span>
          <Icon name="right" />
          {current && section && path !== section?.path && (
            <>
              <Link href={section.path}>{section.label}</Link>
              <Icon name="right" />
            </>
          )}
          <strong aria-current="page" title={current?.label}>
            {current?.label ?? "Không tìm thấy trang"}
          </strong>
        </nav>
      </div>
      <div className={s.tools}>
        <SearchBar key={path} />
        <span className={s.divider} />
        <span className={s.patch}>
          <Icon name="status" />
          Patch {patch}
        </span>
      </div>
    </header>
  );
}
