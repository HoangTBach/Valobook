import type { IconName } from "@/components/ui/Icon";
export type SearchKind =
  "Điều hướng" | "Đặc vụ" | "Bản đồ" | "Vũ khí" | "Lineup";
export type SearchItem = {
  path: string;
  label: string;
  kind: SearchKind;
  icon: IconName;
  keywords?: string;
  image?: string;
};
export type SearchGroup = { kind: SearchKind; items: SearchItem[] };
