import type { GameMap } from "../types/map";
// Thay đổi isCompetitive để cập nhật mục Bản đồ ghim.
// https://playvalorant.com/en-us/news/game-updates/valorant-patch-notes-13-08/
// https://valorantmaps.gg/rotation
export const patch = "13.11";
export const maps: GameMap[] = [
  {
    name: "Abyss",
    slug: "abyss",
    sites: 2,
    isCompetitive: true,
  },
  {
    name: "Ascent",
    slug: "ascent",
    sites: 2,
    isCompetitive: false,
  },
  {
    name: "Bind",
    slug: "bind",
    sites: 2,
    isCompetitive: true,
  },
  {
    name: "Breeze",
    slug: "breeze",
    sites: 2,
    isCompetitive: false,
  },
  {
    name: "Corrode",
    slug: "corrode",
    sites: 2,
    isCompetitive: true,
  },
  {
    name: "Fracture",
    slug: "fracture",
    sites: 2,
    isCompetitive: false,
  },
  {
    name: "Haven",
    slug: "haven",
    sites: 3,
    isCompetitive: true,
  },
  {
    name: "Icebox",
    slug: "icebox",
    sites: 2,
    isCompetitive: false,
  },
  {
    name: "Lotus",
    slug: "lotus",
    sites: 3,
    isCompetitive: true,
  },
  {
    name: "Pearl",
    slug: "pearl",
    sites: 2,
    isCompetitive: false,
  },
  {
    name: "Split",
    slug: "split",
    sites: 2,
    isCompetitive: false,
  },
  {
    name: "Summit",
    slug: "summit",
    sites: 2,
    isCompetitive: true,
  },
  {
    name: "Sunset",
    slug: "sunset",
    sites: 2,
    isCompetitive: true,
  },
];

export const pinnedMaps = maps.filter((map) => map.isCompetitive);
export const mapImage = (slug: string) => "/images/maps/" + slug + ".webp";
export const findMap = (slug: string) => maps.find((map) => map.slug === slug);
