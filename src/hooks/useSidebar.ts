import { useSyncExternalStore, useRef, useState, useEffect } from "react";
import { storage } from "@/utils/storage";
const preference = storage("valobook:collapsed");
const mobile = "(max-width: 820px)";
function subscribe(fn: () => void) {
  const media = window.matchMedia(mobile);
  media.addEventListener("change", fn);
  return () => media.removeEventListener("change", fn);
}
export function useSidebar() {
  const narrow = useSyncExternalStore(
    subscribe,
    () => window.matchMedia(mobile).matches,
    () => false,
  );
  const collapsed = useSyncExternalStore(
    preference.subscribe,
    () => preference.read() === "1",
    () => false,
  );
  const [open, setOpen] = useState(false);
  const drawer = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (!narrow) drawer.current?.close();
  }, [narrow]);
  function toggle() {
    if (narrow) {
      drawer.current?.showModal();
      setOpen(true);
    } else preference.write(collapsed ? "0" : "1");
  }
  return {
    drawer,
    open,
    narrow,
    collapsed,
    toggle,
    close: () => drawer.current?.close(),
    onClose: () => setOpen(false),
  };
}
