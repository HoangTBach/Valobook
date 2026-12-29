import Image from "next/image";
import NavigationLink from "../NavigationLink";
import Icon, { type IconName } from "@/components/ui/Icon";
import s from "./Sidebar.module.css";
type Props = {
  label: string;
  href: string;
  active: boolean;
  icon?: IconName;
  image?: string;
  count?: number | "pending";
  onSelect?: () => void;
};
export default function SidebarItem({
  label,
  href,
  active,
  icon,
  image,
  count,
  onSelect,
}: Props) {
  return (
    <NavigationLink
      href={href}
      onClick={onSelect}
      className={image ? s.pin : s.link}
      aria-label={label}
      data-tip={label}
      aria-current={active ? "page" : undefined}
    >
      {image ? (
        <Image unoptimized src={image} width={36} height={26} alt="" />
      ) : (
        icon && <Icon name={icon} />
      )}
      <span className={s.label}>{label}</span>
      {count !== undefined && (
        <span
          aria-live="polite"
          aria-busy={count === "pending"}
          className={s.count}
        >
          {count === "pending" ? null : count}
        </span>
      )}
    </NavigationLink>
  );
}
