import { routes } from "./routes";
import { menu } from "./navigation";
import { maps, mapImage } from "./maps";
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

// Chỉ mục nhỏ dành cho việc thử ô tìm kiếm, không cần các trang hoặc API riêng.
const agentNames = [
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
const mapLinks: SearchItem[] = maps.map((map) => ({
  label: map.name,
  kind: "Bản đồ",
  icon: "maps",
  path: routes.map(map.slug),
  image: mapImage(map.slug),
  keywords: map.isCompetitive ? "competitive xếp hạng" : "",
}));

const samples = [
  [
    "brimstone-haven-c-long",
    "Brimstone",
    "Haven",
    "C Long",
    "C Default · Incendiary",
  ],
  [
    "brimstone-haven-29",
    "Brimstone",
    "Haven",
    "Mid Courtyard",
    "B Default · Incendiary",
  ],
  ["sova-ascent-a-site", "Sova", "Ascent", "A Site", "A Lobby · Recon Bolt"],
  ["sova-summit-13", "Sova", "Summit", "A Lobby", "A Site · Recon Bolt"],
  ["sova-abyss-24", "Sova", "Abyss", "B Main", "B Site · Recon Bolt"],
  ["sova-ascent-27", "Sova", "Ascent", "B Site", "B Lobby · Recon Bolt"],
  [
    "brimstone-bind-15",
    "Brimstone",
    "Bind",
    "B Default",
    "Def Spawn · Incendiary",
  ],
  [
    "brimstone-fracture-08",
    "Brimstone",
    "Fracture",
    "A Default",
    "Atk Spawn · Incendiary",
  ],
] as const;
const lineups: SearchItem[] = samples.map(
  ([slug, agent, map, place, keywords]) => ({
    label: [agent, map, place].join(" · "),
    kind: "Lineup",
    icon: "lineups",
    path: routes.lineup(slug),
    image: mapImage(map.toLowerCase()),
    keywords,
  }),
);

export const searchItems: SearchItem[] = [
  ...links,
  ...agents,
  ...mapLinks,
  ...weapons,
  ...lineups,
];
const byPath = new Map(searchItems.map((item) => [item.path, item]));
export const itemFor = (path: string) => byPath.get(path);
