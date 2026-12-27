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

// Danh mục gợi ý tìm kiếm chung.
export const agentNames = [
  "Astra",
  "Breach",
  "Brimstone",
  "Chamber",
  "Clove",
  "Cypher",
  "Deadlock",
  "Fade",
  "Gekko",
  "Harbor",
  "Hush",
  "Iso",
  "Jett",
  "KAY/O",
  "Killjoy",
  "Miks",
  "Neon",
  "Omen",
  "Phoenix",
  "Raze",
  "Reyna",
  "Sage",
  "Skye",
  "Sova",
  "Tejo",
  "Veto",
  "Viper",
  "Vyse",
  "Waylay",
  "Yoru",
];
const weaponNames = [
  "Ares",
  "Bandit",
  "Bucky",
  "Bulldog",
  "Classic",
  "Frenzy",
  "Ghost",
  "Guardian",
  "Judge",
  "Marshal",
  "Odin",
  "Operator",
  "Outlaw",
  "Phantom",
  "Sheriff",
  "Shorty",
  "Spectre",
  "Stinger",
  "Vandal",
  "Warden",
];
const aliases: Record<string, string> = {
  brimstone: "brim incendiary",
  sova: "recon bolt",
  killjoy: "kj",
  kayo: "kayo zero point",
  operator: "op",
};
const agents: SearchItem[] = agentNames.map((label) => {
  const slug = label.toLowerCase().replace("/", "");
  return {
    label,
    kind: "Đặc vụ",
    icon: "agents",
    path: routes.agent(slug),
    image: "/images/agents/" + slug + ".webp",
    keywords: aliases[slug],
  };
});
const weapons: SearchItem[] = weaponNames.map((label) => {
  const slug = label.toLowerCase();
  return {
    label,
    kind: "Vũ khí",
    icon: "weapons",
    path: routes.weapon(slug),
    image: "/images/weapons/" + slug + ".webp",
    keywords: "súng " + (aliases[slug] ?? ""),
  };
});
export function searchItemsFor(
  lineups: Lineup[],
  admin: boolean,
  maps: MapRecord[],
  mapImage: (slug: string) => string,
) {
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
