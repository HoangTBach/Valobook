export const routes = {
  home: "/",
  login: "/login",
  password: "/account/password",
  adminUsers: "/admin/users",
  adminWeapons: "/admin/weapons",
  addWeapon: "/admin/weapons/new",
  editWeapon: (slug: string) =>
    "/admin/weapons/edit?slug=" + encodeURIComponent(slug),
  addAgent: "/admin/agents/new",
  editAgent: (slug: string) =>
    "/admin/agents/edit?slug=" + encodeURIComponent(slug),
  adminAgents: "/admin/agents",
  adminMaps: "/admin/maps",
  addMap: "/admin/maps/new",
  editMap: (id: string) => "/admin/maps/edit?id=" + encodeURIComponent(id),
  maps: "/maps",
  agents: "/agents",
  weapons: "/weapons",
  saved: "/saved",
  addLineup: "/admin/lineups/new",
  editLineup: (id: string) =>
    "/admin/lineups/edit?id=" + encodeURIComponent(id),
  admin: "/admin/lineups",
  map: (slug: string) => "/maps/" + slug,
  agent: (slug: string) => "/agents/" + slug,
  weapon: (slug: string) => "/weapons/" + slug,
  lineup: (slug: string, origin?: "admin" | "saved") =>
    "/lineups/" +
    slug +
    (origin === "admin" ? "?from=admin" : origin === "saved" ? "?saved=1" : ""),
} as const;
