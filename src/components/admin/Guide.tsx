import {
  useCallback,
  useEffect,
  useSyncExternalStore,
  useId,
  useRef,
  useState,
  type CSSProperties,
  type MouseEvent,
  type KeyboardEvent,
} from "react";
import { useAgents } from "../agents/AgentProvider";
import Image from "next/image";
import { Search, RotateCcw, X, Pencil } from "lucide-react";
import Icon from "@/components/ui/Icon";
import { useMaps } from "@/components/maps/MapProvider";
import { freePinName, findPoint } from "@/utils/maps";
import { mapUrl } from "@/lib/supabase/maps";
import RadarBoard from "@/components/maps/RadarBoard";
import { useLineups } from "../lineups/LineupProvider";
import { chargeLabels, pointAt, stepTitles } from "@/utils/management";
import type {
  Draft,
  Entry,
  GuideStep,
  Point,
  PendingFiles,
  Pins,
} from "@/types/management";
import { Dialog } from "./Dialog";
import s from "./Editor.module.css";
import a from "./Admin.module.css";

export function choosePoint(e: MouseEvent<HTMLElement>) {
  return pointAt(e.clientX, e.clientY, e.currentTarget.getBoundingClientRect());
}
function pinStyle(p: Point): CSSProperties {
  return { left: p.x + "%", top: p.y + "%" };
}
export function Stats({ data }: { data: Draft }) {
  return (
    <div className={s.stats}>
      <div>
        Thao tác<strong>{data.action || "Chưa chọn"}</strong>
      </div>
      {data.steps[1]?.mouseButton && (
        <div>
          Nút chuột
          <strong>
            {data.steps[1].mouseButton === "right"
              ? "Chuột phải"
              : "Chuột trái"}
          </strong>
        </div>
      )}
      {data.charge !== null && (
        <div>
          Lực bắn<strong>{chargeLabels[data.charge]}</strong>
        </div>
      )}
      {data.bounces !== null && (
        <div>
          Số lần nảy
          <strong>{data.bounces ? data.bounces + " lần" : "Không nảy"}</strong>
        </div>
      )}
    </div>
  );
}
function magnification(step: GuideStep) {
  return step.zoom === 0 || step.zoom === 2 || step.zoom === 5 ? step.zoom : 3;
}
function AimLens({
  src,
  pin,
  scale,
}: {
  src: string;
  pin: Point;
  scale: number;
}) {
  const filterId = useId();
  return (
    <span
      aria-hidden="true"
      className={s.lens}
      data-corner={pin.x < 50 ? "right" : "left"}
      style={{ "--power": scale } as CSSProperties}
    >
      {/* Chỉ làm nét vùng ảnh trong kính, không áp dụng cho nhãn hay ảnh gốc. */}
      <svg width="0" height="0">
        <defs>
          <filter id={filterId} colorInterpolationFilters="sRGB">
            <feGaussianBlur
              in="SourceGraphic"
              stdDeviation={scale === 5 ? 1.1 : 0.8}
              result="soft"
            />
            <feComposite
              in="SourceGraphic"
              in2="soft"
              operator="arithmetic"
              k2="1.55"
              k3="-0.55"
            />
          </filter>
        </defs>
      </svg>
      <span className={s.lensCrop} style={{ filter: `url(#${filterId})` }}>
        <span
          className={s.lensPhoto}
          style={{ transform: `translate(-${pin.x}%, -${pin.y}%)` }}
        >
          <Image src={src} alt="" unoptimized fill draggable={false} />
        </span>
      </span>
      <b>{scale}×</b>
    </span>
  );
}

export function GuidePhoto({
  step,
  file,
  aim = false,
  cover = false,
}: {
  cover?: boolean;
  step: GuideStep;
  file?: File;
  aim?: boolean;
}) {
  const { photos } = useLineups();
  // Chỉ tải ảnh bìa gần vùng xem, nhất là danh sách dài bên cạnh minimap.
  const placeholder = useRef<HTMLSpanElement>(null);
  const [visible, setVisible] = useState(!cover);
  useEffect(() => {
    const node = placeholder.current;
    if (!node || visible) return;
    if (!window.IntersectionObserver) {
      const id = requestAnimationFrame(() => setVisible(true));
      return () => cancelAnimationFrame(id);
    }
    const observer = new IntersectionObserver(
      ([item]) => {
        if (item.isIntersecting) setVisible(true);
      },
      { rootMargin: "200px" },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [visible]);
  const ref = visible ? file || step.image : undefined;
  const local =
    typeof ref === "string" && /^\/images\/steps\/\d\d-[123]\.png$/.test(ref);
  const [failed, setFailed] = useState<string>();
  const subscribe = useCallback(
    (notify: () => void) =>
      ref && !local ? photos.subscribe(ref, notify) : () => {},
    [photos, ref, local],
  );
  const url = useSyncExternalStore(
    subscribe,
    () => (local ? ref : ref ? photos.read(ref) : undefined),
    () => undefined,
  );
  if (!visible)
    return (
      <span
        ref={placeholder}
        aria-hidden
        style={{ position: "absolute", inset: 0 }}
      />
    );
  if (!ref) return <span>Chưa có ảnh</span>;
  if (url === undefined) return <span>Đang tải ảnh…</span>;
  if (!url || url === failed) return <span>Không tải được ảnh</span>;
  if (cover)
    return (
      <Image
        src={url}
        fill
        alt=""
        onError={() => setFailed(url)}
        unoptimized
        draggable={false}
        style={{ objectFit: "cover" }}
      />
    );
  const pin = step.pin;
  const scale = aim ? magnification(step) : 0;
  return (
    <span className={s.viewport} key={url}>
      <span className={s.surface} data-image-frame="">
        <Image
          src={url}
          alt="Ảnh hướng dẫn"
          loading="eager"
          fetchPriority="high"
          unoptimized
          fill
          draggable={false}
          className={s.photo}
          onLoad={({ currentTarget: img }) => {
            // Căn dấu và kính lúp theo ảnh thật, bỏ qua dải trống khi khác tỉ lệ 16:9.
            if (img.naturalHeight)
              img.parentElement?.parentElement?.style.setProperty(
                "--aspect",
                String(img.naturalWidth / img.naturalHeight),
              );
          }}
          onError={() => setFailed(url)}
        />
        {pin && <span className={s.pin} style={pinStyle(pin)} />}
      </span>
      {pin && scale > 0 && <AimLens src={url} pin={pin} scale={scale} />}
    </span>
  );
}

function Tabs({ tab, onTab }: { tab: number; onTab: (i: number) => void }) {
  return (
    <div className={s.tabs} style={{ "--tab": tab } as CSSProperties}>
      {stepTitles.map((t, i) => (
        <button
          type="button"
          key={t}
          aria-pressed={tab === i}
          onClick={() => onTab(i)}
        >
          <b>{i + 1}</b>
          {t}
        </button>
      ))}
    </div>
  );
}
export function Zoom({
  aim,
  step,
  file,
  close,
}: {
  aim: boolean;
  step: GuideStep;
  file?: File;
  close: () => void;
}) {
  return (
    <Dialog title="Phóng to" close={close} width={1040}>
      <h2>Ảnh hướng dẫn</h2>
      <div className={s.zoom}>
        <GuidePhoto step={step} file={file} aim={aim} />
      </div>
      <p>{step.text}</p>
    </Dialog>
  );
}
export function StepPanel({
  data,
  files,
  tab,
  onTab,
  update,
  upload,
}: {
  data: Draft;
  files: PendingFiles;
  tab: number;
  onTab: (i: number) => void;
  update: (step: GuideStep) => void;
  upload: (f?: File) => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [zoom, setZoom] = useState(false);
  const step = data.steps[tab],
    file = files[tab],
    photo = !!(step.image || file);
  const aim = tab === 1;
  function mark(e: MouseEvent<HTMLButtonElement>) {
    const frame = e.currentTarget
      .querySelector("[data-image-frame]")
      ?.getBoundingClientRect();
    if (!frame || !frame.width || !frame.height) return;
    if (!e.detail && e.type === "click") {
      update({ ...step, pin: step.pin ?? { x: 50, y: 50 } });
      return;
    }
    if (
      e.clientX < frame.left ||
      e.clientX > frame.right ||
      e.clientY < frame.top ||
      e.clientY > frame.bottom
    )
      return;
    update({ ...step, pin: pointAt(e.clientX, e.clientY, frame) });
  }
  function nudge(e: KeyboardEvent<HTMLButtonElement>) {
    if (
      !aim ||
      !step.pin ||
      !["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(e.key)
    )
      return;
    e.preventDefault();
    const delta = e.shiftKey ? 1 : 0.1;
    const dx =
      e.key === "ArrowLeft" ? -delta : e.key === "ArrowRight" ? delta : 0;
    const dy = e.key === "ArrowUp" ? -delta : e.key === "ArrowDown" ? delta : 0;
    const limit = (n: number) =>
      Math.max(0, Math.min(100, Math.round(n * 100) / 100));
    update({
      ...step,
      pin: { x: limit(step.pin.x + dx), y: limit(step.pin.y + dy) },
    });
  }
  const done = data.steps.filter(
    (item, i) => item.image || files[i] || item.text.trim(),
  ).length;
  return (
    <>
      <div className={s.panelHead}>
        <h2>
          <Icon name="guide" />
          Hướng dẫn thực hiện
        </h2>
        <span data-done={done === 3}>{done}/3 bước</span>
      </div>
      <Tabs tab={tab} onTab={onTab} />
      <div
        className={s.drop}
        key={tab}
        data-photo={photo}
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          if (e.dataTransfer.files[0]) upload(e.dataTransfer.files[0]);
        }}
      >
        <input
          hidden
          type="file"
          ref={input}
          aria-label="Chọn ảnh hướng dẫn"
          accept="image/png,image/jpeg,image/webp"
          onChange={(e) => {
            if (e.target.files?.[0]) upload(e.target.files[0]);
            e.target.value = "";
          }}
        />
        {photo ? (
          <>
            <button
              type="button"
              aria-label="Đánh dấu vị trí"
              className={s.mark}
              onClick={mark}
              onKeyDown={nudge}
              onPointerDown={(e) => {
                if (aim && e.pointerType === "mouse" && e.button === 0)
                  e.currentTarget.setPointerCapture(e.pointerId);
              }}
              onPointerMove={(e) => {
                if (
                  aim &&
                  e.buttons === 1 &&
                  e.pointerType === "mouse" &&
                  e.currentTarget.hasPointerCapture(e.pointerId)
                )
                  mark(e);
              }}
            >
              <GuidePhoto step={step} file={file} aim={aim} />
            </button>
            <div className={s.imgTools}>
              <button
                type="button"
                aria-label="Phóng to"
                onClick={() => setZoom(true)}
              >
                <Icon name="expand" size={16} />
              </button>
              <button
                type="button"
                aria-label="Xóa ảnh"
                onClick={() => upload()}
              >
                <Icon name="trash" size={17} />
              </button>
            </div>
            <button
              type="button"
              className={s.replace}
              onClick={() => input.current?.click()}
            >
              <Icon name="guide" size={17} />
              Đổi ảnh
            </button>
          </>
        ) : (
          <button
            type="button"
            className={s.addPhoto}
            onClick={() => input.current?.click()}
          >
            <Icon name="upload" size={27} />
            <strong>Thêm ảnh {stepTitles[tab].toLowerCase()}</strong>
            <span>Chọn, kéo thả hoặc dán ảnh</span>
            <span>JPG, PNG, WebP · Tối đa 10 MB</span>
          </button>
        )}
      </div>
      <div className={s.help}>
        {photo ? (
          <>
            <span>
              <Icon name="mouse" size={14} />{" "}
              {aim
                ? step.pin
                  ? "Chạm để dời tâm hoặc dùng phím mũi tên"
                  : "Chạm vào điểm ngắm để phóng to"
                : "Chạm vào ảnh để đánh dấu vị trí"}
            </span>
            <button
              type="button"
              disabled={!step.pin}
              onClick={() =>
                update({ ...step, pin: undefined, zoom: undefined })
              }
            >
              <Icon name="redo" size={15} />
              Xóa dấu
            </button>
          </>
        ) : (
          "Có thể chỉ ghi mô tả nếu chưa có ảnh."
        )}
      </div>
      {aim && photo && step.pin && (
        <div className={s.magnifier}>
          <span>
            <Search size={16} aria-hidden /> Phóng điểm ngắm
          </span>
          <div role="group" aria-label="Độ phóng đại">
            {([0, 2, 3, 5] as const).map((power) => (
              <button
                key={power}
                type="button"
                aria-pressed={magnification(step) === power}
                onClick={() => update({ ...step, zoom: power })}
              >
                {power ? power + "×" : "Tắt"}
              </button>
            ))}
          </div>
        </div>
      )}
      {(data.charge !== null ||
        data.bounces !== null ||
        data.steps[1]?.mouseButton) && <Stats data={data} />}
      <label className={s.note}>
        <span>
          Mô tả {stepTitles[tab].toLowerCase()}{" "}
          <small>{step.text.length}/700</small>
        </span>
        <textarea
          value={step.text}
          maxLength={700}
          onChange={(e) => update({ ...step, text: e.target.value })}
          placeholder={
            [
              "Đứng ở đâu? Mốc nào để căn vị trí?",
              "Đặt tâm ngắm ở đâu?",
              "Kỹ năng đáp xuống vị trí nào?",
            ][tab]
          }
        />
      </label>
      {zoom && (
        <Zoom
          aim={tab === 1}
          step={step}
          file={file}
          close={() => setZoom(false)}
        />
      )}
    </>
  );
}
export function Preview({
  data,
  files,
  close,
  initial,
  reading = false,
}: {
  reading?: boolean;
  data: Draft;
  files: PendingFiles;
  close: () => void;
  initial: number;
}) {
  const [tab, setTab] = useState(initial);
  const [zoom, setZoom] = useState(false);
  const step = data.steps[tab];
  const { avatar } = useAgents();
  return (
    <Dialog
      title={reading ? "Hướng dẫn lineup" : "Xem trước"}
      width={680}
      close={close}
    >
      <h2>{reading ? "Hướng dẫn lineup" : "Xem trước"}</h2>
      <div className={s.person}>
        <Image
          unoptimized
          src={avatar(data.agentSlug)}
          width={44}
          height={44}
          alt=""
        />
        <div>
          <strong>{data.goal || "Lineup chưa đặt tên"}</strong>
          <span>
            {data.agent} · {data.key} · {data.skill}
          </span>
        </div>
      </div>
      <div className={s.tags}>
        <span>
          {data.map} · {data.site === "Mid" ? "Mid" : "Site " + data.site}
        </span>
        <span data-side={data.side}>
          {data.side === "atk" ? "Tấn công" : "Phòng thủ"}
        </span>
        <span>{data.action || "Chưa chọn thao tác"}</span>
      </div>
      <div className={s.where}>
        <Icon name="pin" size={16} />
        {data.fromPos || "Điểm đứng"} <Icon name="right" size={16} />
        <Icon name="target" size={16} />
        {data.toPos || "Điểm rơi"}
      </div>
      <Tabs tab={tab} onTab={setTab} />
      {(files[tab] || step.image) && (
        <button
          type="button"
          className={s.zoom}
          aria-label="Xem ảnh lớn"
          onClick={() => setZoom(true)}
        >
          <GuidePhoto step={step} file={files[tab]} aim={tab === 1} />
        </button>
      )}
      {(data.charge !== null ||
        data.bounces !== null ||
        data.steps[1]?.mouseButton) && <Stats data={data} />}
      <p className={s.description}>{step.text || "Chưa có mô tả."}</p>
      <div className={a.end}>
        <button className={a.secondary} onClick={close}>
          {reading ? "Đóng hướng dẫn" : "Tiếp tục sửa"}
        </button>
      </div>
      {zoom && (
        <Zoom
          aim={tab === 1}
          step={step}
          file={files[tab]}
          close={() => setZoom(false)}
        />
      )}
    </Dialog>
  );
}
export function RadarMap({ slug, pins }: { slug: string; pins: Pins }) {
  const { maps } = useMaps();
  const radar = maps.find((m) => m.slug === slug)?.minimap;
  return (
    <span aria-hidden="true" className={s.radarArt}>
      {radar && <Image unoptimized fill src={mapUrl(radar)} alt="" />}
      {pins.from && pins.to && (
        <svg viewBox="0 0 100 100" aria-hidden="true">
          <line
            x1={pins.from.x}
            y1={pins.from.y}
            x2={pins.to.x}
            y2={pins.to.y}
            stroke="white"
            strokeWidth=".45"
            strokeDasharray="1.1 .8"
          />
        </svg>
      )}
      {(["from", "to"] as const).map(
        (k) =>
          pins[k] && (
            <span key={k} style={pinStyle(pins[k])} data-kind={k}>
              <Icon name={k === "from" ? "pin" : "target"} size={16} />
            </span>
          ),
      )}
    </span>
  );
}

export function MapPicker({
  data,
  apply,
  close,
}: {
  data: Draft;
  apply: (fields: Pick<Draft, "pins" | "fromPos" | "toPos">) => void;
  close: () => void;
}) {
  const map = useMaps().maps.find((m) => m.slug === data.mapSlug);
  const points = map?.positions.filter((p) => p.enabled) ?? [];
  const [names, setNames] = useState({
    fromPos: data.fromPos,
    toPos: data.toPos,
  });
  const [pins, setPins] = useState<Pins>({ ...data.pins });
  const [focus, setFocus] = useState<"from" | "to">(
    data.pins.from && !data.pins.to ? "to" : "from",
  );
  const other = focus === "from" ? "to" : "from";
  const key = focus === "from" ? "fromPos" : "toPos";
  const label = focus === "from" ? "điểm đứng" : "điểm rơi";
  function place(point: Point, name?: string) {
    setPins({ ...pins, [focus]: point });
    setNames({ ...names, [key]: name ?? freePinName(points, point) });
    if (!pins[other]) setFocus(other);
  }
  function confirm() {
    const result = { ...names, pins: { ...pins } };
    for (const k of ["from", "to"] as const) {
      const pin = pins[k];
      if (!pin) continue;
      const field = k === "from" ? "fromPos" : "toPos";
      const name = names[field].trim() || freePinName(points, pin);
      result[field] = name;
      const known = findPoint(points, name);
      if (known && name !== data[field])
        result.pins[k] = { x: known.x, y: known.y };
    }
    apply(result);
  }
  return (
    <Dialog title="Chọn vị trí" width={550} close={close}>
      <h2>{data.map} · Chọn vị trí</h2>
      <div className={s.pinMode} role="group" aria-label="Chọn ghim cần đặt">
        {(["from", "to"] as const).map((k) => {
          const field = k === "from" ? "fromPos" : "toPos";
          const caption = k === "from" ? "Điểm đứng" : "Điểm rơi";
          const pin = pins[k];
          const named =
            pin && points.some((p) => p.x === pin.x && p.y === pin.y);
          const editable = pin && !named;
          return (
            <div key={k} className={s.pinChoice}>
              <button
                type="button"
                onClick={() => setFocus(k)}
                data-kind={k}
                aria-pressed={focus === k}
                aria-label={
                  caption + (names[field] ? " · " + names[field] : "")
                }
              >
                <span>
                  <Icon name={k === "from" ? "pin" : "target"} size={14} />
                  {caption}
                  {pin && <Icon name="check" size={14} />}
                </span>
                <strong aria-hidden={!!editable}>
                  {editable ? " " : names[field] || "Chưa ghim"}
                </strong>
              </button>
              {editable && (
                <label className={s.pinName}>
                  <input
                    aria-label={"Tên " + caption.toLowerCase()}
                    value={names[field]}
                    maxLength={60}
                    placeholder="Đặt tên vị trí"
                    autoComplete="off"
                    onFocus={(e) => e.currentTarget.select()}
                    onChange={(e) =>
                      setNames({ ...names, [field]: e.target.value })
                    }
                  />
                  <Pencil size={13} aria-hidden />
                </label>
              )}
            </div>
          );
        })}
      </div>
      {map && (
        <RadarBoard
          compact
          src={mapUrl(map.minimap)}
          points={points}
          pins={pins}
          onPlace={place}
          onSelect={({ x, y, name }) => place({ x, y }, name)}
        />
      )}
      <div className={s.pinActions}>
        <span aria-live="polite">Chọn {label} trên sơ đồ</span>
        <button
          className={s.pinTool}
          title={"Xóa " + label}
          aria-label={"Xóa " + label}
          disabled={!pins[focus] && !names[key]}
          onClick={() => {
            setPins({ ...pins, [focus]: undefined });
            setNames({ ...names, [key]: "" });
          }}
        >
          <X size={17} />
        </button>
        <button
          className={s.pinTool}
          aria-label="Đặt lại ghim"
          title="Khôi phục vị trí ban đầu"
          onClick={() => {
            setNames({ fromPos: data.fromPos, toPos: data.toPos });
            setPins({ ...data.pins });
            setFocus(data.pins.from && !data.pins.to ? "to" : "from");
          }}
        >
          <RotateCcw size={16} />
        </button>
        <button className={a.primary} onClick={confirm}>
          Áp dụng
        </button>
      </div>
    </Dialog>
  );
}
export function Templates({
  rows,
  choose,
  close,
}: {
  rows: Entry[];
  choose: (row: Entry) => void;
  close: () => void;
}) {
  const { image: mapImage } = useMaps();
  const { avatar } = useAgents();
  return (
    <Dialog title="Chọn mẫu lineup" width={574} close={close}>
      <h2>Chọn mẫu lineup</h2>
      <p className={s.description}>
        Chọn mẫu để điền sẵn thông số và ba bước hướng dẫn.
      </p>
      <div className={s.templates}>
        {rows.map((row) => (
          <button key={row.id} onClick={() => choose(row)}>
            <Image
              unoptimized
              src={avatar(row.agentSlug)}
              width={48}
              height={48}
              alt=""
            />
            <span>
              <strong>
                {row.agent} <kbd>{row.key}</kbd>
              </strong>
              {row.skill}
            </span>
            <b
              style={{
                backgroundImage:
                  "linear-gradient(#0d10175c,#0d101797),url(" +
                  mapImage(row.mapSlug) +
                  ")",
              }}
            >
              {row.map}
            </b>
            <Icon name="right" size={17} />
          </button>
        ))}
        {!rows.length && <p>Chưa có mẫu. Hãy tạo lineup đầu tiên.</p>}
      </div>
    </Dialog>
  );
}
