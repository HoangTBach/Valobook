"use client";
import {
  useEffect,
  useRef,
  useState,
  type ReactNode,
  type CSSProperties,
  type PointerEvent as Pointer,
} from "react";
import Image from "next/image";
import {
  MousePointer2,
  Plus,
  Minus,
  Maximize,
  Minimize,
  RotateCcw,
  Tags,
  Undo2,
  MapPinPlus,
  LocateFixed,
} from "lucide-react";
import type { MapPoint } from "@/types/map";
import type { Point, Pins } from "@/types/management";
import { pointAt } from "@/utils/management";
import Icon from "../ui/Icon";
import s from "./Maps.module.css";

type Props = {
  src: string;
  points: MapPoint[];
  selected?: string;
  onSelect: (point: MapPoint) => void;
  onPlace?: (point: Point) => void;
  onMove?: (p: MapPoint) => void;
  undo?: () => void;
  pins?: Pins;
  counts?: Record<string, number>;
  compact?: boolean;
  toolbarStart?: ReactNode;
  children?: ReactNode;
};
type Drag = {
  id: number;
  x: number;
  y: number;
  marker: MapPoint;
};
export default function RadarBoard({
  src,
  points,
  selected,
  onSelect,
  onPlace,
  onMove,
  undo,
  pins,
  counts,
  compact,
  toolbarStart,
  children,
}: Props) {
  const [mode, setMode] = useState<"add" | "select">("select");
  const [zoom, setZoom] = useState(1);
  const [labels, setLabels] = useState(!compact);
  const [large, setLarge] = useState(false);
  const [moving, setMoving] = useState<MapPoint>();
  const [failed, setFailed] = useState("");
  const viewport = useRef<HTMLDivElement>(null),
    plane = useRef<HTMLDivElement>(null);
  const drag = useRef<Drag | null>(null);
  const skip = useRef(false);
  const editing = !!onMove;
  useEffect(() => {
    function escape(e: KeyboardEvent) {
      if (e.key === "Escape" && !document.querySelector("dialog[open]")) {
        setLarge(false);
        setMode("select");
      }
    }
    document.addEventListener("keydown", escape);
    return () => document.removeEventListener("keydown", escape);
  }, []);
  function scale(n: number) {
    const el = viewport.current;
    if (!el) return;
    const factor = n / zoom;
    const x =
      (el.scrollLeft + el.clientWidth / 2) * factor - el.clientWidth / 2;
    const y =
      (el.scrollTop + el.clientHeight / 2) * factor - el.clientHeight / 2;
    setZoom(n);
    requestAnimationFrame(() =>
      el.scrollTo({ left: x, top: y, behavior: "instant" }),
    );
  }
  function hit(e: { clientX: number; clientY: number }) {
    return pointAt(
      e.clientX,
      e.clientY,
      plane.current!.getBoundingClientRect(),
    );
  }
  function start(e: Pointer<HTMLDivElement>) {
    skip.current = false;
    if (e.button !== 0 || !e.isPrimary) return;
    const target = (e.target as HTMLElement).closest<HTMLElement>("[data-pin]");
    const marker = points.find((p) => p.id === target?.dataset.pin);
    if (!marker || !editing || mode !== "select") return;
    drag.current = {
      id: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      marker,
    };
    (target ?? e.currentTarget).setPointerCapture(e.pointerId);
  }
  function move(e: Pointer<HTMLDivElement>) {
    const d = drag.current;
    if (
      !d ||
      d.id !== e.pointerId ||
      (!skip.current && Math.hypot(e.clientX - d.x, e.clientY - d.y) < 4)
    )
      return;
    skip.current = true;
    setMoving({ ...d.marker, ...hit(e) });
  }
  function finish(e: Pointer<HTMLDivElement>) {
    const d = drag.current;
    if (d && d.id === e.pointerId && skip.current)
      onMove?.({ ...d.marker, ...hit(e) });
    drag.current = null;
    setMoving(undefined);
  }
  const addMode = editing && mode === "add";
  return (
    <div className={s.board} data-large={large} data-compact={!!compact}>
      <div className={s.toolbar}>
        {toolbarStart}
        <button
          type="button"
          hidden={!editing}
          title="Chọn vị trí"
          aria-label="Chọn vị trí"
          aria-pressed={mode === "select"}
          onClick={() => setMode("select")}
        >
          <MousePointer2 />
        </button>
        {editing && (
          <button
            type="button"
            title="Thêm vị trí"
            aria-pressed={addMode}
            disabled={!src}
            onClick={() => setMode(addMode ? "select" : "add")}
          >
            <MapPinPlus />
            Thêm vị trí
          </button>
        )}
        {editing && (
          <button
            type="button"
            aria-label="Hoàn tác vị trí"
            title="Hoàn tác vị trí"
            disabled={!undo}
            onClick={undo}
          >
            <Undo2 />
          </button>
        )}
        <div />
        <button
          type="button"
          aria-label="Thu nhỏ minimap"
          title="Thu nhỏ"
          disabled={zoom === 1}
          onClick={() => scale(zoom - 0.5)}
        >
          <Minus />
        </button>
        <button
          type="button"
          title="Đặt lại góc nhìn"
          aria-label="Đặt lại góc nhìn"
          onClick={() => {
            scale(1);
            setMode("select");
          }}
        >
          {zoom === 1 ? <RotateCcw /> : zoom * 100 + "%"}
        </button>
        <button
          type="button"
          aria-label="Phóng to minimap"
          title="Phóng to"
          disabled={zoom === 4}
          onClick={() => scale(zoom + 0.5)}
        >
          <Plus />
        </button>
        <button
          type="button"
          aria-label="Hiện tên vị trí"
          aria-pressed={labels}
          title="Hiện tên vị trí"
          onClick={() => setLabels(!labels)}
        >
          <Tags />
        </button>
        {!compact && (
          <button
            type="button"
            title={large ? "Thu gọn" : "Toàn màn hình"}
            aria-label={large ? "Thu gọn minimap" : "Toàn màn hình"}
            onClick={() => setLarge(!large)}
          >
            {large ? <Minimize /> : <Maximize />}
          </button>
        )}
      </div>
      {!src || failed === src ? (
        <div className={s.noRadar}>
          <LocateFixed size={35} />
          {!src
            ? "Chọn ảnh minimap để bắt đầu đặt ghim."
            : "Không tải được ảnh minimap."}
        </div>
      ) : (
        <div
          className={s.view}
          ref={viewport}
          data-tool={mode}
          data-zoom={zoom > 1}
        >
          <div
            className={s.plane}
            ref={plane}
            style={{ width: zoom * 100 + "%", "--zoom": zoom } as CSSProperties}
            onPointerDown={start}
            onPointerMove={move}
            onPointerUp={finish}
            onPointerCancel={() => {
              setMoving(undefined);
              drag.current = null;
            }}
            onClick={(e) => {
              if (skip.current || !onPlace || (editing && !addMode)) return;
              onPlace(hit(e));
              if (addMode) setMode("select");
            }}
          >
            <Image
              alt="Minimap"
              fill
              unoptimized
              draggable={false}
              src={src}
              onError={() => setFailed(src)}
            />
            {pins?.from && pins.to && (
              <svg className={s.path} viewBox="0 0 100 100" aria-hidden>
                <line
                  x1={pins.from.x}
                  x2={pins.to.x}
                  y1={pins.from.y}
                  y2={pins.to.y}
                  stroke="white"
                  strokeWidth=".45"
                  strokeDasharray="1.3 1"
                />
              </svg>
            )}
            {points.map((base) => {
              const p = moving?.id === base.id ? moving : base;
              const active = p.id === selected || p.id === moving?.id;
              return (
                <button
                  type="button"
                  key={p.id}
                  aria-label={p.name}
                  aria-pressed={active}
                  title={
                    counts
                      ? p.name + " · " + (counts[p.id] ?? 0) + " lineup"
                      : p.name
                  }
                  className={s.point}
                  data-drag={editing}
                  data-pin={p.id}
                  data-empty={!p.enabled || (counts && !counts[p.id])}
                  data-edge={p.x < 17 ? "left" : p.x > 83 ? "right" : ""}
                  data-bottom={
                    p.y < 14 ||
                    (p.y < 86 &&
                      points.some(
                        (other) =>
                          other.id !== p.id &&
                          other.y <= p.y &&
                          Math.abs(other.x - p.x) * zoom < 22 &&
                          (p.y - other.y) * zoom < 10,
                      ))
                  }
                  style={{ left: p.x + "%", top: p.y + "%" }}
                  onClick={(e) => {
                    e.stopPropagation();
                    if (!skip.current || !e.detail) {
                      onSelect(p);
                      setMode("select");
                    }
                  }}
                >
                  <span />
                  <b data-visible={active || labels}>
                    {p.name}
                    {counts && <em>{counts[p.id] || 0}</em>}
                  </b>
                </button>
              );
            })}
            {(["from", "to"] as const).map((k) => {
              const p = pins?.[k];
              return (
                p && (
                  <span
                    key={k}
                    data-dot={k}
                    className={s.exact}
                    style={{ left: p.x + "%", top: p.y + "%" }}
                  >
                    <Icon name={k === "from" ? "pin" : "target"} size={16} />
                  </span>
                )
              );
            })}
          </div>
        </div>
      )}
      {src && editing && (
        <div className={s.boardFoot}>
          <span>
            {addMode
              ? "Nhấn lên minimap để thêm vị trí"
              : "Chọn ghim để sửa hoặc kéo ghim đến vị trí mới"}
          </span>
          <b>{points.length} vị trí</b>
        </div>
      )}
      {children}
    </div>
  );
}
