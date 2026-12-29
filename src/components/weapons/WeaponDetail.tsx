"use client";
import { useParams } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import NotFound from "@/app/not-found";
import { routes } from "@/constants/routes";
import { weaponImage } from "@/lib/supabase/weapons";
import type { Weapon } from "@/types/weapon";
import { formatNumber, melee } from "@/utils/weapons";
import { useWeapons } from "./WeaponProvider";
import { WeaponStatus, Price } from "./WeaponParts";
import s from "./Weapons.module.css";
import d from "./Detail.module.css";

function Breakdown({ w }: { w: Weapon }) {
  const labels = w.strikes
    ? ["Phía trước", "Phía sau"]
    : w.damage.map(
        (r, i) => (w.damage[i - 1]?.end ?? 0) + " – " + r.end + " m",
      );
  const rows = w.strikes
    ? [
        { name: "Chém", values: w.strikes.slice(0, 2) },
        { name: "Đâm", values: w.strikes.slice(2) },
      ]
    : [
        { name: "Đầu", values: w.damage.map((r) => r.head) },
        { name: "Thân", values: w.damage.map((r) => r.body) },
        { name: "Chân", values: w.damage.map((r) => r.leg) },
      ];
  const max = Math.max(160, ...rows.flatMap((r) => r.values));
  return (
    <section className={d.panel}>
      <h2>
        {w.strikes ? "Sát thương cận chiến" : "Sát thương theo khoảng cách"}
      </h2>
      {labels.length ? (
        <table>
          <thead>
            <tr>
              <td />
              {labels.map((l) => (
                <th scope="col" key={l}>
                  {l}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.name}>
                <th scope="row">{r.name}</th>
                {r.values.map((v, i) => (
                  <td key={i}>
                    <div className={d.metric}>
                      <span>
                        <i style={{ width: (v / max) * 100 + "%" }} />
                      </span>
                      {v}
                    </div>
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <p>Chưa có thông số sát thương.</p>
      )}
      {w.silenced && (
        <p>
          <strong>Giảm thanh</strong> Đối thủ không thấy vệt đạn khi bạn bắn
          xuyên khói.
        </p>
      )}
      {w.pellets > 1 && (
        <p>
          <strong>{w.pellets} viên mỗi phát</strong> Sát thương trong bảng tính
          cho từng viên.
        </p>
      )}
    </section>
  );
}
function Stats({ w }: { w: Weapon }) {
  const unit = (n: number | null, u: string) =>
    n === null ? "—" : formatNumber(n) + u;
  const stats =
    w.category === melee
      ? [
          ["Loại", w.category],
          ["Đòn chính", "Chém"],
          ["Đòn phụ", "Đâm"],
        ]
      : [
          ["Băng đạn", unit(w.magazine, " viên")],
          ["Đạn dự trữ", unit(w.reserve, " viên")],
          ["Tốc độ bắn", unit(w.fire_rate, " viên/giây")],
          ["Tốc độ khi ngắm", unit(w.ads_rate, " viên/giây")],
          ["Độ phóng đại", unit(w.zoom, "×")],
          ["Thời gian thay đạn", unit(w.reload, " giây")],
          ["Xuyên tường", w.penetration ?? "—"],
        ];
  return (
    <section className={d.panel}>
      <h2>Thông số vũ khí</h2>
      <dl>
        {stats.map(([name, value]) => (
          <div key={name}>
            <dt>{name}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
export default function WeaponDetail() {
  const { slug } = useParams<{ slug: string }>(),
    catalog = useWeapons();
  if (catalog.loading || catalog.problem) return <WeaponStatus />;
  const w = catalog.visible.find((item) => item.slug === slug);
  if (!w) return <NotFound />;
  return (
    <section className={s.page + " " + d.detail}>
      <header className={s.head}>
        <h1>{w.name}</h1>
        <span className={s.badge}>{w.category}</span>
        <Link href={routes.weapons} className={d.back} aria-label="Kho vũ khí">
          <Image
            unoptimized
            src="/icons/weapon-return.svg"
            width={17}
            height={17}
            alt=""
          />
          <span>Kho vũ khí</span>
        </Link>
      </header>
      <div className={d.hero}>
        <span aria-hidden="true">{w.name}</span>
        <Image
          src={weaponImage(w.image)}
          width={950}
          height={248}
          unoptimized
          loading="eager"
          alt={w.name}
        />
        <Price large price={w.price} />
      </div>
      <div className={d.panels}>
        <Breakdown w={w} />
        <Stats w={w} />
      </div>
    </section>
  );
}
