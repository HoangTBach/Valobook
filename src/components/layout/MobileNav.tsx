import Link from "next/link";
import { library, personal, sectionFor } from "@/constants/navigation";
import Icon from "@/components/ui/Icon";
import s from "./MainLayout.module.css";

export default function MobileNav({ path }: { path: string }) {
  const active = sectionFor(path);
  return (
    <nav className={s.mobile} aria-label="Điều hướng nhanh">
      {[...library, personal[0]].map((item) => (
        <Link
          key={item.path}
          href={item.path}
          prefetch={false}
          aria-current={active?.path === item.path ? "page" : undefined}
        >
          <Icon name={item.icon} size={20} />
          {item.label}
        </Link>
      ))}
    </nav>
  );
}
