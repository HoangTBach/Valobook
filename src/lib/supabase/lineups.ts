import type { SkillControl } from "@/types/agent";
import { supabase } from "./client";
import type { Draft, Entry, PendingFiles } from "@/types/management";
import { checkFile, validateDraft } from "@/utils/management";
class LineupError extends Error {}
export function lineupMessage(error: unknown, fallback: string) {
  return error instanceof LineupError ? error.message : fallback;
}
const bucket = "lineup-guides";
const concurrency =
  "Lineup đã thay đổi hoặc bạn không còn quyền sửa. Hãy tải lại trang.";
function check(error: { code?: string; message: string } | null) {
  if (!error) return;
  if (error.code === "42501")
    throw new LineupError("Bạn không có quyền thực hiện thao tác này.");
  if (error.code === "23505")
    throw new LineupError("Lineup này đã tồn tại. Hãy tải lại danh sách.");
  throw new LineupError("Chưa thể xử lý yêu cầu. Vui lòng thử lại sau.");
}
export async function fetchEntries(): Promise<Entry[]> {
  const db = supabase(),
    rows: Entry[] = [];
  for (let start = 0; ; start += 500) {
    const { data, error } = await db
      .from("lineups")
      .select("*")
      .is("deleted_at", null)
      .order("created_at", { ascending: false })
      .order("id")
      .range(start, start + 499);
    check(error);
    const page = (data ?? []) as Entry[];
    rows.push(...page);
    if (page.length < 500) return rows;
  }
}
export async function setRemoved(row: Entry, removed: boolean): Promise<Entry> {
  const { data, error } = await supabase()
    .from("lineups")
    .update({ deleted_at: removed ? new Date().toISOString() : null })
    .eq("id", row.id)
    .eq("updated_at", row.updated_at)
    .select()
    .maybeSingle();
  check(error);
  if (!data) throw new LineupError(concurrency);
  return data as Entry;
}
export async function downloadGuide(path: string, signal: AbortSignal) {
  if (!/^[a-z0-9_-]+\/[a-z0-9-]+\/[a-z0-9_-]+\.(jpe?g|png|webp)$/i.test(path))
    throw new LineupError("Đường dẫn ảnh không hợp lệ.");
  const { data, error } = await supabase()
    .storage.from(bucket)
    .download(path, {}, { signal, cache: "no-store" });
  if (error || !data?.size)
    throw new LineupError("Không tải được ảnh hướng dẫn.");
  return data;
}
export async function saveEntry(
  draft: Draft,
  original: Entry | undefined,
  files: PendingFiles,
  uid: string,
  controls?: SkillControl[],
): Promise<Entry> {
  const validation = validateDraft(draft, controls);
  if (validation) throw new LineupError(validation);
  const db = supabase(),
    store = db.storage.from(bucket);
  const id = original?.id ?? crypto.randomUUID();
  const steps = draft.steps.map((s) => ({ ...s, text: s.text.trim() }));
  const fresh: string[] = [];
  // Chỉ dọn tệp mới nếu chưa gửi lệnh ghi hoặc máy chủ đã từ chối rõ ràng.
  let submitted = false;
  try {
    for (const [index, f] of Object.entries(files)) {
      if (!f) continue;
      const invalid = checkFile(f);
      if (invalid) throw new LineupError(invalid);
      const ext = f.type === "image/jpeg" ? "jpg" : f.type.split("/")[1];
      const path = [uid, id, crypto.randomUUID() + "." + ext].join("/");
      const { error } = await store.upload(path, f, {
        contentType: f.type,
        upsert: false,
      });
      if (error)
        throw new LineupError(
          "Không tải được ảnh ở bước " +
            (Number(index) + 1) +
            ". Vui lòng thử lại với ảnh khác.",
        );
      fresh.push(path);
      steps[Number(index)].image = path;
    }
    const row = {
      ...draft,
      id,
      slug: original?.slug ?? draft.agentSlug + "-" + draft.mapSlug + "-" + id,
      goal: draft.goal.trim(),
      fromPos: draft.fromPos.trim(),
      toPos: draft.toPos.trim(),
      video: draft.video.trim(),
      patch: draft.patch.trim(),
      steps,
    };
    const write = original
      ? db
          .from("lineups")
          .update(row)
          .eq("id", id)
          .eq("updated_at", original.updated_at)
          .is("deleted_at", null)
      : db.from("lineups").insert(row);
    submitted = true;
    const { data, error, status } = await write.select().maybeSingle();
    if (status > 0 && status < 500 && (!data || error)) submitted = false;
    check(error);
    if (!data) throw new LineupError(concurrency);
    const old =
      original?.steps.flatMap((s) =>
        s.image?.startsWith(uid + "/") &&
        !steps.some((step) => step.image === s.image)
          ? [s.image]
          : [],
      ) ?? [];
    if (old.length) await store.remove(old).catch(() => undefined);
    return data as Entry;
  } catch (e) {
    if (!submitted && fresh.length)
      await store.remove(fresh).catch(() => undefined);
    throw e;
  }
}
