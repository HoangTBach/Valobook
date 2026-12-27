export interface GameMap {
  name: string;
  slug: string;
  sites: number;
  isCompetitive: boolean;
}

export type MapPoint = {
  id: string;
  name: string;
  aliases: string[];
  site: string;
  x: number;
  y: number;
  enabled: boolean;
};
export type MapRecord = {
  id: string;
  name: string;
  slug: string;
  sites: string[];
  image: string;
  minimap: string;
  is_competitive: boolean;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  positions: MapPoint[];
};
export type MapFiles = Partial<Record<"image" | "minimap", File>>;
