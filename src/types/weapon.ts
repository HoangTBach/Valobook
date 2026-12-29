export type DamageRange = {
  end: number;
  head: number;
  body: number;
  leg: number;
};
export type Weapon = {
  slug: string;
  name: string;
  category: string;
  image: string;
  price: number;
  is_active: boolean;
  sort_order: number;
  magazine: number | null;
  reserve: number | null;
  fire_rate: number | null;
  ads_rate: number | null;
  zoom: number | null;
  reload: number | null;
  penetration: string | null;
  pellets: number;
  silenced: boolean;
  damage: DamageRange[];
  // Chém trước, chém sau, đâm trước, đâm sau.
  strikes: number[] | null;
  updated_at: string;
};
