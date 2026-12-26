import { routes } from "./routes";
export const profile = {
  name: "JIW",
  role: "Quản trị viên",
  avatar: "/images/jett.png",
};
export const library = [
  { label: "Lineup", path: routes.home, icon: "lineups" },
  { label: "Bản đồ", path: routes.maps, icon: "maps" },
  { label: "Đặc vụ", path: routes.agents, icon: "agents" },
  { label: "Vũ khí", path: routes.weapons, icon: "weapons" },
] as const;
export const personal = [
  { label: "Đã lưu", path: routes.saved, icon: "saved" },
  { label: "Quản lý lineup", path: routes.admin, icon: "grid" },
] as const;
export const menu = [...library, ...personal];
export type MenuItem = (typeof menu)[number];
// Chỉ đánh dấu mục hiện tại khi trang đã được triển khai.
export function sectionFor(path: string) {
  if (path === routes.home) return library[0];
  if (path === routes.saved) return personal[0];
}
