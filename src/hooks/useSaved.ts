"use client";
import { useSyncExternalStore } from "react";
import { storage, readList } from "@/utils/storage";
import { useLineups } from "@/components/lineups/LineupProvider";
const store = storage("valobook:saved");
export function useSaved() {
  const { published, loading, problem } = useLineups();
  const raw = useSyncExternalStore<string | null | undefined>(
    store.subscribe,
    store.read,
    () => undefined,
  );
  const valid = new Set(published.map((row) => row.id));
  const ids = new Set(readList(raw ?? null).filter((id) => valid.has(id)));
  function toggle(id: string) {
    const all = new Set(readList(store.read()));
    if (all.has(id)) all.delete(id);
    else all.add(id);
    store.write(JSON.stringify([...all]));
  }
  return { ready: raw !== undefined && !loading && !problem, ids, toggle };
}
