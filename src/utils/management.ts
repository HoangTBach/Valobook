import type { Draft, Entry, Point } from "../types/management";
import type { Lineup } from "../types/lineup";

export const stepTitles = ["Vị trí đứng", "Điểm ngắm", "Kết quả"];
export const chargeLabels = ["Nhấp", "1 vạch", "2 vạch", "Tối đa"];
export const actions = [
  "Đứng bắn",
  "Đứng ném",
  "Nhảy ném",
  "Chạy ném",
  "Chạy nhảy ném",
  "Ngồi bắn",
  "Nhảy bắn",
  "Chạy bắn",
  "Ném chuột phải",
  "Đặt kỹ năng",
  "Kích hoạt",
  "Chọn trên bản đồ",
  "Điều khiển",
];
type Skill = Pick<Lineup, "agent" | "agentSlug" | "skill" | "key"> & {
  suggestedAction?: string;
};

export function usesBow(item: Skill) {
  return item.agentSlug === "sova" && (item.key === "E" || item.key === "Q");
}

export function validVideo(value: string) {
  if (!value) return true;
  if (!value.startsWith("https://")) return false;
  try {
    const u = new URL(value);
    return (
      u.protocol === "https:" && !u.username && !u.password && !!u.hostname
    );
  } catch {
    return false;
  }
}
export function validateDraft(d: Draft) {
  if (!d.fromPos.trim() || !d.toPos.trim())
    return "Điền cả điểm đứng và điểm rơi trước khi lưu.";
  if (!d.goal.trim()) return "Nhập tên lineup.";
  if (!d.action) return "Chọn thao tác thực hiện.";
  if (!validVideo(d.video.trim()))
    return "Liên kết video phải bắt đầu bằng https:// và có địa chỉ hợp lệ.";
  if (d.steps.some((s) => s.text.length > 700))
    return "Mỗi bước được mô tả tối đa 700 ký tự.";
  if (usesBow(d) && (d.charge == null || d.bounces == null))
    return "Hãy chọn lực bắn và số lần nảy.";
  return "";
}
export function blankDraft(example: Lineup, patch: string): Draft {
  const { agent, agentSlug, skill, key, map, mapSlug } = example;
  return {
    id: "",
    slug: "",
    agent,
    agentSlug,
    skill,
    key,
    map,
    mapSlug,
    goal: "",
    fromPos: "",
    toPos: "",
    side: "atk",
    site: "A",
    action: "",
    video: "",
    patch,
    steps: stepTitles.map(() => ({ text: "" })),
    pins: {},
    charge: usesBow(example) ? 2 : null,
    bounces: usesBow(example) ? 0 : null,
  };
}
export function changeSkill(d: Draft, item: Skill): Draft {
  const { agent, agentSlug, skill, key } = item;
  return {
    ...d,
    agent,
    agentSlug,
    skill,
    key,
    action:
      item.suggestedAction ??
      (usesBow(item) || skill === "Incendiary" ? "Đứng bắn" : "Đứng ném"),
    charge: usesBow(item) ? (d.charge ?? 2) : null,
    bounces: usesBow(item) ? (d.bounces ?? 0) : null,
  };
}
export function fromEntry(row: Entry): Draft {
  const {
    id,
    slug,
    goal,
    map,
    mapSlug,
    agent,
    agentSlug,
    skill,
    key,
    side,
    site,
    fromPos,
    toPos,
    patch,
    video,
    charge,
    bounces,
    action,
    pins,
    steps,
  } = row;
  return {
    id,
    slug,
    goal,
    map,
    mapSlug,
    agent,
    agentSlug,
    skill,
    key,
    side,
    site,
    fromPos,
    toPos,
    patch,
    video,
    charge,
    bounces,
    action,
    pins,
    steps,
  };
}
export function pointAt(
  x: number,
  y: number,
  bounds: { left: number; top: number; width: number; height: number },
): Point {
  const percent = (n: number) =>
    Math.round(Math.min(1, Math.max(0, n)) * 10000) / 100;
  return {
    x: percent((x - bounds.left) / bounds.width),
    y: percent((y - bounds.top) / bounds.height),
  };
}
export function checkFile(file: File) {
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type))
    return "Chỉ nhận ảnh JPG, PNG và WebP.";
  if (!file.size || file.size > 10 * 1024 * 1024)
    return "Hãy chọn ảnh có dung lượng từ 1 byte đến 10 MB.";
  return "";
}
export function sortLineups(items: Entry[], order: string) {
  return [...items].sort((a, b) =>
    order === "name"
      ? a.goal.localeCompare(b.goal, "vi")
      : order === "old"
        ? a.created_at.localeCompare(b.created_at)
        : order === "edited"
          ? b.updated_at.localeCompare(a.updated_at)
          : b.created_at.localeCompare(a.created_at),
  );
}
