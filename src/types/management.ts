import type { Lineup } from "./lineup";

export type Point = { x: number; y: number };
export type Pins = { from?: Point; to?: Point };
export type GuideStep = {
  text: string;
  image?: string;
  pin?: Point;
  mouseButton?: "left" | "right";
  zoom?: 0 | 2 | 3 | 5;
};
export type Draft = Lineup & {
  action: string;
  charge: number | null;
  bounces: number | null;
  patch: string;
  video: string;
  pins: Pins;
  steps: GuideStep[];
};
export type Entry = Draft & {
  map_id?: string;
  from_position_id?: string | null;
  to_position_id?: string | null;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
};
export type PendingFiles = Partial<Record<number, File>>;
