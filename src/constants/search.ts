import type { Weapon } from "../types/weapon";
import { aliases as weaponAliases } from "../utils/weapons";
import type { Lineup } from "@/types/lineup";
import { routes } from "./routes";
import { menu } from "./navigation";
import type { MapRecord } from "../types/map";
import type { SearchItem } from "../types/search";

const links: SearchItem[] = menu.map((item) => ({
  ...item,
  kind: "Điều hướng",
}));
export const quickLinks = [
  routes.home,
  routes.saved,
  routes.agents,
  routes.weapons,
]
  .map((path) => links.find((link) => link.path === path)!)
  .map((link) =>
    link.path === routes.home ? { ...link, label: "Tra cứu lineup" } : link,
  );

import { agents as builtins } from "./abilities";
export const agentNames = builtins.map((a) => a.agent);
const aliases: Record<string, string> = {
  brimstone: "brim incendiary",
  sova: "recon bolt",
  killjoy: "kj",
  kayo: "kayo zero point",
  operator: "op",
};
export function searchItemsFor(
  lineups: Lineup[],
  admin: boolean,
  maps: MapRecord[],
  mapImage: (slug: string) => string,
  catalog: import("@/types/agent").Agent[],
  avatar: (slug: string) => string,
  arsenal: Weapon[],
  weaponImage: (image: string) => string,
) {
  const weapons: SearchItem[] = arsenal.map((w) => ({
    label: w.name,
    kind: "Vũ khí",
    icon: "weapons",
    path: routes.weapon(w.slug),
    image: weaponImage(w.image),
    keywords: [w.category, weaponAliases[w.category], aliases[w.slug]].join(
      " ",
    ),
  }));
  const agents: SearchItem[] = catalog.map((a) => ({
    label: a.name,
    kind: "Đặc vụ",
    icon: "agents",
    path: routes.agent(a.slug),
    image: avatar(a.slug),
    keywords: [aliases[a.slug], a.role, ...a.skills.map((s) => s.skill)].join(
      " ",
    ),
  }));
  const mapLinks: SearchItem[] = maps.map((map) => ({
    label: map.name,
    kind: "Bản đồ",
    icon: "maps",
    path: routes.map(map.slug),
    image: mapImage(map.slug),
    keywords: map.is_competitive ? "competitive xếp hạng" : "",
  }));

  const lineupLinks: SearchItem[] = lineups.map(
    ({
      slug,
      agent,
      map,
      mapSlug,
      fromPos,
      toPos,
      skill,
      goal,
      agentSlug,
    }) => ({
      label: [agent, map, toPos].join(" · "),
      kind: "Lineup",
      icon: "lineups",
      path: routes.lineup(slug),
      image: mapImage(mapSlug),
      keywords: [goal, fromPos, skill, aliases[agentSlug]].join(" "),
    }),
  );

  return [
    ...links.filter((link) => admin || !link.path.startsWith("/admin/")),
    ...agents,
    ...mapLinks,
    ...weapons,
    ...lineupLinks,
  ];
}
