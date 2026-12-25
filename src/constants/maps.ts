import type { GameMap } from "../types/map";

export const patch = "13.11";
export const maps: GameMap[] = [
  {
    name: "Abyss",
    slug: "abyss",
    lineupCount: 2,
    sites: 2,
    isCompetitive: true,
  },
  {
    name: "Ascent",
    slug: "ascent",
    lineupCount: 5,
    sites: 2,
    isCompetitive: false,
  },
  {
    name: "Bind",
    slug: "bind",
    lineupCount: 4,
    sites: 2,
    isCompetitive: true,
  },
  {
    name: "Breeze",
    slug: "breeze",
    lineupCount: 2,
    sites: 2,
    isCompetitive: false,
  },
  {
    name: "Corrode",
    slug: "corrode",
    lineupCount: 2,
    sites: 2,
    isCompetitive: true,
  },
  {
    name: "Fracture",
    slug: "fracture",
    lineupCount: 2,
    sites: 2,
    isCompetitive: false,
  },
  {
    name: "Haven",
    slug: "haven",
    lineupCount: 4,
    sites: 3,
    isCompetitive: true,
  },
  {
    name: "Icebox",
    slug: "icebox",
    lineupCount: 3,
    sites: 2,
    isCompetitive: false,
  },
  {
    name: "Lotus",
    slug: "lotus",
    lineupCount: 4,
    sites: 3,
    isCompetitive: true,
  },
  {
    name: "Pearl",
    slug: "pearl",
    lineupCount: 2,
    sites: 2,
    isCompetitive: false,
  },
  {
    name: "Split",
    slug: "split",
    lineupCount: 2,
    sites: 2,
    isCompetitive: false,
  },
  {
    name: "Summit",
    slug: "summit",
    lineupCount: 2,
    sites: 2,
    isCompetitive: true,
  },
  {
    name: "Sunset",
    slug: "sunset",
    lineupCount: 2,
    sites: 2,
    isCompetitive: true,
  },
];

export const pinnedMaps = maps.filter((map) => map.isCompetitive);
export const mapImage = (slug: string) => "/images/maps/" + slug + ".webp";
export const findMap = (slug: string) => maps.find((map) => map.slug === slug);
