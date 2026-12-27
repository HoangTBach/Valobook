import Image from "next/image";
import Link from "next/link";
import Icon from "@/components/ui/Icon";
import { routes } from "@/constants/routes";
import { useMaps } from "@/components/maps/MapProvider";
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
type Props = { item: Lineup } & (
  | { saved: boolean; onToggle: (id: string) => void; onDelete?: never }
  | { onDelete: (id: string) => void; saved?: never; onToggle?: never }
);
export default function LineupCard({ item, saved, onToggle, onDelete }: Props) {
  const { image: mapImage } = useMaps();
  const full = portraits.has(item.agentSlug);
  return (
    <article className={s.card}>
      <Link
        href={onDelete ? routes.editLineup(item.id) : routes.lineup(item.slug)}
        aria-label={onDelete ? "Chỉnh sửa " + item.goal : undefined}
        prefetch={false}
        className={s.link}
      >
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
      {onDelete ? (
        <>
          <span className={s.bookmark + " " + s.edit} aria-hidden>
            <Icon name="edit" size={16} />
          </span>
          <button
            type="button"
            className={s.bookmark + " " + s.trash}
            aria-label={"Xóa " + item.goal}
            title="Xóa lineup"
            onClick={() => onDelete(item.id)}
          >
            <Icon name="trash" size={16} />
          </button>
        </>
      ) : (
        <button
          type="button"
          className={s.bookmark}
          aria-label={
            (saved ? "Bỏ lưu " : "Lưu ") + item.goal + " · " + item.map
          }
          title={saved ? "Bỏ lưu" : "Lưu lineup"}
          aria-pressed={saved}
          onClick={() => onToggle(item.id)}
        >
          <Icon name={saved ? "bookmarked" : "bookmark"} size={17} />
        </button>
      )}
    </article>
  );
}
