import Image from "next/image";
import Link from "next/link";
import Icon from "@/components/ui/Icon";
import { routes } from "@/constants/routes";
import { mapImage } from "@/constants/maps";
import type { Lineup } from "@/types/lineup";
import { sides } from "@/utils/lineups";
import s from "./LineupCard.module.css";

// Chỉ tám đặc vụ có ảnh toàn thân. Các thẻ còn lại dùng ảnh đại diện có sẵn.
const portraits = new Set([
  "brimstone",
  "fade",
  "gekko",
  "kayo",
  "killjoy",
  "raze",
  "sova",
  "viper",
]);

export function SideBadge({ side }: { side: string }) {
  return (
    <span className={s.badge} data-side={side}>
      <Icon name={side === "atk" ? "attack" : "defense"} size={14} />
      {sides[side]}
    </span>
  );
}
export function Skill({ item }: { item: Lineup }) {
  return (
    <span className={s.skill}>
      {item.skill}
      <kbd>{item.key}</kbd>
    </span>
  );
}
export function Positions({
  item,
  compact = false,
}: {
  item: Lineup;
  compact?: boolean;
}) {
  return (
    <span className={s.positions} data-compact={compact}>
      {!compact && <Icon name="marker" size={15} />}
      <span>{item.fromPos}</span>
      <Icon name="direction" size={compact ? 13 : 16} />
      <span>{item.toPos}</span>
    </span>
  );
}
type Props = { item: Lineup; saved: boolean; onToggle: (id: string) => void };
export default function LineupCard({ item, saved, onToggle }: Props) {
  const full = portraits.has(item.agentSlug);
  return (
    <article className={s.card}>
      <Link href={routes.lineup(item.slug)} prefetch={false} className={s.link}>
        <div className={s.hero}>
          <Image
            src={mapImage(item.mapSlug)}
            loading="eager"
            alt=""
            fill
            unoptimized
            className={s.map}
          />
          <Image
            src={
              (full ? "/images/portraits/" : "/images/agents/") +
              item.agentSlug +
              ".webp"
            }
            alt=""
            width={full ? 552 : 192}
            height={full ? 502 : 192}
            unoptimized
            className={full ? s.agent : s.avatarArt}
          />
          <SideBadge side={item.side} />
          <span className={s.name}>{item.map}</span>
        </div>
        <div className={s.body}>
          <div className={s.meta}>
            <strong>{item.agent}</strong>
            <span aria-hidden="true">•</span>
            <Skill item={item} />
          </div>
          <h2 title={item.goal}>{item.goal}</h2>
          <Positions item={item} />
        </div>
      </Link>
      <button
        type="button"
        className={s.bookmark}
        aria-label={(saved ? "Bỏ lưu " : "Lưu ") + item.goal + " · " + item.map}
        title={saved ? "Bỏ lưu" : "Lưu lineup"}
        aria-pressed={saved}
        onClick={() => onToggle(item.id)}
      >
        <Icon name={saved ? "bookmarked" : "bookmark"} size={17} />
      </button>
    </article>
  );
}
