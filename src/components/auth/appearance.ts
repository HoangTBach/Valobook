import { agentNames } from "@/constants/search";
import type { Identity } from "@/utils/account";

export type Appearance = { name: string; avatar: string };
export const avatars = agentNames.map((label) => {
  const id = label.toLowerCase().replace("/", "");
  return {
    id,
    label,
    src: id === "jett" ? "/images/jett.png" : "/images/agents/" + id + ".webp",
  };
});

// Thông tin tự chỉnh chỉ gồm tên và ảnh có sẵn. Vai trò luôn do RPC trả về.
export function withAppearance(
  identity: Identity,
  metadata?: Record<string, unknown>,
) {
  const nickname = metadata?.valobook_name;
  const avatar = avatars.find((item) => item.id === metadata?.valobook_avatar);
  return {
    ...identity,
    name:
      typeof nickname === "string" && nickname.trim() && nickname.length <= 40
        ? nickname.trim()
        : identity.name,
    avatar: avatar?.src ?? identity.avatar,
  };
}
