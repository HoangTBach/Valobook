import { pinnedMaps, mapImage } from "@/constants/maps";
import { routes } from "@/constants/routes";
import SidebarItem from "./SidebarItem";
import s from "./Sidebar.module.css";

// Ghim theo vòng Competitive. Người xem không cần chọn hoặc lưu danh sách.
export default function PinnedMaps({
  path,
  onSelect,
}: {
  path: string;
  onSelect?: () => void;
}) {
  return (
    <section aria-label="Bản đồ ghim" className={s.group}>
      <h2 title="Các bản đồ trong Competitive">Bản đồ ghim</h2>
      {pinnedMaps.map((map) => (
        <SidebarItem
          key={map.slug}
          href={routes.map(map.slug)}
          label={map.name}
          image={mapImage(map.slug)}
          active={path === routes.map(map.slug)}
          count={map.lineupCount}
          onSelect={onSelect}
        />
      ))}
      {!pinnedMaps.length && (
        <p className={s.empty}>Chưa có bản đồ trong vòng này.</p>
      )}
    </section>
  );
}
