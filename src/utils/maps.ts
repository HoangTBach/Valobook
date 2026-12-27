import type { MapPoint, MapRecord } from "../types/map";
import type { Draft, Pins, Point, Entry } from "../types/management";

export const areas = ["A", "B", "C", "Mid"];
export function slugOf(name: string) {
  return name
    .toLowerCase()
    .normalize("NFD")
    .replace(/đ/g, "d")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .slice(0, 40)
    .replace(/^-|-$/g, "");
}
export function emptyMap(): MapRecord {
  return {
    id: "",
    name: "",
    slug: "",
    sites: ["A", "B", "Mid"],
    image: "",
    minimap: "",
    is_active: true,
    is_competitive: false,
    created_at: "",
    updated_at: "",
    positions: [],
  };
}
export function findPoint(points: MapPoint[], value: string) {
  const key = value.trim().toLowerCase();
  return points.find((p) => p.name.toLowerCase() === key);
}
export function coords(p?: MapPoint) {
  return p ? { x: p.x, y: p.y } : undefined;
}
// Tọa độ minimap tính theo phần trăm, độc lập kích thước và độ phóng đại.
export function freePinName(points: MapPoint[], pin: Point) {
  let nearest: MapPoint | undefined;
  let distance = 12;
  for (const p of points) {
    if (!p.enabled) continue;
    const d = Math.hypot(p.x - pin.x, p.y - pin.y);
    if (d < distance) {
      nearest = p;
      distance = d;
    }
  }
  return nearest
    ? ("Gần " + nearest.name).slice(0, 60)
    : "Vị trí " + Math.round(pin.x) + " · " + Math.round(pin.y);
}

export type LookupSpot = {
  id: string;
  name: string;
  point?: Point;
  custom: boolean;
  rows: Entry[];
};

// Ghim quản lý tồn tại độc lập với số lineup và bộ lọc đang chọn.
export function lookupSpots(
  points: MapPoint[],
  rows: Entry[],
  side: "from" | "to",
  matches: (row: Entry) => boolean,
) {
  const groups = new Map<string, LookupSpot>();
  for (const p of points) {
    if (p.enabled)
      groups.set(p.id, {
        id: p.id,
        name: p.name,
        point: p,
        custom: false,
        rows: [],
      });
  }
  for (const row of rows) {
    const name = (side === "from" ? row.fromPos : row.toPos).trim();
    const linked = side === "from" ? row.from_position_id : row.to_position_id;
    const id = linked ?? findPoint(points, name)?.id;
    let group = id ? groups.get(id) : undefined;
    // Vị trí bị ẩn hoặc đã bị gỡ không được tạo lại từ tên cũ trong lineup.
    if (id && !group) continue;
    if (!group) {
      const point = row.pins?.[side];
      const key =
        "custom:" + JSON.stringify([name.toLowerCase(), point?.x, point?.y]);
      group = groups.get(key);
      if (!group) {
        group = { id: key, name, point, custom: true, rows: [] };
        groups.set(key, group);
      }
    }
    if (matches(row)) group.rows.push(row);
  }
  return groups;
}

export function pinDefaults(
  d: Pick<Draft, "pins" | "fromPos" | "toPos">,
  points: MapPoint[],
): Pins {
  return {
    from: d.pins.from ?? coords(findPoint(points, d.fromPos)),
    to: d.pins.to ?? coords(findPoint(points, d.toPos)),
  };
}
export function pinOverrides(
  d: Pick<Draft, "pins" | "fromPos" | "toPos">,
  points: MapPoint[],
): Pins {
  const pins = { ...d.pins };
  for (const key of ["from", "to"] as const) {
    const p = findPoint(points, key === "from" ? d.fromPos : d.toPos);
    if (p && pins[key]?.x === p.x && pins[key]?.y === p.y) delete pins[key];
  }
  return pins;
}
export function belongs(
  row: {
    fromPos: string;
    toPos: string;
    from_position_id?: string | null;
    to_position_id?: string | null;
  },
  point: MapPoint,
  side: "from" | "to",
) {
  const id = side === "from" ? row.from_position_id : row.to_position_id;
  const label = side === "from" ? row.fromPos : row.toPos;
  return id
    ? id === point.id
    : label.trim().toLowerCase() === point.name.toLowerCase();
}
export function validateMap(map: MapRecord) {
  if (!map.name.trim() || !map.slug)
    return "Nhập tên bản đồ có chữ cái hoặc chữ số.";
  if (!map.sites.length) return "Chọn ít nhất một khu vực.";
  if (!map.image || !map.minimap) return "Hãy chọn cả ảnh đại diện và minimap.";
  if (map.positions.length > 200) return "Mỗi bản đồ hỗ trợ tối đa 200 vị trí.";
  const names = new Set<string>();
  for (const point of map.positions) {
    const name = point.name.trim().toLowerCase();
    if (!name || names.has(name))
      return "Tên vị trí phải khác nhau và không được để trống.";
    names.add(name);
    if (point.site !== "Chung" && !map.sites.includes(point.site))
      return "Kiểm tra khu vực của " + point.name + ".";
    if ([point.x, point.y].some((v) => !Number.isFinite(v) || v < 0 || v > 100))
      return "Tọa độ không hợp lệ.";
  }
  return "";
}
