import type { SkillControl } from "../types/agent";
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
  controls?: SkillControl[];
};

type Settings = Pick<Skill, "agentSlug" | "key" | "controls">;

export function usesBow(item: Settings) {
  return item.agentSlug === "sova" && (item.key === "E" || item.key === "Q");
}

// Chỉ áp dụng mặc định cho dữ liệu cũ. Mảng rỗng là lựa chọn tắt tất cả.
export function controlsFor(item: Settings): SkillControl[] {
  if (item.controls !== undefined) return item.controls;
  if (usesBow(item)) return ["charge", "bounces"];
  if (item.agentSlug === "killjoy" && item.key === "C") return ["mouse"];
  return [];
}

// Giữ thông số đã nhập khi chỉnh sửa. Nút chuột thuộc bước Điểm ngắm.
export function configureSkill(
  d: Draft,
  item: Settings,
  resetMouse = false,
): Draft {
  const controls = controlsFor(item);
  const mouse = controls.includes("mouse");
  const legacyRight = d.action === "Ném chuột phải";
  const button =
    (resetMouse ? undefined : d.steps[1]?.mouseButton) ??
    (legacyRight ? "right" : "left");
  return {
    ...d,
    action: mouse && legacyRight ? "Đứng ném" : d.action,
    charge: controls.includes("charge") ? (d.charge ?? 2) : null,
    bounces: controls.includes("bounces") ? (d.bounces ?? 0) : null,
    steps: d.steps.map((step, i) => {
      if (i !== 1) return step;
      if (mouse) return { ...step, mouseButton: button };
      const copy = { ...step };
      delete copy.mouseButton;
      return copy;
    }),
  };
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
export function validateDraft(d: Draft, controls = controlsFor(d)) {
  if (!d.fromPos.trim() || !d.toPos.trim())
    return "Điền cả điểm đứng và điểm rơi trước khi lưu.";
  if (!d.goal.trim()) return "Nhập tên lineup.";
  if (!d.action) return "Chọn thao tác thực hiện.";
  if (!validVideo(d.video.trim()))
    return "Liên kết video phải bắt đầu bằng https:// và có địa chỉ hợp lệ.";
  if (d.steps.some((s) => s.text.length > 700))
    return "Mỗi bước được mô tả tối đa 700 ký tự.";
  if (controls.includes("charge") && ![0, 1, 2, 3].includes(d.charge ?? -1))
    return "Hãy chọn lực bắn.";
  if (controls.includes("bounces") && ![0, 1, 2].includes(d.bounces ?? -1))
    return "Hãy chọn số lần nảy.";
  if (
    controls.includes("mouse") &&
    !["left", "right"].includes(d.steps[1]?.mouseButton ?? "")
  )
    return "Hãy chọn nút chuột.";
  return "";
}
export function blankDraft(example: Lineup, patch: string): Draft {
  const { agent, agentSlug, skill, key, map, mapSlug } = example;
  return configureSkill(
    {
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
      charge: null,
      bounces: null,
    },
    example,
  );
}
export function changeSkill(d: Draft, item: Skill): Draft {
  const { agent, agentSlug, skill, key } = item;
  const sameAgent = d.agentSlug === agentSlug;
  return configureSkill(
    {
      ...d,
      agent,
      agentSlug,
      skill,
      key,
      action:
        item.suggestedAction ??
        (usesBow(item) || skill === "Incendiary" ? "Đứng bắn" : "Đứng ném"),
      charge: sameAgent ? d.charge : null,
      bounces: sameAgent ? d.bounces : null,
    },
    item,
    !sameAgent || d.key !== key,
  );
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
