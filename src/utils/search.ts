import type { SearchGroup, SearchItem } from "../types/search";

export const historyLimit = 5;
export function remember(paths: string[], path: string) {
  return [...new Set([path, ...paths])].slice(0, historyLimit);
}
export function normalize(text: string) {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

// Ưu tiên đúng tên, tiền tố, các từ trong tên, sau đó mới đến từ khóa phụ.
export function createSearch(items: SearchItem[]) {
  const index = items.map((item) => {
    const label = normalize(item.label);
    const extra = normalize(item.kind + " " + (item.keywords ?? ""));
    return { item, label, words: (label + " " + extra).split(" ") };
  });
  return (query: string): SearchGroup[] => {
    const q = normalize(query);
    if (!q) return [];
    const terms = q.split(" ");
    // Khi gõ nhiều từ, A/B/C đứng riêng được hiểu là tên site.
    const ranked = index
      .flatMap(({ item, label, words }) => {
        const matches = terms.every((term) =>
          terms.length > 1 && ["a", "b", "c"].includes(term)
            ? words.includes(term)
            : words.some((word) => word.startsWith(term)) ||
              (term.length > 1 &&
                (label.includes(term) ||
                  words.some((word) => word.includes(term)))),
        );
        if (!matches) return [];
        const rank =
          label === q
            ? 0
            : label.startsWith(q)
              ? 1
              : terms.every((t) => label.includes(t))
                ? 2
                : 3;
        return [{ item, rank }];
      })
      .sort((a, b) => a.rank - b.rank);
    const groups = new Map<SearchItem["kind"], SearchGroup>();
    for (const { item } of ranked) {
      if (!groups.has(item.kind))
        groups.set(item.kind, { kind: item.kind, items: [] });
      groups.get(item.kind)!.items.push(item);
    }
    return [...groups.values()];
  };
}

export function lineupSearch(query: string) {
  const terms = normalize(query).split(" ").filter(Boolean);
  return (item: import("../types/lineup").Lineup) => {
    if (!terms.length) return !query.trim();
    const words = normalize(
      [
        item.map,
        item.agent,
        item.agentSlug,
        item.agentSlug === "killjoy" ? "kj" : "",
        item.goal,
        item.skill,
        item.site,
        item.fromPos,
        item.toPos,
        item.side === "atk" ? "Tấn công" : "Phòng thủ",
      ].join(" "),
    ).split(" ");
    return terms.every((term) =>
      term.length === 1
        ? words.includes(term)
        : words.some((word) => word.includes(term)),
    );
  };
}
