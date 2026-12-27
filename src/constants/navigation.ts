import { routes } from "./routes";
export const library = [
  { label: "Lineup", path: routes.home, icon: "lineups" },
  { label: "Bản đồ", path: routes.maps, icon: "maps" },
  { label: "Đặc vụ", path: routes.agents, icon: "agents" },
  { label: "Vũ khí", path: routes.weapons, icon: "weapons" },
] as const;
export const personal = [
  { label: "Đã lưu", path: routes.saved, icon: "saved" },
] as const;
export const administration = [
  { label: "Quản lý lineup", path: routes.admin, icon: "grid" },
  { label: "Quản lý bản đồ", path: routes.adminMaps, icon: "maps" },
] as const;
export const menu = [...library, ...personal, ...administration];
export type MenuItem = (typeof menu)[number];
// Chỉ đánh dấu mục hiện tại khi trang đã được triển khai.
export function sectionFor(path: string) {
  if (path === routes.home) return library[0];
  if (path === routes.admin || path.startsWith(routes.admin + "/"))
    return administration[0];
  if (path === routes.adminMaps || path.startsWith(routes.adminMaps + "/"))
    return administration[1];
  if (path === routes.maps || path.startsWith(routes.maps + "/"))
    return library[1];
  if (path === routes.saved) return personal[0];
}
