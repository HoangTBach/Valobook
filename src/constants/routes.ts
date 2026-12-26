export const routes = {
  home: "/",
  maps: "/maps",
  agents: "/agents",
  weapons: "/weapons",
  saved: "/saved",
  addLineup: "/admin/lineups/new",
  admin: "/admin/lineups",
  map: (slug: string) => "/maps/" + slug,
  agent: (slug: string) => "/agents/" + slug,
  weapon: (slug: string) => "/weapons/" + slug,
  lineup: (slug: string) => "/lineups/" + slug,
} as const;
