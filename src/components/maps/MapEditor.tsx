"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  Check,
  ImagePlus,
  MapPin,
  Map as MapIcon,
  Save,
  Trash2,
  EyeOff,
  Eye,
  Trophy,
  SlidersHorizontal,
  Pencil,
  LoaderCircle,
} from "lucide-react";
import { useProfile } from "@/hooks/useProfile";
import { useLineups } from "../lineups/LineupProvider";
import { normalize } from "@/utils/search";
import { areas, emptyMap, slugOf, validateMap, belongs } from "@/utils/maps";
import { checkFile } from "@/utils/management";
import { mapUrl, mapError, saveMap } from "@/lib/supabase/maps";
import { useMaps } from "./MapProvider";
import { routes } from "@/constants/routes";
import type { MapRecord, MapPoint, MapFiles } from "@/types/map";
import { LoadingMaps, SearchBox } from "./MapLibrary";
import RadarBoard from "./RadarBoard";
import { Dialog } from "../admin/Dialog";
import s from "./Maps.module.css";
import a from "../admin/Admin.module.css";

function Switch({
  label,
  checked,
  onChange,
  children,
  icon,
}: {
  label: string;
  checked: boolean;
  onChange: () => void;
  children?: ReactNode;
  icon?: ReactNode;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={onChange}
      className={s.switch}
    >
      {icon && <span className={s.settingIcon}>{icon}</span>}
      <span>
        {label}
        {children}
      </span>
      <i />
    </button>
  );
}
function PointForm({
  item,
  record,
  used,
  close,
  apply,
}: {
  item: MapPoint;
  record: MapRecord;
  used: boolean;
  close: () => void;
  apply: (p?: MapPoint) => void;
}) {
  const [name, setName] = useState(item.name);
  const [site, setSite] = useState(item.site);
  const [aliases, setAliases] = useState(item.aliases.join(", "));
  const [enabled, setEnabled] = useState(item.enabled);
  const [confirm, setConfirm] = useState(false);
  const editing = record.positions.some((p) => p.id === item.id);
  const duplicate = record.positions.some(
    (p) =>
      p.id !== item.id && p.name.toLowerCase() === name.trim().toLowerCase(),
  );
  const title = editing ? "Chỉnh sửa vị trí" : "Thêm vị trí";
  return (
    <Dialog title={title} close={close} width={420}>
      <form
        className={s.pointForm}
        onSubmit={(e) => {
          e.preventDefault();
          if (!name.trim() || duplicate || confirm) return;
          apply({
            ...item,
            name: name.trim(),
            site,
            enabled,
            aliases: [
              ...new Set(
                aliases
                  .split(",")
                  .map((t) => t.trim())
                  .filter(Boolean),
              ),
            ],
          });
        }}
      >
        <h2>
          <MapPin />
          {title}
        </h2>
        <p className={s.coords}>
          X {item.x.toFixed(2)}%　 Y {item.y.toFixed(2)}%
        </p>
        <label>
          Tên vị trí
          <input
            autoFocus
            required
            maxLength={60}
            placeholder="VD. C Long"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </label>
        {duplicate && (
          <span className={s.error}>
            Tên vị trí đã tồn tại trên bản đồ này.
          </span>
        )}
        <div>
          Khu vực
          <div className={s.areas}>
            {[...record.sites, "Chung"].map((v) => (
              <button
                key={v}
                type="button"
                aria-pressed={v === site}
                onClick={() => setSite(v)}
              >
                {v}
              </button>
            ))}
          </div>
        </div>
        <label>
          Tên gọi khác
          <input
            maxLength={160}
            placeholder="VD. Long C, Đường dài C"
            value={aliases}
            onChange={(e) => setAliases(e.target.value)}
          />
        </label>
        <Switch
          label="Sử dụng vị trí"
          checked={enabled}
          onChange={() => setEnabled(!enabled)}
        />
        {used && (
          <small>
            Đã có lineup dùng ghim này. Bạn có thể ngừng sử dụng để giữ các liên
            kết cũ.
          </small>
        )}
        {confirm && <span role="alert">Xóa vị trí này khỏi bản đồ?</span>}
        <div className={s.actions}>
          {editing && !used && (
            <button
              type="button"
              className={s.danger}
              aria-label="Xóa vị trí"
              onClick={() => (confirm ? apply() : setConfirm(true))}
            >
              <Trash2 size={16} />
              {confirm ? "Xác nhận xóa" : "Xóa"}
            </button>
          )}
          <button
            type="button"
            className={a.secondary}
            onClick={confirm ? () => setConfirm(false) : close}
          >
            Hủy
          </button>
          {!confirm && (
            <button className={a.primary} disabled={!name.trim() || duplicate}>
              {editing ? "Cập nhật" : "Thêm vị trí"}
            </button>
          )}
        </div>
      </form>
    </Dialog>
  );
}

function Form({ initial }: { initial: MapRecord }) {
  const { uid } = useProfile();
  const { maps, reload } = useMaps();
  const lib = useLineups();
  const router = useRouter();
  const [data, setData] = useState(initial);
  const [files, setFiles] = useState<MapFiles>({});
  const [previous, setPrevious] = useState<MapPoint[][]>([]);
  const [selected, setSelected] = useState("");
  const [edit, setEdit] = useState<MapPoint>();
  const [term, search] = useState("");
  const [area, filter] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const uploads = useRef(new Set<string>());
  const submitted = useRef(false);
  const [original] = useState(initial);
  const dirty = data !== original;
  const linked = lib.entries.filter((e) => e.mapSlug === initial.slug);
  const points = data.positions;
  const list = points
    .filter(
      (p) =>
        (!area || p.site === area) &&
        normalize([p.name, ...p.aliases].join(" ")).includes(normalize(term)),
    )
    .sort((x, y) => x.name.localeCompare(y.name));
  const title = initial.id ? "Chỉnh sửa bản đồ" : "Thêm bản đồ";
  useEffect(() => {
    const refs = uploads.current;
    return () => refs.forEach((src) => URL.revokeObjectURL(src));
  }, []);
  useEffect(() => {
    if (!dirty) return;
    function leave(e: BeforeUnloadEvent) {
      if (!submitted.current) {
        e.preventDefault();
        e.returnValue = true;
      }
    }
    function navigate(e: MouseEvent) {
      const anchor = (e.target as Element)?.closest?.("a[href]");
      if (
        !anchor ||
        submitted.current ||
        e.ctrlKey ||
        e.metaKey ||
        e.shiftKey ||
        e.altKey ||
        anchor.getAttribute("target") === "_blank"
      )
        return;
      if (busy || !window.confirm("Rời trang và bỏ các thay đổi chưa lưu?")) {
        e.preventDefault();
        e.stopPropagation();
      }
    }
    window.addEventListener("beforeunload", leave);
    document.addEventListener("click", navigate, true);
    return () => {
      window.removeEventListener("beforeunload", leave);
      document.removeEventListener("click", navigate, true);
    };
  }, [dirty, busy]);
  function change(update: Partial<MapRecord>) {
    setData((prev) => ({ ...prev, ...update }));
    setError("");
  }
  function update(next: MapPoint[], id = "") {
    setPrevious((p) => [...p.slice(-29), points]);
    setSelected(id);
    change({ positions: next });
    setEdit(undefined);
    search("");
    filter("");
  }
  function put(p: MapPoint) {
    update(
      points.some((x) => x.id === p.id)
        ? points.map((x) => (x.id === p.id ? p : x))
        : [...points, p],
      p.id,
    );
  }
  function undo() {
    const prev = previous.at(-1);
    if (!prev) return;
    setPrevious((p) => p.slice(0, -1));
    setSelected("");
    change({ positions: prev });
  }
  async function upload(key: keyof MapFiles, file: File) {
    const msg = checkFile(file);
    if (msg) {
      setError(msg);
      return;
    }
    const url = URL.createObjectURL(file);
    uploads.current.add(url);
    const img = new window.Image();
    img.src = url;
    try {
      await img.decode();
    } catch {
      setError("Không đọc được ảnh.");
      return;
    }
    if (key === "minimap") {
      if (img.naturalHeight !== img.naturalWidth) {
        setError("Hãy dùng minimap hình vuông để ghim đúng tọa độ.");
        return;
      }
      if (
        (points.length || linked.length) &&
        !window.confirm(
          "Ảnh mới có thể làm lệch vị trí. Giữ tọa độ hiện tại và thay minimap?",
        )
      )
        return;
    }
    const last = data[key];
    if (uploads.current.delete(last)) URL.revokeObjectURL(last);
    setFiles((f) => ({ ...f, [key]: file }));
    change({ [key]: url });
  }
  function picture(key: keyof MapFiles, label: string) {
    const url = mapUrl(data[key]);
    return (
      <label className={s.upload} data-type={key}>
        {label}
        <span>
          {url ? (
            <Image src={url} fill alt="" unoptimized />
          ) : (
            <ImagePlus size={22} />
          )}
          <b>{url ? "Đổi ảnh" : "Chọn ảnh"}</b>
        </span>
        <input
          type="file"
          accept="image/png,image/webp,image/jpeg"
          aria-label={label}
          onChange={(e) => {
            const f = e.target.files?.[0];
            e.target.value = "";
            if (f) void upload(key, f);
          }}
        />
      </label>
    );
  }
  async function submit() {
    if (busy) return;
    const message = validateMap(data);
    if (message) {
      setError(message);
      return;
    }
    if (
      maps.some(
        (m) =>
          m.id !== data.id &&
          (m.slug === data.slug ||
            m.name.toLowerCase() === data.name.trim().toLowerCase()),
      )
    ) {
      setError("Tên hoặc đường dẫn bản đồ đã tồn tại.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      await saveMap(data, files, uid);
      submitted.current = true;
      const refreshed = await reload();
      lib.reload();
      lib.notify(
        refreshed
          ? "Đã lưu bản đồ " + data.name + "."
          : "Đã lưu bản đồ. Hãy tải lại trang để xem thay đổi.",
      );
      router.replace(routes.adminMaps);
    } catch (e) {
      setError(mapError(e));
      setBusy(false);
    }
  }
  return (
    <section className={s.page}>
      <header className={s.head}>
        <Link
          aria-label="Về quản lý bản đồ"
          className={s.back}
          href={routes.adminMaps}
        >
          <ArrowLeft />
        </Link>
        <h1>{title}</h1>
        <button
          type="button"
          className={a.primary}
          aria-label={initial.id ? "Lưu thay đổi" : "Lưu bản đồ"}
          disabled={busy || !dirty}
          onClick={submit}
        >
          {busy ? (
            <LoaderCircle className={s.spin} size={17} />
          ) : (
            <Save size={17} />
          )}
          <span>{initial.id ? "Lưu thay đổi" : "Lưu bản đồ"}</span>
        </button>
      </header>
      {error && (
        <p className={s.alert} role="alert">
          {error}
        </p>
      )}
      <div className={s.editGrid} aria-busy={busy}>
        <div className={s.mapFields}>
          <div className={s.info}>
            <section className={s.panel}>
              <h2>
                <SlidersHorizontal />
                Thông tin bản đồ
              </h2>
              <label className={s.field}>
                Tên bản đồ
                <input
                  value={data.name}
                  placeholder="VD. Haven"
                  maxLength={50}
                  onChange={(e) =>
                    change({
                      name: e.target.value,
                      slug: initial.slug || slugOf(e.target.value),
                    })
                  }
                />
              </label>
              <small className={s.slug}>/maps/{data.slug || "…"}</small>
              <div className={s.files}>
                {picture("image", "Ảnh đại diện")}
                {picture("minimap", "Minimap")}
              </div>
              <p className={s.hint}>
                JPG, PNG, WebP · Tối đa 10 MB · Minimap vuông
              </p>
              <div className={s.field}>
                Khu vực
                <div className={s.areas}>
                  {areas.map((v) => {
                    const on = data.sites.includes(v);
                    return (
                      <button
                        key={v}
                        type="button"
                        aria-pressed={on}
                        onClick={() => {
                          if (
                            on &&
                            (linked.some((e) => e.site === v) ||
                              points.some((p) => p.site === v))
                          ) {
                            setError(
                              "Khu vực " + v + " đang có vị trí hoặc lineup.",
                            );
                            return;
                          }
                          change({
                            sites: areas.filter((x) =>
                              x === v ? !on : data.sites.includes(x),
                            ),
                          });
                        }}
                      >
                        {on && <Check size={13} />}
                        {v}
                      </button>
                    );
                  })}
                </div>
              </div>
              <div className={s.settings}>
                <Switch
                  label="Hiển thị bản đồ"
                  icon={data.is_active ? <Eye /> : <EyeOff />}
                  checked={data.is_active}
                  onChange={() => change({ is_active: !data.is_active })}
                >
                  <small>
                    {data.is_active
                      ? "Công khai trong thư viện"
                      : "Chỉ quản trị viên thấy"}
                  </small>
                </Switch>
                <Switch
                  label="Competitive"
                  icon={<Trophy />}
                  checked={data.is_competitive}
                  onChange={() =>
                    change({ is_competitive: !data.is_competitive })
                  }
                >
                  <small>
                    {!data.is_competitive
                      ? "Ngoài vòng thi đấu"
                      : data.is_active
                        ? "Đã ghim trên thanh bên"
                        : "Sẽ ghim khi công khai"}
                  </small>
                </Switch>
              </div>
            </section>
          </div>
          <section className={s.panel + " " + s.positionList}>
            <h2>
              <MapPin />
              Vị trí <span className={s.count}>{points.length}</span>
            </h2>
            <SearchBox label="Tìm vị trí" value={term} onChange={search} />
            <div className={s.chips}>
              {["", ...data.sites, "Chung"].map((v) => (
                <button
                  key={v}
                  type="button"
                  aria-pressed={area === v}
                  onClick={() => filter(v)}
                >
                  {v || "Tất cả"}
                </button>
              ))}
            </div>
            <div className={s.list}>
              {list.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  aria-label={"Sửa " + p.name}
                  aria-pressed={selected === p.id}
                  onClick={() => {
                    setSelected(p.id);
                    setEdit(p);
                  }}
                >
                  <b>{p.site}</b>
                  <span>{p.name}</span>
                  {!p.enabled && <EyeOff size={15} />}
                  <Pencil size={14} />
                </button>
              ))}
              {!list.length && (
                <p className={s.tip}>
                  {points.length
                    ? "Không tìm thấy vị trí."
                    : "Chọn Thêm vị trí trên minimap để bắt đầu."}
                </p>
              )}
            </div>
          </section>
        </div>
        <div className={s.canvasCol}>
          <section className={s.panel}>
            <h2>
              <MapIcon />
              Minimap <span className={s.refName}>{data.name}</span>
            </h2>
            <RadarBoard
              src={mapUrl(data.minimap)}
              points={list}
              selected={selected}
              onSelect={(p) => {
                setSelected(p.id);
                setEdit(p);
              }}
              onPlace={(pt) =>
                setEdit({
                  id: crypto.randomUUID(),
                  name: "",
                  aliases: [],
                  site: area || "Chung",
                  enabled: true,
                  ...pt,
                })
              }
              onMove={put}
              undo={previous.length ? undo : undefined}
            >
              {edit && (
                <PointForm
                  item={edit}
                  record={data}
                  used={linked.some(
                    (e) => belongs(e, edit, "from") || belongs(e, edit, "to"),
                  )}
                  close={() => setEdit(undefined)}
                  apply={(p) =>
                    p ? put(p) : update(points.filter((x) => x.id !== edit.id))
                  }
                />
              )}
            </RadarBoard>
          </section>
        </div>
      </div>
    </section>
  );
}
export default function MapEditor({ editing = false }: { editing?: boolean }) {
  const params = useSearchParams();
  const { maps, loading, problem } = useMaps();
  if (loading || problem) return <LoadingMaps />;
  const existing = editing
    ? maps.find((m) => m.id === params.get("id"))
    : emptyMap();
  if (!existing)
    return (
      <div className={s.loading}>
        Không tìm thấy bản đồ.<Link href={routes.adminMaps}>Về danh sách</Link>
      </div>
    );
  return <Form key={existing.id} initial={existing} />;
}
