import { routes } from "./routes";
export const savedCount = 4; // Số lượng mẫu của mục Đã lưu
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
export function sectionFor(path: string) {
  return (
    menu.find(
      (m) =>
        m.path === path || (m.path !== "/" && path.startsWith(m.path + "/")),
    ) ?? (path.startsWith("/lineups/") ? library[0] : undefined)
  );
}
