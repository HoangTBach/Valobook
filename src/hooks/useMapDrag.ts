import {
  useRef,
  useState,
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent,
} from "react";
import type { MapPoint } from "@/types/map";
import type { Point } from "@/types/management";

type Editor = {
  points: MapPoint[];
  hit: (event: PointerEvent<HTMLElement>) => Point;
  onMove: (point: MapPoint) => void;
};

type Drag = {
  id: number;
  x: number;
  y: number;
  left: number;
  top: number;
  marker?: MapPoint;
};

export function useMapDrag(zoomed: boolean, editor?: Editor) {
  const drag = useRef<Drag | null>(null);
  const dragged = useRef(false);
  const [moving, setMoving] = useState<MapPoint>();

  function start(e: PointerEvent<HTMLElement>) {
    if (!e.isPrimary || e.button !== 0) return;
    dragged.current = false;
    const target = e.target as Element;
    const pin = target.closest<HTMLElement>("[data-pin]");
    const marker = pin && editor?.points.find((p) => p.id === pin.dataset.pin);
    if (!marker && !zoomed) return;

    drag.current = {
      id: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      left: e.currentTarget.scrollLeft,
      top: e.currentTarget.scrollTop,
      marker: marker ?? undefined,
    };
    // Keep the original click target for taps on a pin or an empty map.
    (pin ?? target).setPointerCapture(e.pointerId);
  }

  function move(e: PointerEvent<HTMLElement>) {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    const dx = e.clientX - d.x;
    const dy = e.clientY - d.y;
    if (!dragged.current && Math.hypot(dx, dy) < 4) return;
    dragged.current = true;
    if (d.marker) {
      if (editor) setMoving({ ...d.marker, ...editor.hit(e) });
    } else if (zoomed) {
      e.currentTarget.scrollLeft = d.left - dx;
      e.currentTarget.scrollTop = d.top - dy;
    }
  }

  function finish(e: PointerEvent<HTMLElement>) {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    drag.current = null;
    if (!d.marker) return;
    setMoving(undefined);
    if (e.type === "pointerup" && dragged.current && editor) {
      editor.onMove({ ...d.marker, ...editor.hit(e) });
    }
  }

  function blockDragClick(e: MouseEvent<HTMLElement>) {
    // A drag can end with a click. Keep keyboard activation (detail 0).
    if (!dragged.current || e.detail === 0) return;
    e.preventDefault();
    e.stopPropagation();
  }

  function keyDown(e: KeyboardEvent<HTMLElement>) {
    if (!zoomed || e.altKey || e.ctrlKey || e.metaKey) return;
    const dx = Number(e.key === "ArrowRight") - Number(e.key === "ArrowLeft");
    const dy = Number(e.key === "ArrowDown") - Number(e.key === "ArrowUp");
    if (!dx && !dy) return;
    e.preventDefault();
    e.currentTarget.scrollBy(dx * 40, dy * 40);
  }

  return {
    moving,
    handlers: {
      onPointerDown: start,
      onPointerMove: move,
      onPointerUp: finish,
      onPointerCancel: finish,
      onLostPointerCapture: finish,
      onClickCapture: blockDragClick,
      onKeyDown: keyDown,
      tabIndex: zoomed ? 0 : undefined,
    },
  };
}
