import type { Filters, Lineup, View } from "../types/lineup";

export const emptyFilters: Filters = {
  map: "",
  agent: "",
  skill: "",
  site: "",
  side: "",
};
export const sides: Record<string, string> = {
  atk: "Tấn công",
  def: "Phòng thủ",
};

export function matchesFilters(item: Lineup, filters: Filters) {
  return (Object.keys(filters) as (keyof Filters)[]).every(
    (key) => !filters[key] || item[key] === filters[key],
  );
}
export function paginate(items: Lineup[], view: View, requested: number) {
  const size = view === "list" ? 8 : 6;
  const total = items.length;
  const pages = Math.ceil(total / size);
  const page = Math.max(1, Math.min(pages, requested));
  const start = (page - 1) * size;
  return {
    page,
    pages,
    total,
    first: total ? start + 1 : 0,
    last: Math.min(total, start + size),
    items: items.slice(start, start + size),
  };
}
