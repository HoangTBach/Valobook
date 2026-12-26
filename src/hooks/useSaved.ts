"use client";
import { useSyncExternalStore } from "react";
import { storage, readList } from "@/utils/storage";
import lineups from "@/data/lineups.json";

const store = storage("valobook:saved");
const valid = new Set(lineups.map((item) => item.id));

function savedIds(raw: string | null | undefined) {
  return new Set(readList(raw ?? null).filter((id) => valid.has(id)));
}

export function useSaved() {
  // undefined là lúc máy chủ chưa thể đọc storage. null là đã đọc và chưa có mục nào.
  const raw = useSyncExternalStore<string | null | undefined>(
    store.subscribe,
    store.read,
    () => undefined,
  );
  function toggle(id: string) {
    const ids = savedIds(store.read());
    if (ids.has(id)) ids.delete(id);
    else ids.add(id);
    store.write(JSON.stringify([...ids]));
  }
  return { ready: raw !== undefined, ids: savedIds(raw), toggle };
}
