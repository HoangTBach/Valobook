import type data from "@/data/lineups.json";

export type Lineup = (typeof data)[number];
export type Filters = {
  map: string;
  agent: string;
  skill: string;
  site: string;
  side: string;
};
export type View = "grid" | "list";
