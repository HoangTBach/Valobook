import type { Weapon } from "@/types/weapon";
import { checkFile } from "@/utils/management";
import { supabase } from "./client";
const bucket = "valobook-weapons";
export function weaponImage(path: string) {
  if (!path || path.startsWith("/")) return path;
  return supabase().storage.from(bucket).getPublicUrl(path).data.publicUrl;
}
export async function fetchWeapons() {
  const { data, error } = await supabase()
    .from("weapons")
    .select("*")
    .order("sort_order")
    .order("slug");
  if (error) throw error;
  return data as Weapon[];
}
export function weaponError(e: unknown) {
  switch ((e as { code?: string })?.code) {
    case "23505":
      return "Tên hoặc đường dẫn vũ khí đã tồn tại.";
    case "PGRST116":
      return "Dữ liệu đã thay đổi. Hãy tải lại trước khi tiếp tục.";
    case "42501":
      return "Tài khoản chưa có quyền quản lý vũ khí.";
    case "23514":
      return "Kiểm tra lại thông số và khoảng sát thương.";
    default:
      return "Chưa lưu được thay đổi. Vui lòng thử lại.";
  }
}
async function cleanup(path: string) {
  if (!path || path.startsWith("/")) return;
  await supabase()
    .storage.from(bucket)
    .remove([path])
    .catch(() => {});
}
export async function saveWeapon(
  weapon: Weapon,
  file: File | null,
  uid: string,
) {
  const db = supabase();
  const { updated_at, ...row } = weapon;
  if (file) {
    if (checkFile(file)) throw new Error("image");
    const ext = file.type === "image/jpeg" ? "jpg" : file.type.split("/")[1];
    const path = uid + "/" + crypto.randomUUID() + "." + ext;
    const { error } = await db.storage
      .from(bucket)
      .upload(path, file, { contentType: file.type });
    if (error) throw error;
    row.image = path;
  }
  const query = updated_at
    ? db
        .from("weapons")
        .update(row)
        .eq("slug", row.slug)
        .eq("updated_at", updated_at)
    : db.from("weapons").insert(row);
  const { data, error, status } = await query.select().single();
  if (error) {
    if (file && status >= 400 && status < 500) await cleanup(row.image);
    throw error;
  }
  if (file) await cleanup(weapon.image);
  return data as Weapon;
}
export async function toggleWeapon(w: Weapon) {
  const { data, error } = await supabase()
    .from("weapons")
    .update({ is_active: !w.is_active })
    .eq("slug", w.slug)
    .eq("updated_at", w.updated_at)
    .select()
    .single();
  if (error) throw error;
  return data as Weapon;
}
export async function deleteWeapon(w: Weapon) {
  const { error } = await supabase()
    .from("weapons")
    .delete()
    .eq("slug", w.slug)
    .eq("updated_at", w.updated_at)
    .select("slug")
    .single();
  if (error) throw error;
  await cleanup(w.image);
}
