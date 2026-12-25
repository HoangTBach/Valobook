// Hỗ trợ nhiều tab, vẫn dùng được trong bộ nhớ nếu trình duyệt chặn localStorage.
export function storage(key: string) {
  const listeners = new Set<() => void>();
  let fallback: string | null = null;
  let memoryOnly = false;
  const notify = () => listeners.forEach((fn) => fn());
  function read() {
    if (memoryOnly) return fallback;
    try {
      return window.localStorage.getItem(key);
    } catch {
      return fallback;
    }
  }
  function write(value: string) {
    fallback = value;
    try {
      window.localStorage.setItem(key, value);
    } catch {
      memoryOnly = true;
    }
    notify();
  }
  function subscribe(fn: () => void) {
    listeners.add(fn);
    const onStorage = (e: StorageEvent) => {
      if (e.key === key || e.key === null) fn();
    };
    window.addEventListener("storage", onStorage);
    return () => {
      listeners.delete(fn);
      window.removeEventListener("storage", onStorage);
    };
  }
  return { read, write, subscribe };
}
export function readList(raw: string | null): string[] {
  try {
    const a: unknown = JSON.parse(raw ?? "[]");
    return Array.isArray(a)
      ? a.filter((s): s is string => typeof s === "string")
      : [];
  } catch {
    return [];
  }
}
