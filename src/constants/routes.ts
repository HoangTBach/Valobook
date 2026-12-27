export const routes = {
  home: "/",
  login: "/login",
  password: "/account/password",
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
  lineup: (slug: string) => "/lineups/" + slug,
} as const;
