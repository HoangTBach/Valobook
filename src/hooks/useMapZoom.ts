import { useCallback, useLayoutEffect, useRef, useState } from "react";

export const MAX_MAP_ZOOM = 4;

type Focus = { x: number; y: number };
type Anchor = { clientX: number; clientY: number; focus: Focus };

export function useMapZoom<T extends HTMLElement>() {
  const [zoom, setZoom] = useState(1);
  const plane = useRef<T>(null);
  const anchor = useRef<Anchor | null>(null);

  // Store the point under the cursor in image coordinates before resizing.
  const scale = useCallback(
    (
      next: number | ((value: number) => number),
      focus?: Focus,
      event?: WheelEvent,
    ) => {
      const map = plane.current;
      const frame = map?.parentElement;
      if (!map || !frame) return;
      const image = map.getBoundingClientRect();
      if (!image.width || !image.height) return;
      const box = frame.getBoundingClientRect();
      const clientX = event?.clientX ?? box.left + box.width / 2;
      const clientY = event?.clientY ?? box.top + box.height / 2;
      anchor.current = {
        clientX,
        clientY,
        focus: focus ?? {
          x: (clientX - image.left) / image.width,
          y: (clientY - image.top) / image.height,
        },
      };
      setZoom((prev) => {
        const value = typeof next === "number" ? next : next(prev);
        return Math.max(
          1,
          Math.min(MAX_MAP_ZOOM, Math.round(value * 100) / 100),
        );
      });
    },
    [],
  );

  useLayoutEffect(() => {
    const map = plane.current;
    const frame = map?.parentElement;
    const at = anchor.current;
    if (!map || !frame || !at) return;
    anchor.current = null;
    const image = map.getBoundingClientRect();
    const dx = image.left + at.focus.x * image.width - at.clientX;
    const dy = image.top + at.focus.y * image.height - at.clientY;
    frame.scrollTo({
      left: zoom === 1 ? 0 : frame.scrollLeft + dx,
      top: zoom === 1 ? 0 : frame.scrollTop + dy,
      behavior: "instant",
    });
  }, [zoom]);

  // A native listener can cancel page scrolling only inside this viewport.
  const viewport = useCallback(
    (el: HTMLElement | null) => {
      if (!el) return;
      function wheel(event: WheelEvent) {
        if (event.ctrlKey || event.metaKey || !event.deltaY) return;
        event.preventDefault();
        if (event.buttons) return;
        const unit =
          event.deltaMode === 1 ? 32 : event.deltaMode === 2 ? 100 : 1;
        const delta = Math.min(100, Math.abs(event.deltaY) * unit);
        const step = Math.sign(event.deltaY) * Math.max(0.01, delta / 400);
        scale((value) => value - step, undefined, event);
      }
      el.addEventListener("wheel", wheel, { passive: false });
      return () => el.removeEventListener("wheel", wheel);
    },
    [scale],
  );

  return { zoom, scale, plane, viewport };
}
