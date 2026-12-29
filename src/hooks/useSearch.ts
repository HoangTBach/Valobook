"use client";
import { useState, useSyncExternalStore, useMemo } from "react";
import { useRouter } from "next/navigation";
import { useWeapons } from "@/components/weapons/WeaponProvider";
import { weaponImage } from "@/lib/supabase/weapons";
import { useAgents } from "@/components/agents/AgentProvider";
import { useMaps } from "@/components/maps/MapProvider";
import { searchItemsFor } from "@/constants/search";
import { useProfile } from "@/hooks/useProfile";
import { useLineups } from "@/components/lineups/LineupProvider";
import { createSearch, historyLimit, remember } from "@/utils/search";
import { storage, readList } from "@/utils/storage";
import type { SearchItem } from "@/types/search";

const history = storage("valobook:search-history:v1");
export function useSearch() {
  const { published } = useLineups();
  const { visible, image } = useMaps();
  const { visible: agents, avatar } = useAgents();
  const { visible: weapons } = useWeapons();
  const profile = useProfile();
  const { search, byPath } = useMemo(() => {
    const items = searchItemsFor(
      published,
      profile.active,
      visible,
      image,
      agents,
      avatar,
      weapons,
      weaponImage,
    );
    return {
      search: createSearch(items),
      byPath: new Map(items.map((i) => [i.path, i])),
    };
  }, [published, profile.active, visible, image, agents, avatar, weapons]);
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const raw = useSyncExternalStore(history.subscribe, history.read, () => null);
  const recent = useMemo(
    () =>
      [...new Set(readList(raw))]
        .map((p) => byPath.get(p))
        .filter((i): i is SearchItem => !!i)
        .slice(0, historyLimit),
    [byPath, raw],
  );
  const groups = useMemo(() => search(query), [query, search]);
  function submit() {
    const value = query.trim();
    if (!value) return;
    setQuery("");
    setOpen(false);
    router.push("/?q=" + encodeURIComponent(value));
  }
  function select(item: SearchItem, source: "recent" | "quick" | "result") {
    if (source !== "quick")
      history.write(
        JSON.stringify(remember(readList(history.read()), item.path)),
      );
    setQuery("");
    setOpen(false);
    router.push(item.path);
  }
  function remove(path: string) {
    history.write(
      JSON.stringify(
        readList(history.read()).filter((saved) => saved !== path),
      ),
    );
  }
  return {
    query,
    setQuery,
    open,
    setOpen,
    typing: !!query.trim(),
    recent,
    groups,
    submit,
    select,
    remove,
    clear: () => history.write("[]"),
  };
}
