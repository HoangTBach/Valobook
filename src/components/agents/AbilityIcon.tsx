"use client";
import { agentUrl } from "@/lib/supabase/agents";
import { useAgents } from "./AgentProvider";
import Image from "next/image";
import SkillIcon from "../admin/SkillIcon";
export default function AbilityIcon({
  slug,
  code,
  skill,
  size = 22,
  override,
}: {
  slug: string;
  code: string;
  skill: string;
  size?: number;
  override?: string | null;
}) {
  const { bySlug } = useAgents();
  const icon =
    override === undefined
      ? bySlug.get(slug)?.skills.find((s) => s.key === code)?.icon
      : override;
  if (icon)
    return (
      <Image
        alt=""
        src={icon.startsWith("blob:") ? icon : agentUrl(icon)}
        width={size}
        height={size}
        unoptimized
      />
    );
  return (slug === "brimstone" || slug === "sova") && /^[CQEX]$/.test(code) ? (
    <Image
      alt=""
      src={"/images/skills/" + slug + "-" + code + ".png"}
      width={size}
      height={size}
      unoptimized
    />
  ) : (
    <SkillIcon skill={skill} />
  );
}
