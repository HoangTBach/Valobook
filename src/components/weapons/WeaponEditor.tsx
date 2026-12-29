"use client";
import { useEffect, useState, type FormEvent } from "react";
import Image from "next/image";
import { useProfile } from "@/hooks/useProfile";
import { saveWeapon, weaponImage, weaponError } from "@/lib/supabase/weapons";
import {
  newWeapon,
  categories,
  melee,
  validRanges,
  weaponSlug,
} from "@/utils/weapons";
import { checkFile } from "@/utils/management";
import type { Weapon } from "@/types/weapon";
import Dropdown from "../admin/Dropdown";
import CatalogEditor, { EditorPanel, Visibility } from "../admin/CatalogEditor";
import { useWeapons } from "./WeaponProvider";
import { WeaponStatus } from "./WeaponParts";
import { useLineups } from "../lineups/LineupProvider";
import { routes } from "@/constants/routes";
import { useRouter, useSearchParams } from "next/navigation";
import NotFound from "@/app/not-found";
import Icon from "../ui/Icon";

import f from "./Editor.module.css";

const stats = [
  ["magazine", "Băng đạn", 1, 999, 1],
  ["reserve", "Đạn dự trữ", 0, 999, 1],
  ["fire_rate", "Viên/giây", 0.001, 999, 0.001],
  ["ads_rate", "Viên/giây khi ngắm", 0.001, 999, 0.001],
  ["zoom", "Phóng đại (×)", 1, 99, 0.01],
  ["reload", "Thay đạn (giây)", 0.01, 99, 0.01],
  ["pellets", "Viên mỗi phát", 1, 99, 1],
] as const;
export default function WeaponEditor({
  editing = false,
}: {
  editing?: boolean;
}) {
  const catalog = useWeapons(),
    slug = useSearchParams().get("slug"),
    { bfcacheId } = useRouter();
  if (catalog.loading || catalog.problem) return <WeaponStatus />;
  const initial = editing
    ? catalog.items.find((w) => w.slug === slug)
    : newWeapon();
  return initial ? (
    <WeaponForm key={bfcacheId + ":" + initial.slug} initial={initial} />
  ) : (
    <NotFound />
  );
}
function WeaponForm({ initial }: { initial: Weapon }) {
  const [w] = useState(initial),
    editing = !!w.updated_at;
  const { uid } = useProfile(),
    catalog = useWeapons(),
    router = useRouter(),
    { notify } = useLineups();
  const [category, choose] = useState(w.category),
    [wall, setWall] = useState(w.penetration ?? "");
  const [active, toggle] = useState(w.is_active);
  const [file, upload] = useState<File | null>(null),
    [url, preview] = useState(weaponImage(w.image));
  const [ranges, resize] = useState(w.damage.map((r) => String(r.end)));
  const [busy, pending] = useState(false),
    [error, warn] = useState("");
  useEffect(
    () => () => {
      if (url.startsWith("blob:")) URL.revokeObjectURL(url);
    },
    [url],
  );
  const knife = category === melee;
  function selectFile(image?: File) {
    if (!image) return;
    const problem = checkFile(image);
    if (problem) return warn(problem);
    warn("");
    upload(image);
    preview(URL.createObjectURL(image));
  }
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    const form = e.currentTarget;
    const data = new FormData(form);
    const value = (key: string) => String(data.get(key) ?? "").trim();
    const optional = (key: string) =>
      value(key) === "" ? null : Number(value(key));
    const name = value("name"),
      slug = w.slug || weaponSlug(name);
    if (!name || !slug) {
      return warn("Tên vũ khí cần chứa chữ cái hoặc số.");
    }
    if (
      catalog.items.some(
        (other) =>
          other.slug !== w.slug &&
          (other.slug === slug ||
            other.name.toLowerCase() === name.toLowerCase()),
      )
    )
      return warn("Tên hoặc đường dẫn vũ khí đã tồn tại.");
    if (!url) {
      return warn("Hãy chọn ảnh vũ khí.");
    }
    const damage = knife
      ? []
      : ranges.map((end, i) => ({
          end: Number(end),
          head: Number(value("head" + i)),
          body: Number(value("body" + i)),
          leg: Number(value("leg" + i)),
        }));
    if (!validRanges(damage)) {
      return warn("Mốc kết thúc phải lớn hơn mốc trước đó.");
    }
    const row: Weapon = {
      ...w,
      name,
      slug,
      category,
      price: Number(value("price")),
      sort_order: Number(value("order")),
      is_active: active,
      damage,
      magazine: optional("magazine"),
      reserve: optional("reserve"),
      fire_rate: optional("fire_rate"),
      ads_rate: optional("ads_rate"),
      zoom: optional("zoom"),
      reload: optional("reload"),
      pellets: optional("pellets") ?? 1,
      penetration: knife ? null : wall || null,
      silenced: data.has("silenced"),
      strikes: knife
        ? [0, 1, 2, 3].map((i) => Number(value("strike" + i)))
        : null,
    };
    pending(true);
    warn("");
    try {
      const saved = await saveWeapon(row, file, uid);
      catalog.sync(saved);
      notify((editing ? "Đã cập nhật " : "Đã thêm ") + saved.name + ".");
      router.replace(routes.adminWeapons);
    } catch (err) {
      warn(weaponError(err));
      pending(false);
    }
  }
  return (
    <CatalogEditor
      label="vũ khí"
      back={routes.adminWeapons}
      editing={editing}
      busy={busy}
      onSubmit={submit}
      error={error}
    >
      <EditorPanel title="Thông tin vũ khí" icon="weapons">
        <div className={f.general}>
          <label className={f.photo}>
            {url ? (
              <Image
                src={url}
                width={420}
                height={142}
                unoptimized
                alt="Ảnh xem trước"
              />
            ) : (
              <Icon name="weapons" size={46} />
            )}
            <span>
              <Icon name="upload" size={16} />
              {url ? "Đổi ảnh" : "Chọn ảnh vũ khí"}
            </span>
            <small>PNG, WebP, JPG · Tối đa 10 MB</small>
            <input
              aria-label="Ảnh vũ khí"
              type="file"
              accept="image/png,image/webp,image/jpeg"
              onChange={(e) => {
                selectFile(e.target.files?.[0]);
                e.target.value = "";
              }}
            />
          </label>
          <div className={f.fields}>
            <label>
              Tên vũ khí
              <input
                required
                name="name"
                placeholder="VD. Phantom"
                maxLength={36}
                defaultValue={w.name}
              />
            </label>
            <div>
              Loại vũ khí
              <Dropdown
                kind="filter"
                className={f.select}
                label="Loại vũ khí"
                value={category}
                options={categories.map((value) => ({ value }))}
                change={choose}
              />
            </div>
            <label>
              Giá mua
              <input
                type="number"
                required
                name="price"
                min={0}
                max={99999}
                defaultValue={w.price}
              />
            </label>
            <label>
              Thứ tự trong nhóm
              <input
                type="number"
                required
                name="order"
                min={0}
                max={9999}
                defaultValue={w.sort_order}
              />
            </label>
          </div>
        </div>
        <Visibility
          active={active}
          toggle={toggle}
          label="Hiển thị trong kho"
        />
      </EditorPanel>
      <EditorPanel
        title={knife ? "Sát thương cận chiến" : "Thông số vũ khí"}
        icon="sliders"
      >
        {knife ? (
          <div className={f.stats}>
            {[
              "Chém phía trước",
              "Chém phía sau",
              "Đâm phía trước",
              "Đâm phía sau",
            ].map((label, i) => (
              <label key={i}>
                {label}
                <input
                  type="number"
                  name={"strike" + i}
                  defaultValue={w.strikes?.[i]}
                  required
                  min={0}
                  max={999}
                />
              </label>
            ))}
          </div>
        ) : (
          <>
            <div className={f.stats}>
              {stats.map(([key, label, min, max, step]) => (
                <label key={key}>
                  {label}
                  <input
                    type="number"
                    min={min}
                    max={max}
                    step={step}
                    name={key}
                    placeholder="—"
                    required={key === "pellets"}
                    defaultValue={w[key] ?? ""}
                  />
                </label>
              ))}
              <div>
                Xuyên tường
                <Dropdown
                  kind="filter"
                  className={f.select}
                  label="Xuyên tường"
                  placeholder="—"
                  value={wall}
                  options={["", "Thấp", "Trung bình", "Cao"].map((value) => ({
                    value,
                    label: value || "—",
                  }))}
                  change={setWall}
                />
              </div>
            </div>
            <label className={f.check}>
              <input
                type="checkbox"
                name="silenced"
                defaultChecked={w.silenced}
              />
              Giảm thanh
            </label>
            <div className={f.rangeTitle}>
              <strong>Sát thương theo khoảng cách</strong>
              <div>
                {ranges.length > 0 && (
                  <button
                    type="button"
                    data-change
                    aria-label="Bỏ khoảng cuối"
                    onClick={() => resize(ranges.slice(0, -1))}
                  >
                    −
                  </button>
                )}
                <button
                  type="button"
                  data-change
                  aria-label="Thêm khoảng cách"
                  disabled={ranges.length >= 3}
                  onClick={() => resize([...ranges, ranges.length ? "" : "50"])}
                >
                  +
                </button>
              </div>
            </div>
            {!ranges.length ? (
              <small>
                Thêm tối đa 3 khoảng cách. Khoảng đầu tiên bắt đầu từ 0 m.
              </small>
            ) : (
              <div className={f.ranges}>
                {["Từ (m)", "Đến (m)", "Đầu", "Thân", "Chân"].map((label) => (
                  <span key={label}>{label}</span>
                ))}
                {ranges.map((end, i) => (
                  <div key={i}>
                    <span>{i ? ranges[i - 1] || "—" : 0}</span>
                    <input
                      required
                      type="number"
                      min={Number(ranges[i - 1] ?? 0) + 1}
                      max={999}
                      aria-label={"Đến (m) " + (i + 1)}
                      value={end}
                      onChange={(e) =>
                        resize(
                          ranges.map((n, k) => (k === i ? e.target.value : n)),
                        )
                      }
                    />
                    {(["head", "body", "leg"] as const).map((part, j) => (
                      <input
                        key={part}
                        required
                        type="number"
                        name={part + i}
                        min={0}
                        max={999}
                        aria-label={["Đầu", "Thân", "Chân"][j] + " " + (i + 1)}
                        defaultValue={w.damage[i]?.[part]}
                      />
                    ))}
                  </div>
                ))}
              </div>
            )}
          </>
        )}
      </EditorPanel>
    </CatalogEditor>
  );
}
