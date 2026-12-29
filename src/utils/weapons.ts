import type { Weapon } from "../types/weapon";
export const columns = [
  ["Súng ngắn"],
  ["Tiểu liên", "Shotgun"],
  ["Súng trường", "Cận chiến"],
  ["Súng ngắm", "Súng máy"],
];
export const categories = columns.flat();
export const sorts = ["Tên A–Z", "Giá tăng", "Giá giảm"];
export const formatNumber = (v: number) =>
  v.toLocaleString("vi-VN", { maximumFractionDigits: 2 });
export const melee = "Cận chiến";
export const aliases: Record<string, string> = {
  "Tiểu liên": "smg",
  "Súng máy": "machine gun heavy",
  "Súng trường": "rifle",
  "Súng ngắn": "pistol sidearm súng lục",
  "Súng ngắm": "sniper",
  "Cận chiến": "dao knife melee",
  Shotgun: "súng săn",
};
export function sortWeapons(weapons: Weapon[], sort: string) {
  return [...weapons].sort((a, b) => {
    const name = a.name.localeCompare(b.name, "vi");
    if (sort === "Giá tăng") return a.price - b.price || name;
    if (sort === "Giá giảm") return b.price - a.price || name;
    if (sort === "Tên A–Z") return name;
    if (sort === "Vừa chỉnh sửa")
      return b.updated_at.localeCompare(a.updated_at) || name;
    return (
      categories.indexOf(a.category) - categories.indexOf(b.category) ||
      a.sort_order - b.sort_order ||
      name
    );
  });
}
export function groupWeapons(items: Weapon[]) {
  return columns
    .map((groups) =>
      groups
        .map((category) => ({
          category,
          items: items.filter((w) => w.category === category),
        }))
        .filter((g) => g.items.length),
    )
    .filter((c) => c.length);
}
export function weaponSlug(name: string) {
  return name
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replaceAll("đ", "d")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}
export function validRanges(damage: Weapon["damage"]) {
  return (
    damage.length <= 3 &&
    damage.every(
      (r, i) =>
        r.end > (damage[i - 1]?.end ?? 0) &&
        [r.end, r.head, r.body, r.leg].every(
          (v) => Number.isInteger(v) && v >= 0 && v <= 999,
        ),
    )
  );
}
export function newWeapon(): Weapon {
  return {
    slug: "",
    name: "",
    image: "",
    category: "Súng trường",
    price: 0,
    is_active: true,
    sort_order: 100,
    magazine: null,
    reserve: null,
    fire_rate: null,
    ads_rate: null,
    zoom: null,
    reload: null,
    penetration: null,
    pellets: 1,
    silenced: false,
    damage: [],
    strikes: null,
    updated_at: "",
  };
}
