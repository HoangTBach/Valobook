import { supabase } from "./client";
import { checkFile } from "@/utils/management";
import type { Agent, AgentFiles } from "@/types/agent";
const bucket = "valobook-agents";
export function agentUrl(path: string) {
  if (!path || path.startsWith("/")) return path;
  return supabase().storage.from(bucket).getPublicUrl(path).data.publicUrl;
}
export async function fetchAgents() {
  const { data, error } = await supabase()
    .from("agents")
    .select("*")
    .order("sort_order");
  if (error) throw error;
  return data as Agent[];
}
export function agentError(e: unknown) {
  const code = (e as { code?: string })?.code;
  switch (code) {
    case "23505":
      return "Tên hoặc đường dẫn đặc vụ đã tồn tại.";
    case "23503":
      return "Đặc vụ này vẫn có lineup, kể cả trong thùng rác. Bạn có thể ẩn đặc vụ.";
    case "42501":
      return "Bạn không có quyền quản lý đặc vụ.";
    case "PGRST116":
      return "Dữ liệu đã thay đổi. Hãy tải lại trước khi tiếp tục.";
    default:
      return "Chưa thể lưu thay đổi. Vui lòng thử lại.";
  }
}
async function cleanup(paths: string[]) {
  const old = paths.filter((x) => x && !x.startsWith("/"));
  if (old.length)
    await supabase()
      .storage.from(bucket)
      .remove(old)
      .catch(() => {});
}
function icons(agent: Agent) {
  return agent.skills.flatMap(({ icon }) =>
    icon && /^[a-f0-9-]{36}\/[a-f0-9-]{36}\.png$/i.test(icon) ? [icon] : [],
  );
}
export async function saveAgent(
  d: Agent,
  files: AgentFiles,
  uid: string,
  original: Agent,
) {
  const db = supabase(),
    uploaded: string[] = [],
    old: string[] = [];
  const { sort_order, updated_at, ...row } = d;
  row.name = row.name.trim();
  row.country = row.country.trim();
  row.skills = row.skills.map((s) => ({
    ...s,
    skill: s.skill.trim(),
    description: s.description.trim(),
  }));
  async function send(f: File) {
    if (checkFile(f)) throw new Error("image");
    const path =
      uid +
      "/" +
      crypto.randomUUID() +
      "." +
      (f.type === "image/jpeg" ? "jpg" : f.type.split("/")[1]);
    const { error } = await db.storage
      .from(bucket)
      .upload(path, f, { contentType: f.type });
    if (error) throw error;
    uploaded.push(path);
    return path;
  }
  let submitted = false;
  try {
    for (const k of ["avatar", "portrait"] as const) {
      const f = files[k];
      if (!f) continue;
      old.push(row[k]);
      row[k] = await send(f);
    }
    for (const skill of row.skills) {
      const file = files[skill.key];
      if (file) skill.icon = await send(file);
    }
    old.push(
      ...icons(original).filter(
        (path) => !row.skills.some((s) => s.icon === path),
      ),
    );
    const request = sort_order
      ? db
          .from("agents")
          .update(row)
          .eq("slug", row.slug)
          .eq("updated_at", updated_at)
      : db.from("agents").insert(row);
    submitted = true;
    const { data, error, status } = await request.select().single();
    if (error) {
      if (status >= 400 && status < 500) submitted = false;
      throw error;
    }
    await cleanup(old);
    return data as Agent;
  } catch (e) {
    if (!submitted) await cleanup(uploaded);
    throw e;
  }
}
export async function deleteAgent(agent: Agent) {
  const { error } = await supabase()
    .from("agents")
    .delete()
    .eq("slug", agent.slug)
    .eq("updated_at", agent.updated_at)
    .select("slug")
    .single();
  if (error) throw error;
  await cleanup([agent.avatar, agent.portrait, ...icons(agent)]);
}
