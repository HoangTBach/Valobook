"use client";
import { useState, useEffect, type FormEvent } from "react";
import Image from "next/image";
import Dropdown from "../admin/Dropdown";
import CatalogEditor, { EditorPanel, Visibility } from "../admin/CatalogEditor";
import { AgentStatus } from "./AgentParts";
import { useRouter, useSearchParams } from "next/navigation";
import { routes } from "@/constants/routes";
import NotFound from "@/app/not-found";
import { agentError, agentUrl, saveAgent } from "@/lib/supabase/agents";
import { useAgents } from "./AgentProvider";
import { useProfile } from "@/hooks/useProfile";
import { useLineups } from "../lineups/LineupProvider";
import { slugOf } from "@/utils/maps";
import { skillIconFile } from "@/utils/skillIcon";
import { checkFile, controlsFor } from "@/utils/management";
import {
  roles,
  newAgent,
  type Agent,
  type AgentFiles,
  type Ability,
} from "@/types/agent";
import AbilityIcon from "./AbilityIcon";
import Icon from "../ui/Icon";

import f from "./AgentEditor.module.css";

const parameters = [
  ["charge", "Lực bắn"],
  ["bounces", "Số lần nảy"],
  ["mouse", "Nút chuột"],
] as const;

function usePreview(file?: File) {
  const [preview, show] = useState<{ file: File; url: string }>();
  useEffect(() => {
    if (!file) return;
    const url = URL.createObjectURL(file);
    void Promise.resolve().then(() => show({ file, url }));
    return () => URL.revokeObjectURL(url);
  }, [file]);
  return preview && preview.file === file ? preview.url : "";
}

function SkillUpload({
  slug,
  ability,
  file,
  onPick,
  onReset,
}: {
  slug: string;
  ability: Ability;
  file?: File;
  onPick: (file: File) => void;
  onReset: () => void;
}) {
  const preview = usePreview(file);
  const custom = !!file || !!ability.icon;
  return (
    <div className={f.iconActions}>
      <label className={f.iconUpload} title="Chọn SVG tối đa 512 KB">
        <AbilityIcon
          slug={slug}
          code={ability.key}
          skill={ability.skill}
          size={23}
          override={preview || ability.icon || null}
        />
        {custom ? "Đổi SVG" : "Tải SVG"}
        <input
          type="file"
          accept=".svg,image/svg+xml"
          aria-label={"Tải SVG " + ability.key}
          onChange={(e) => {
            const picked = e.target.files?.[0];
            e.target.value = "";
            if (picked) onPick(picked);
          }}
        />
      </label>
      {custom && (
        <button
          data-change
          type="button"
          aria-label={"Khôi phục icon " + ability.key}
          title="Dùng icon mặc định"
          onClick={onReset}
        >
          <Icon name="close" size={14} />
        </button>
      )}
    </div>
  );
}

function Upload({
  label,
  src,
  file,
  color,
  onChange,
}: {
  label: string;
  src: string;
  color: string;
  file?: File;
  onChange: (file: File) => void;
}) {
  const preview = usePreview(file);
  const img = preview || agentUrl(src);
  return (
    <label
      className={f.upload}
      style={{
        backgroundImage:
          "linear-gradient(150deg," + color + "88, transparent 88%)",
      }}
    >
      {img ? (
        <Image unoptimized src={img} width={230} height={156} alt="" />
      ) : (
        <Icon name="upload" />
      )}
      <span>
        {label}
        <small>{img ? "Thay ảnh" : "Tải ảnh lên"}</small>
      </span>
      <input
        type="file"
        accept="image/jpeg,image/png,image/webp"
        aria-label={label}
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) onChange(file);
          e.target.value = "";
        }}
      />
    </label>
  );
}

export default function AgentEditor({
  editing = false,
}: {
  editing?: boolean;
}) {
  const roster = useAgents(),
    slug = useSearchParams().get("slug"),
    { bfcacheId } = useRouter();
  if (roster.loading || roster.problem) return <AgentStatus />;
  const initial = editing ? roster.bySlug.get(slug ?? "") : newAgent();
  return initial ? (
    <AgentForm key={bfcacheId + ":" + initial.slug} initial={initial} />
  ) : (
    <NotFound />
  );
}
function AgentForm({ initial }: { initial: Agent }) {
  const [original] = useState(initial),
    router = useRouter();
  const { uid } = useProfile(),
    { agents, sync } = useAgents(),
    { notify } = useLineups();
  const [agent, set] = useState(original),
    [files, upload] = useState<AgentFiles>({});
  const [busy, wait] = useState(false),
    [error, fail] = useState("");
  const editing = !!original.slug;
  function update(data: Partial<Agent>) {
    set({ ...agent, ...data });
    fail("");
  }
  function skill(i: number, updateSkill: Partial<Ability>) {
    update({
      skills: agent.skills.map((k, j) =>
        i === j ? { ...k, ...updateSkill } : k,
      ),
    });
  }
  function image(k: keyof AgentFiles, file: File) {
    const message = checkFile(file);
    if (message) return fail(message);
    upload({ ...files, [k]: file });

    fail("");
  }
  async function pickIcon(key: Ability["key"], file: File) {
    wait(true);
    fail("");
    try {
      const png = await skillIconFile(file);
      upload((prev) => ({ ...prev, [key]: png }));
    } catch (e) {
      fail(e instanceof Error ? e.message : "Không đọc được biểu tượng.");
    } finally {
      wait(false);
    }
  }
  async function save(e: FormEvent) {
    e.preventDefault();
    if (!uid || busy) return;
    const name = agent.name.trim();
    const slug = original.slug || slugOf(name.replaceAll("/", ""));
    if (!name || !slug) return fail("Nhập tên đặc vụ có chữ cái hoặc chữ số.");
    if (
      agents.some(
        (a) =>
          a.slug !== original.slug &&
          (a.slug === slug || a.name.toLowerCase() === name.toLowerCase()),
      )
    )
      return fail("Tên hoặc đường dẫn này đã được sử dụng.");
    if (
      (!agent.avatar && !files.avatar) ||
      (!agent.portrait && !files.portrait)
    )
      return fail("Chọn ảnh đại diện và ảnh toàn thân.");
    const names = agent.skills.map((k) => k.skill.trim().toLowerCase());
    if (names.includes("") || new Set(names).size !== 4)
      return fail("Điền đủ bốn kỹ năng với tên khác nhau.");
    wait(true);
    fail("");
    try {
      const saved = await saveAgent({ ...agent, slug }, files, uid, original);
      sync(saved);
      notify((editing ? "Đã cập nhật " : "Đã thêm ") + saved.name + ".");
      router.replace(routes.adminAgents);
    } catch (e) {
      fail(agentError(e));
      wait(false);
    }
  }

  return (
    <CatalogEditor
      label="đặc vụ"
      back={routes.adminAgents}
      editing={editing}
      busy={busy}
      onSubmit={save}
      error={error}
    >
      <EditorPanel icon="agents" title="Thông tin đặc vụ">
        <div className={f.info}>
          <Upload
            label="Ảnh đại diện"
            color={agent.color}
            src={agent.avatar}
            file={files.avatar}
            onChange={(file) => image("avatar", file)}
          />
          <Upload
            label="Ảnh toàn thân"
            color={agent.color}
            src={agent.portrait}
            file={files.portrait}
            onChange={(file) => image("portrait", file)}
          />
          <small className={f.help}>
            PNG, WebP, JPG · Tối đa 10 MB mỗi ảnh
          </small>
          <label>
            Tên đặc vụ
            <input
              required
              maxLength={32}
              value={agent.name}
              placeholder="VD. Sova"
              onChange={(e) => update({ name: e.target.value })}
            />
          </label>
          <div>
            Vai trò
            <Dropdown
              className={f.select}
              kind="filter"
              label="Vai trò"
              options={roles.map((value) => ({ value }))}
              value={agent.role}
              change={(role) => update({ role: role as Agent["role"] })}
            />
          </div>
          <label>
            Quốc gia
            <input
              value={agent.country}
              placeholder="VD. Nga"
              maxLength={48}
              onChange={(e) => update({ country: e.target.value })}
            />
          </label>
          <label>
            Màu nền thẻ
            <span className={f.color}>
              <input
                type="color"
                aria-label="Màu nền thẻ"
                value={agent.color}
                onChange={(e) => update({ color: e.target.value })}
              />
              {agent.color.toUpperCase()}
            </span>
          </label>
        </div>
        <Visibility
          label="Hiển thị trong thư viện"
          active={agent.is_active}
          toggle={(is_active) => update({ is_active })}
        />
      </EditorPanel>
      <EditorPanel icon="target" title="Bộ kỹ năng">
        <div className={f.skills}>
          {agent.skills.map((k, i) => {
            const controls = controlsFor({ agentSlug: agent.slug, ...k });
            return (
              <div
                className={f.skill}
                key={k.key}
                data-active={k.key === agent.preferred}
              >
                <div className={f.key}>
                  <strong>{k.key}</strong>
                  <SkillUpload
                    slug={agent.slug}
                    ability={k}
                    file={files[k.key]}
                    onPick={(file) => pickIcon(k.key, file)}
                    onReset={() => {
                      upload((prev) => ({ ...prev, [k.key]: undefined }));
                      skill(i, { icon: undefined });
                    }}
                  />
                  <label title="Kỹ năng được chọn sẵn khi tạo lineup">
                    <input
                      type="radio"
                      name="preferred"
                      aria-label={"Mặc định " + k.key}
                      checked={k.key === agent.preferred}
                      onChange={() => update({ preferred: k.key })}
                    />
                    Mặc định
                  </label>
                </div>
                <input
                  aria-label={"Tên kỹ năng " + k.key}
                  placeholder={"Tên kỹ năng " + k.key}
                  required
                  maxLength={60}
                  value={k.skill}
                  onChange={(e) => skill(i, { skill: e.target.value })}
                />
                <div
                  className={f.parameters}
                  role="group"
                  aria-label={"Thông số lineup " + k.key}
                >
                  <small>Thông số khi tạo lineup</small>
                  {parameters.map(([id, label]) => (
                    <button
                      data-change
                      type="button"
                      key={id}
                      aria-pressed={controls.includes(id)}
                      onClick={() =>
                        skill(i, {
                          controls: controls.includes(id)
                            ? controls.filter((item) => item !== id)
                            : [...controls, id],
                        })
                      }
                    >
                      {label}
                    </button>
                  ))}
                </div>
                <textarea
                  placeholder="Mô tả kỹ năng"
                  maxLength={280}
                  aria-label={"Mô tả kỹ năng " + k.key}
                  value={k.description}
                  onChange={(e) => skill(i, { description: e.target.value })}
                />
              </div>
            );
          })}
        </div>
      </EditorPanel>
    </CatalogEditor>
  );
}
