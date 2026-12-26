import Image from "next/image";
import Link from "next/link";
import { routes } from "@/constants/routes";
import { mapImage } from "@/constants/maps";
import Icon from "@/components/ui/Icon";
import type { Lineup } from "@/types/lineup";
import { Positions, SideBadge, Skill } from "./LineupCard";
import s from "./LineupTable.module.css";

export default function LineupTable({ items }: { items: Lineup[] }) {
  return (
    <div className={s.frame}>
      <table className={s.table} aria-label="Danh sách lineup">
        <thead>
          <tr>
            {["Lineup", "Bản đồ", "Đặc vụ", "Phe", "Kỹ năng", "Xem"].map(
              (label) => (
                <th key={label} scope="col">
                  {label}
                </th>
              ),
            )}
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
                    <Link href={routes.lineup(item.slug)} prefetch={false}>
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
                    src={"/images/agents/" + item.agentSlug + ".webp"}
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
                <Icon name="right" size={18} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
