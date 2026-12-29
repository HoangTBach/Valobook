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
  { label: "Quản lý đặc vụ", path: routes.adminAgents, icon: "agents" },
  { label: "Quản lý vũ khí", path: routes.adminWeapons, icon: "weapons" },
  { label: "Quản lý người dùng", path: routes.adminUsers, icon: "users" },
] as const;
export const menu = [...library, ...personal, ...administration];
export type MenuItem = (typeof menu)[number];
// Chỉ đánh dấu mục hiện tại khi trang đã được triển khai.
export function sectionFor(path: string) {
  if (path === routes.adminUsers) return administration[4];
  if (
    path === routes.adminWeapons ||
    path.startsWith(routes.adminWeapons + "/")
  )
    return administration[3];
  if (path === routes.weapons || path.startsWith(routes.weapons + "/"))
    return library[3];
  if (path === routes.adminAgents || path.startsWith(routes.adminAgents + "/"))
    return administration[2];
  if (path === routes.agents || path.startsWith(routes.agents + "/"))
    return library[2];
  if (path === routes.home || path.startsWith("/lineups/")) return library[0];
  if (path === routes.admin || path.startsWith(routes.admin + "/"))
    return administration[0];
  if (path === routes.adminMaps || path.startsWith(routes.adminMaps + "/"))
    return administration[1];
  if (path === routes.maps || path.startsWith(routes.maps + "/"))
    return library[1];
  if (path === routes.saved) return personal[0];
}
