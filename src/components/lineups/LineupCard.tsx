import Image from "next/image";
import Link from "next/link";
import Icon from "@/components/ui/Icon";
import { routes } from "@/constants/routes";
import { useMaps } from "@/components/maps/MapProvider";
import type { Lineup } from "@/types/lineup";
import { sides } from "@/utils/lineups";
import s from "./LineupCard.module.css";

import { useAgents } from "../agents/AgentProvider";
import { agentUrl } from "@/lib/supabase/agents";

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
type Props = { item: Lineup; savedOnly?: boolean } & (
  | { saved: boolean; onToggle: (id: string) => void; onDelete?: never }
  | { onDelete: (id: string) => void; saved?: never; onToggle?: never }
);
export default function LineupCard({
  item,
  savedOnly,
  saved,
  onToggle,
  onDelete,
}: Props) {
  const { image: mapImage } = useMaps();
  const { bySlug, avatar } = useAgents();
  const art = bySlug.get(item.agentSlug)?.portrait;
  const full = !!art;
  return (
    <article className={s.card}>
      <Link
        href={routes.lineup(
          item.slug,
          onDelete ? "admin" : savedOnly ? "saved" : undefined,
        )}
        aria-label={onDelete ? "Xem " + item.goal : undefined}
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
            src={art ? agentUrl(art) : avatar(item.agentSlug)}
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
          <Link
            className={s.bookmark + " " + s.edit}
            href={routes.editLineup(item.id)}
            prefetch={false}
            aria-label={"Sửa " + item.goal}
            title="Chỉnh sửa"
          >
            <Icon name="edit" size={16} />
          </Link>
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
