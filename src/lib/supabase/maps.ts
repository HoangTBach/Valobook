import { supabase } from "./client";
import type { MapRecord, MapFiles } from "@/types/map";
const bucket = "valobook-maps";
export function mapUrl(path: string) {
  if (!path || path.startsWith("/") || path.startsWith("blob:")) return path;
  return supabase().storage.from(bucket).getPublicUrl(path).data.publicUrl;
}
export async function listMaps() {
  const { data, error } = await supabase()
    .from("maps")
    .select(
      "id,slug,name,image,minimap,sites,is_active,is_competitive,created_at,updated_at,positions:map_positions(id,name,aliases,site,x,y,enabled)",
    )
    .order("name")
    .order("name", { referencedTable: "positions" });
  if (error) throw error;
  return data as MapRecord[];
}
export function mapError(e: unknown) {
  const err = e as { message?: string; code?: string };
  if (err.code === "23505")
    return "Tên bản đồ, đường dẫn hoặc vị trí đã tồn tại.";
  if (err.code === "23503")
    return "Dữ liệu này còn được dùng trong lineup, kể cả lineup đã xóa. Hãy tắt hiển thị thay vì xóa.";
  if (err.message?.includes("stale_map"))
    return "Bản đồ đã được sửa ở nơi khác. Tải lại trước khi tiếp tục.";
  if (err.message?.includes("site_in_use"))
    return "Khu vực này đang được dùng trong lineup.";
  if (err.code === "42501") return "Tài khoản không có quyền quản lý bản đồ.";
  return "Chưa thể lưu thay đổi. Kiểm tra kết nối và thử lại.";
}
export async function removeMap(map: MapRecord) {
  const { data, error } = await supabase()
    .from("maps")
    .delete()
    .eq("id", map.id)
    .eq("updated_at", map.updated_at)
    .select("id")
    .maybeSingle();
  if (error) throw error;
  if (!data) throw new Error("stale_map");
}
export async function saveMap(map: MapRecord, files: MapFiles, uid: string) {
  const db = supabase(),
    store = db.storage.from(bucket);
  const fresh: string[] = [];
  const doc = {
    ...map,
    id: map.id || null,
    updated_at: map.updated_at || null,
    name: map.name.trim(),
    positions: map.positions.map(
      ({ id, name, aliases, site, x, y, enabled }) => ({
        id,
        name,
        aliases,
        site,
        x,
        y,
        enabled,
      }),
    ),
  };
  let submitted = false;
  try {
    for (const key of ["image", "minimap"] as const) {
      const file = files[key];
      if (!file) continue;
      const path =
        uid +
        "/" +
        crypto.randomUUID() +
        "." +
        (file.type === "image/jpeg" ? "jpg" : file.type.split("/")[1]);
      const { error } = await store.upload(path, file, {
        contentType: file.type,
        upsert: false,
      });
      if (error) throw error;
      fresh.push(path);
      doc[key] = path;
    }
    submitted = true;
    const { data, error, status } = await db.rpc("save_valobook_map", { doc });
    if (error) {
      if (status >= 400 && status < 500) submitted = false;
      throw error;
    }
    return data as string;
  } catch (e) {
    if (fresh.length && !submitted) await store.remove(fresh).catch(() => {});
    throw e;
  }
}
