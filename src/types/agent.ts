import type { SkillKey } from "@/constants/abilities";
export const roles = ["Khởi tranh", "Kiểm soát", "Đối đầu", "Hộ vệ"] as const;
export type SkillControl = "charge" | "bounces" | "mouse";
export type Ability = {
  icon?: string;
  controls?: SkillControl[];
  key: SkillKey;
  skill: string;
  description: string;
  suggestedAction: string;
};
export type Agent = {
  slug: string;
  name: string;
  role: (typeof roles)[number];
  country: string;
  color: string;
  preferred: SkillKey;
  skills: Ability[];
  avatar: string;
  portrait: string;
  is_active: boolean;
  sort_order: number;
  updated_at: string;
};
export type AgentFiles = Partial<
  Record<"avatar" | "portrait" | SkillKey, File>
>;
export function newAgent(): Agent {
  return {
    slug: "",
    name: "",
    country: "",
    role: "Khởi tranh",
    color: "#435793",
    avatar: "",
    portrait: "",
    preferred: "E",
    skills: (["C", "Q", "E", "X"] as const).map((key) => ({
      key,
      skill: "",
      description: "",
      suggestedAction: "Kích hoạt",
    })),
    is_active: true,
    sort_order: 0,
    updated_at: "",
  };
}
