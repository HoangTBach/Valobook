"use client";
import { useSyncExternalStore } from "react";
import { usePathname } from "next/navigation";

const subscribe = () => () => {};
// Trong bản xem trước, nhiều URL dùng cùng một trang tĩnh. Chỉ lấy URL thật sau khi hydrate.
export function useLayoutPath() {
  const path = usePathname();
  return useSyncExternalStore(
    subscribe,
    () => path,
    () => "/",
  );
}
