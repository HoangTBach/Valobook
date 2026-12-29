import { useAgents } from "../agents/AgentProvider";
import Image from "next/image";
import Link from "next/link";
import { routes } from "@/constants/routes";
import { useMaps } from "@/components/maps/MapProvider";
import Icon from "@/components/ui/Icon";
import type { Lineup } from "@/types/lineup";
import { Positions, SideBadge, Skill } from "./LineupCard";
import s from "./LineupTable.module.css";

export default function LineupTable({
  items,
  savedOnly,
  onDelete,
}: {
  items: Lineup[];
  savedOnly?: boolean;
  onDelete?: (id: string) => void;
}) {
  const { image: mapImage } = useMaps();
  const { avatar } = useAgents();
  return (
    <div className={s.frame}>
      <table
        data-manage={!!onDelete}
        className={s.table}
        aria-label={onDelete ? "Quản lý lineup" : "Danh sách lineup"}
      >
        <thead>
          <tr>
            {[
              "Lineup",
              "Bản đồ",
              "Đặc vụ",
              "Phe",
              "Kỹ năng",
              onDelete ? "Thao tác" : "Xem",
            ].map((label) => (
              <th key={label} scope="col">
                {label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {items.map((item) => (
            <tr key={item.id}>
              <td>
                <div className={s.summary}>
                  <Image
                    className={s.cover}
                    unoptimized
                    alt=""
                    src={mapImage(item.mapSlug)}
                    width={62}
                    height={42}
                  />
                  <div>
                    <Link
                      href={routes.lineup(
                        item.slug,
                        onDelete ? "admin" : savedOnly ? "saved" : undefined,
                      )}
                      prefetch={false}
                    >
                      {item.goal}
                    </Link>
                    <Positions item={item} compact />
                  </div>
                </div>
              </td>
              <td>{item.map}</td>
              <td>
                <span className={s.agent}>
                  <Image
                    unoptimized
                    src={avatar(item.agentSlug)}
                    width={30}
                    height={30}
                    alt=""
                  />
                  {item.agent}
                </span>
              </td>
              <td>
                <SideBadge side={item.side} />
              </td>
              <td>
                <Skill item={item} />
              </td>
              <td>
                {onDelete ? (
                  <div className={s.operations}>
                    <Link
                      href={routes.editLineup(item.id)}
                      prefetch={false}
                      title="Chỉnh sửa"
                      aria-label={"Sửa " + item.goal}
                    >
                      <Icon name="edit" size={17} />
                    </Link>
                    <button
                      onClick={() => onDelete(item.id)}
                      title="Xóa"
                      aria-label={"Xóa " + item.goal}
                    >
                      <Icon name="trash" size={17} />
                    </button>
                  </div>
                ) : (
                  <Icon name="right" size={18} />
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
