import Image from "next/image";
import { formatNumber } from "@/utils/weapons";
import { useWeapons } from "./WeaponProvider";
import s from "./Weapons.module.css";
export function Price({
  price,
  large = false,
}: {
  price: number;
  large?: boolean;
}) {
  const size = large ? 18 : 16;
  return (
    <span
      className={s.price}
      aria-label={price ? formatNumber(price) + " tín dụng" : "Miễn phí"}
    >
      <Image
        alt=""
        width={size}
        height={size}
        src={large ? "/icons/weapon-cost-large.svg" : "/icons/weapon-cost.svg"}
        unoptimized
      />
      {price ? formatNumber(price) : "Miễn phí"}
    </span>
  );
}
export function WeaponStatus() {
  const { problem, reload } = useWeapons();
  return (
    <div role="status" className={s.state}>
      {problem || "Đang tải kho vũ khí…"}
      {problem && <button onClick={reload}>Thử lại</button>}
    </div>
  );
}
