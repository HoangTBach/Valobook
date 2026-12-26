"use client";
import { useState, useSyncExternalStore, useMemo } from "react";
import { useRouter } from "next/navigation";
import { itemFor, searchItems } from "@/constants/search";
import { createSearch, historyLimit, remember } from "@/utils/search";
import { storage, readList } from "@/utils/storage";
import type { SearchItem } from "@/types/search";

const history = storage("valobook:search-history:v1");
const search = createSearch(searchItems);
// Chỉ đọc đường dẫn đã đăng ký. Không điều hướng trực tiếp theo dữ liệu localStorage.
function recentItems(raw: string | null) {
  return [...new Set(readList(raw))]
    .map(itemFor)
    .filter((item): item is SearchItem => !!item)
    .slice(0, historyLimit);
}
function paths() {
  return recentItems(history.read()).map((item) => item.path);
}

export function useSearch() {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const raw = useSyncExternalStore(history.subscribe, history.read, () => null);
  const recent = useMemo(() => recentItems(raw), [raw]);
  const groups = useMemo(() => search(query), [query]);
  const typing = !!query.trim();
  function submit() {
    const value = query.trim();
    if (!value) return;
    setQuery("");
    setOpen(false);
    router.push("/?q=" + encodeURIComponent(value));
  }
  function select(item: SearchItem, source: "recent" | "quick" | "result") {
    if (source !== "quick")
      history.write(JSON.stringify(remember(paths(), item.path)));
    setQuery("");
    setOpen(false);
    router.push(item.path);
  }
  function remove(path: string) {
    history.write(JSON.stringify(paths().filter((saved) => saved !== path)));
  }
  return {
    query,
    setQuery,
    open,
    setOpen,
    typing,
    recent,
    groups,
    submit,
    select,
    remove,
    clear: () => history.write("[]"),
  };
}
