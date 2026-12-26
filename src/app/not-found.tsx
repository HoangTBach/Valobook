import Link from "next/link";
import Image from "next/image";
import Icon from "@/components/ui/Icon";
import { routes } from "@/constants/routes";
import s from "./not-found.module.css";

export default function NotFound() {
  return (
    <section aria-labelledby="missing-title" className={s.missing}>
      <div className={s.backdrop} aria-hidden="true">
        <Image
          src="/images/maps/ascent.webp"
          alt=""
          fill
          unoptimized
          loading="eager"
        />
      </div>
      <div className={s.center}>
        <div className={s.number} role="img" aria-label="404">
          <span className={s.four} />
          <span className={s.crosshair} />
          <span className={s.four} />
        </div>
        <h1 id="missing-title">Không tìm thấy trang</h1>
        <p>Trang này có thể đã bị xóa hoặc đổi địa chỉ.</p>
        <div className={s.actions}>
          <Link href={routes.home}>
            <Icon name="lineups" size={18} />
            Tra cứu lineup
          </Link>
          <Link href={routes.maps} prefetch={false}>
            <Icon name="maps" size={18} />
            Xem bản đồ
          </Link>
        </div>
      </div>
    </section>
  );
}
