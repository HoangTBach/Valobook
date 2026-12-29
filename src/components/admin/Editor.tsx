"use client";
import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState, useEffect, type ReactNode } from "react";
import { useMaps } from "@/components/maps/MapProvider";
import { pinDefaults, pinOverrides, coords, findPoint } from "@/utils/maps";
import { patch } from "@/constants/maps";
import { routes } from "@/constants/routes";
import { useAgents } from "../agents/AgentProvider";
import {
  ArrowLeftRight,
  ArrowDownUp,
  MapPinned,
  LoaderCircle,
} from "lucide-react";
import examples from "@/data/lineups.json";
import type { Entry, Draft, GuideStep, PendingFiles } from "@/types/management";
import {
  fromEntry,
  blankDraft,
  changeSkill,
  actions,
  chargeLabels,
  checkFile,
  stepTitles,
  validateDraft,
  configureSkill,
  controlsFor,
} from "@/utils/management";
import { saveEntry } from "@/lib/supabase/lineups";
import { useProfile } from "@/hooks/useProfile";
import { lineupMessage } from "@/lib/supabase/lineups";
import { useLineups } from "@/components/lineups/LineupProvider";
import LineupCard from "@/components/lineups/LineupCard";
import Icon from "@/components/ui/Icon";
import Dropdown from "./Dropdown";
import { useSaved } from "@/hooks/useSaved";
import {
  GuidePhoto,
  MapPicker,
  RadarMap,
  Preview,
  Stats,
  StepPanel,
  Templates,
} from "./Guide";
import { DeleteDialog, Dialog } from "./Dialog";
import a from "./Admin.module.css";
import s from "./Editor.module.css";

const templateIds = ["01", "16", "05", "04", "02", "03", "06", "07"];

function Choices({
  label,
  options,
  selected,
  choose,
  kind,
}: {
  label: string;
  options: string[];
  selected: number;
  choose: (i: number) => void;
  kind?: string;
}) {
  return (
    <div className={s.field}>
      {label}
      <div
        className={s.choices}
        data-kind={kind}
        aria-label={label}
        role="group"
      >
        {options.map((text, i) => (
          <button
            key={text}
            type="button"
            aria-pressed={i === selected}
            onClick={() => choose(i)}
          >
            {kind === "side" && (
              <Icon name={i ? "defense" : "attack"} size={14} />
            )}
            {kind === "charge" && (
              <span className={s.bars}>
                {[1, 2, 3].map((n) => (
                  <i key={n} data-lit={n <= i} />
                ))}
              </span>
            )}
            {kind === "bounce" && (
              <svg
                aria-hidden="true"
                className={s.bounce}
                width="30"
                height="12"
                viewBox="0 0 30 12"
              >
                <polyline
                  points={
                    ["3,10 27,2", "2,2 15,10 28,2", "1,2 8,10 15,2 22,10 29,2"][
                      i
                    ]
                  }
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinejoin="round"
                  fill="none"
                />
              </svg>
            )}
            {text}
          </button>
        ))}
      </div>
    </div>
  );
}
function EditTarget() {
  const id = useSearchParams().get("id");
  const { managed: entries } = useLineups();
  const row = entries.find((x) => x.id === id);
  return row ? (
    <Form key={row.id} entry={row} />
  ) : (
    <div className={a.wait}>
      <h2>Lineup không còn trong thư viện.</h2>
      <Link className={a.alt} href={routes.admin}>
        Về danh sách
      </Link>
    </div>
  );
}
export default function Editor({ editing = false }: { editing?: boolean }) {
  const roster = useAgents();
  const catalog = useMaps();
  if (roster.loading) return <p className={a.wait}>Đang tải đặc vụ…</p>;
  if (roster.problem || (!editing && !roster.visible.length))
    return (
      <div className={a.wait}>
        {roster.problem || "Chưa có đặc vụ đang hiển thị."}
        <button onClick={roster.reload}>Thử lại</button>
      </div>
    );
  if (catalog.loading) return <p className={a.wait}>Đang tải bản đồ…</p>;
  if (!catalog.maps.length || (!editing && !catalog.visible.length))
    return <p className={a.wait}>Chưa có bản đồ đang hiển thị.</p>;
  return editing ? <EditTarget /> : <Form />;
}
function Form({ entry }: { entry?: Entry }) {
  const { maps: all, visible, image: mapImage } = useMaps();
  const maps = all.filter((m) => m.is_active || m.slug === entry?.mapSlug);
  const roster = useAgents();
  const agents = roster.agents
    .filter((x) => x.is_active || x.slug === entry?.agentSlug)
    .map((x) => {
      const skills = x.skills.map((k) => ({
        ...k,
        agent: x.name,
        agentSlug: x.slug,
      }));
      return {
        agent: x.name,
        agentSlug: x.slug,
        skills,
        initial: skills.find((k) => k.key === x.preferred) ?? skills[0],
      };
    })
    .sort((a, b) => a.agent.localeCompare(b.agent, "vi"));
  function skillFor(row: Draft) {
    const ability = agents
      .find((a) => a.agentSlug === row.agentSlug)
      ?.skills.find((s) => s.key === row.key);
    return ability ?? row;
  }
  function fresh() {
    const first =
      visible.find((m) => m.slug === examples[0].mapSlug) ??
      visible[0] ??
      maps[0];
    const base =
      agents.find((a) => a.agentSlug === examples[0].agentSlug) ?? agents[0];
    return {
      ...changeSkill(blankDraft(examples[0], patch), base.initial),
      mapSlug: first.slug,
      map: first.name,
      site: first.sites[0],
    };
  }
  const { entries, notify, sync } = useLineups();
  const profile = useProfile();
  const destination = routes.admin;
  const { ids } = useSaved();
  const [original] = useState(entry);
  const [data, setData] = useState<Draft>(() =>
    entry
      ? {
          ...configureSkill(fromEntry(entry), skillFor(entry)),
          pins: pinDefaults(
            entry,
            maps.find((m) => m.slug === entry.mapSlug)?.positions ?? [],
          ),
        }
      : fresh(),
  );
  const [files, setFiles] = useState<PendingFiles>({});
  const [tab, setTab] = useState(0);
  const [showGuide, setShowGuide] = useState(false);
  const [pop, setPop] = useState<
    | "steps"
    | "template"
    | "map"
    | "preview"
    | "delete"
    | "reset"
    | "leave"
    | null
  >(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (error)
      document.querySelector<HTMLElement>("[data-form-error]")?.focus();
  }, [error]);
  const [dirty, setDirty] = useState(false);
  const router = useRouter();
  const reset = () => {
    setData(fresh());
    setFiles({});
    setTab(0);
    setShowGuide(false);
    setError("");
    setDirty(false);
    setPop(null);
  };
  function change(fields: Partial<Draft>) {
    setData((prev) => ({ ...prev, ...fields }));
    setDirty(true);
    setError("");
  }
  function step(next: GuideStep) {
    change({ steps: data.steps.map((old, i) => (tab === i ? next : old)) });
  }
  function upload(file?: File) {
    const message = file ? checkFile(file) : "";
    if (message) {
      setError(message);
      return;
    }
    setFiles((old) => ({ ...old, [tab]: file }));
    step({
      text: data.steps[tab].text,
      mouseButton: data.steps[tab].mouseButton,
    });
  }
  useEffect(() => {
    if (!dirty || busy) return;
    function before(e: BeforeUnloadEvent) {
      e.preventDefault();
      e.returnValue = true;
    }
    window.addEventListener("beforeunload", before);
    return () => window.removeEventListener("beforeunload", before);
  }, [dirty, busy]);
  function leave() {
    if (dirty) setPop("leave");
    else router.push(destination);
  }
  const map = maps.find((m) => m.slug === data.mapSlug);
  const areas = map?.sites ?? [];
  const points = map?.positions.filter((p) => p.enabled) ?? [];
  function position(key: "from" | "to", name: string) {
    const p = findPoint(points, name);
    const field = key === "from" ? "fromPos" : "toPos";
    // Allow a name to be typed after placing a custom pin.
    const previous = findPoint(points, data[field]);
    const pin = p || previous ? coords(p) : data.pins[key];
    change({
      [field]: name,
      pins: { ...data.pins, [key]: pin },
    });
  }
  const available =
    agents.find((x) => x.agentSlug === data.agentSlug)?.skills ?? [];
  const controls = controlsFor(skillFor(data));
  const knownSkill = available.some((item) => item.skill === data.skill);
  const places = [
    ...new Set([
      ...points.map((p) => p.name),
      ...entries
        .filter((x) => x.mapSlug === data.mapSlug)
        .flatMap((x) => [x.fromPos, x.toPos])
        .filter((n) => findPoint(map?.positions ?? [], n)?.enabled !== false),
    ]),
  ]
    .filter(Boolean)
    .sort()
    .map((value) => ({
      value,
      keywords: findPoint(points, value)?.aliases.join(" "),
    }));
  const templates = templateIds
    .map((id) => entries.find((x) => x.id === id))
    .filter(
      (x): x is Entry =>
        !!x &&
        roster.bySlug.get(x.agentSlug)?.is_active === true &&
        visible.some((m) => m.slug === x.mapSlug),
    );
  function mapChange(name: string) {
    const next = maps.find((m) => m.name === name)!;
    if (next.slug === data.mapSlug) return;
    change({
      map: name,
      mapSlug: next.slug,
      fromPos: "",
      toPos: "",
      pins: {},
      site: next.sites.includes(data.site) ? data.site : next.sites[0],
    });
  }
  function agentChange(name: string) {
    change(changeSkill(data, agents.find((a) => a.agent === name)!.initial));
  }
  function saveTemplate(row: Entry) {
    const draft = configureSkill(fromEntry(row), skillFor(row));
    setData({
      ...draft,
      pins: pinDefaults(
        row,
        maps.find((m) => m.slug === row.mapSlug)?.positions ?? [],
      ),
      id: "",
      slug: "",
      steps: draft.steps.map((x) =>
        x.image && !x.image.startsWith("/")
          ? { text: x.text, mouseButton: x.mouseButton }
          : x,
      ),
    });
    setDirty(true);
    setFiles({});
    setTab(0);
    setShowGuide(false);
    setPop(null);
    setError("");
  }
  async function save() {
    const msg =
      !map || !areas.includes(data.site)
        ? "Hãy chọn lại bản đồ và khu vực."
        : validateDraft(data, controls);
    if (msg) {
      setError(msg);
      setShowGuide(false);
      return;
    }
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      const row = await saveEntry(
        { ...data, pins: pinOverrides(data, points) },
        original,
        files,
        profile.uid,
        controls,
      );
      sync(row);
      setDirty(false);
      notify(original ? "Đã cập nhật lineup." : "Đã thêm lineup.");
      router.replace(destination);
    } catch (e) {
      setBusy(false);
      setError(lineupMessage(e, "Chưa lưu được. Vui lòng thử lại."));
    }
  }
  const mapField = (
    <Dropdown
      className={s.field}
      kind="map"
      tile={!original}
      label="Bản đồ"
      value={data.map}
      options={maps.map((m) => ({ value: m.name, image: mapImage(m.slug) }))}
      change={mapChange}
    />
  );
  const agentField = (
    <Dropdown
      className={s.field}
      kind="agent"
      tile={!original}
      label="Đặc vụ"
      value={data.agent}
      options={agents.map((a) => ({
        value: a.agent,
        image: roster.avatar(a.agentSlug),
      }))}
      change={agentChange}
    />
  );
  const skill = (
    <Dropdown
      className={s.field}
      kind="skill"
      agentSlug={data.agentSlug}
      label="Kỹ năng"
      value={data.skill}
      options={[
        ...(!knownSkill ? [{ value: data.skill, shortcut: data.key }] : []),
        ...available.map((x) => ({ value: x.skill, shortcut: x.key })),
      ]}
      change={(value) =>
        change(
          changeSkill(
            data,
            available.find((x) => x.skill === value)!,
          ),
        )
      }
    />
  );
  const action = (
    <Dropdown
      className={s.field}
      kind="action"
      label="Thao tác"
      placeholder="Chọn thao tác"
      value={data.action}
      options={actions
        .filter((a) => a !== "Ném chuột phải" || !controls.includes("mouse"))
        .map((value) => ({ value }))}
      change={(action) => change({ action })}
    />
  );
  const extra = controls.length > 0 && (
    <>
      {controls.includes("charge") && (
        <Choices
          kind="charge"
          label="Lực bắn"
          options={chargeLabels}
          selected={data.charge ?? 2}
          choose={(charge) => change({ charge })}
        />
      )}
      {controls.includes("bounces") && (
        <Choices
          kind="bounce"
          label="Số lần nảy"
          options={["0 lần", "1 lần", "2 lần"]}
          selected={data.bounces ?? 0}
          choose={(bounces) => change({ bounces })}
        />
      )}
      {controls.includes("mouse") && (
        <Choices
          kind="mouse"
          label="Nút chuột"
          options={["Chuột trái", "Chuột phải"]}
          selected={data.steps[1].mouseButton === "right" ? 1 : 0}
          choose={(index) =>
            change({
              steps: data.steps.map((s, i) =>
                i === 1 ? { ...s, mouseButton: index ? "right" : "left" } : s,
              ),
            })
          }
        />
      )}
    </>
  );
  const side = (
    <Choices
      label="Phe"
      kind="side"
      options={["Tấn công", "Phòng thủ"]}
      selected={data.side === "atk" ? 0 : 1}
      choose={(i) => change({ side: i ? "def" : "atk" })}
    />
  );
  const area = (
    <Choices
      label="Khu vực"
      options={areas}
      selected={areas.indexOf(data.site)}
      choose={(i) => change({ site: areas[i] })}
    />
  );
  const title = (
    <label className={s.field}>
      Tên lineup
      <input
        value={data.goal}
        placeholder="Nhập tên lineup"
        maxLength={120}
        onChange={(e) => change({ goal: e.target.value })}
      />
    </label>
  );
  const video = (
    <label className={s.field}>
      Video hướng dẫn (tùy chọn)
      <span className={s.video}>
        <Icon name="link" size={16} />
        <input
          type="url"
          value={data.video}
          maxLength={1000}
          onChange={(e) => change({ video: e.target.value })}
          placeholder="Dán liên kết video"
        />
      </span>
    </label>
  );
  const from = (
    <Dropdown
      className={s.field}
      kind="from"
      label="Điểm đứng"
      value={data.fromPos}
      placeholder="VD. C Long"
      options={places}
      change={(name) => position("from", name)}
    />
  );
  const to = (
    <Dropdown
      className={s.field}
      kind="to"
      label="Điểm rơi"
      value={data.toPos}
      placeholder="VD. C Default"
      options={places}
      change={(name) => position("to", name)}
    />
  );
  const pinCount = Number(!!data.pins.from) + Number(!!data.pins.to);
  const mapButton = pinCount ? "Sửa ghim trên bản đồ" : "Chọn trên bản đồ";
  const routeFields = (
    <div className={s.routeFields}>
      {from}
      <button
        aria-label="Đảo điểm đứng và điểm rơi"
        title="Đảo vị trí và ghim"
        type="button"
        className={s.swap}
        disabled={!data.fromPos && !data.toPos && !pinCount}
        onClick={() =>
          change({
            fromPos: data.toPos,
            toPos: data.fromPos,
            pins: { from: data.pins.to, to: data.pins.from },
          })
        }
      >
        <ArrowLeftRight aria-hidden size={17} />
        <ArrowDownUp aria-hidden size={17} />
      </button>
      {to}
    </div>
  );
  const editLocation = (
    <section
      className={s.panel + " " + s.location}
      aria-labelledby="location-heading"
    >
      <div className={s.panelHead}>
        <h2 id="location-heading">
          <MapPinned size={18} aria-hidden /> Vị trí
        </h2>
        <span data-complete={pinCount === 2}>{pinCount}/2 ghim</span>
      </div>
      <div className={s.locationBody}>
        <div className={s.locationFields}>
          <div className={s.cols}>
            {side}
            {area}
          </div>
          {routeFields}
        </div>
        <button
          className={s.mapButton}
          type="button"
          aria-label={mapButton}
          onClick={() => setPop("map")}
        >
          <RadarMap slug={data.mapSlug} pins={data.pins} />
          <span>
            <Icon name="expand" size={14} />
            {pinCount ? "Sửa ghim" : "Đặt ghim"}
          </span>
        </button>
      </div>
    </section>
  );
  const positions = (
    <div className={s.position}>
      <h3>
        Vị trí <span data-complete={pinCount === 2}>{pinCount}/2 ghim</span>
      </h3>
      <button type="button" onClick={() => setPop("map")}>
        <Icon name="maps" size={16} />
        {mapButton}
      </button>
    </div>
  );
  const guide = (
    <StepPanel
      data={data}
      files={files}
      update={step}
      tab={tab}
      onTab={setTab}
      upload={upload}
    />
  );
  const cols = (content: ReactNode, three = false) => (
    <div className={s.cols} data-three={three}>
      {content}
    </div>
  );
  const details = original ? (
    <>
      <h2>Thông tin cơ bản</h2>
      {title}
      {cols(
        <>
          {mapField}
          {agentField}
          {skill}
        </>,
        true,
      )}
      {extra
        ? cols(
            <>
              {action}
              {extra}
            </>,
            controls.length === 2,
          )
        : action}
    </>
  ) : (
    <>
      <h2>
        <Icon name="sliders" size={20} />
        Thông tin lineup
      </h2>
      {cols(
        <>
          {mapField}
          {agentField}
        </>,
      )}
      {cols(
        <>
          {skill}
          {action}
        </>,
      )}
      {controls.length === 1 ? extra : extra && cols(extra)}
      {cols(
        <>
          {side}
          {area}
        </>,
      )}
      {positions}
      {routeFields}
      {title}
      {video}
    </>
  );
  const close = () => setPop(null);
  return (
    <div
      className={original ? s.editWrap : s.createWrap}
      onPaste={(e) => {
        if ((!original || pop === "steps") && e.clipboardData.files[0]) {
          e.preventDefault();
          upload(e.clipboardData.files[0]);
        }
      }}
    >
      {!original && (
        <header className={s.bar}>
          <div>
            <Link href="/">
              <Image
                alt=""
                width={34}
                height={31}
                src="/icons/brand.svg"
                unoptimized
              />
              ValoBook
            </Link>
            <Icon name="right" size={16} />
            <button onClick={leave}>
              {profile.active ? "Quản lý lineup" : "Lineup của tôi"}
            </button>
            <button onClick={leave}>
              <Icon name="steps" size={17} /> {"Về danh sách"}
            </button>
            <Image
              src={profile.avatar}
              width={36}
              height={36}
              alt={profile.name}
              unoptimized
            />
          </div>
        </header>
      )}
      <div className={s.shell}>
        <div className={s.top}>
          <h1>{original ? "Chỉnh sửa lineup" : "Thêm lineup"}</h1>
          {!original && (
            <button
              className={s.template}
              disabled={busy}
              onClick={() => setPop("template")}
            >
              <Icon name="copy" size={16} />
              Chọn mẫu
            </button>
          )}
          <div className={s.tools}>
            {original ? (
              <button className={a.secondary} disabled={busy} onClick={leave}>
                <Icon name="close" size={16} />
                Hủy
              </button>
            ) : (
              <>
                <button
                  className={s.plain}
                  disabled={busy}
                  onClick={() => (dirty ? setPop("reset") : reset())}
                >
                  <Icon name="plus" size={16} />
                  Tạo mới
                </button>
                <button
                  className={a.secondary}
                  onClick={() => setPop("preview")}
                >
                  <Icon name="eye" size={18} />
                  Xem trước
                </button>
              </>
            )}
            <button className={a.primary} onClick={save} disabled={busy}>
              {busy ? (
                <LoaderCircle className={s.saving} size={17} aria-hidden />
              ) : (
                <Icon name={original ? "check" : "save"} size={17} />
              )}
              {busy ? "Đang lưu…" : original ? "Lưu thay đổi" : "Lưu lineup"}
            </button>
          </div>
        </div>
        {error && (
          <p data-form-error tabIndex={-1} role="alert" className={s.error}>
            {error}
          </p>
        )}
        {!original && (
          <div className={s.switcher}>
            <button
              aria-pressed={!showGuide}
              onClick={() => setShowGuide(false)}
            >
              <Icon name="sliders" size={17} />
              Thông tin
            </button>
            <button aria-pressed={showGuide} onClick={() => setShowGuide(true)}>
              <Icon name="guide" size={17} />
              Hướng dẫn
            </button>
          </div>
        )}
        <div className={s.panes} data-guide={showGuide} inert={busy}>
          <div className={s.stack} data-panel-scroll>
            <div className={s.panel}>{details}</div>
            {original && editLocation}
            {original && (
              <div className={s.panel}>
                <h2>Các bước hướng dẫn</h2>
                {data.steps.map((item, i) => (
                  <div className={s.stepRow} key={i}>
                    <button
                      aria-label={"Ảnh bước " + (i + 1)}
                      onClick={() => {
                        setTab(i);
                        setPop("steps");
                      }}
                    >
                      {item.image || files[i] ? (
                        <GuidePhoto step={item} file={files[i]} />
                      ) : (
                        <Icon name="upload" />
                      )}
                    </button>
                    <label className={s.field}>
                      {i + 1}. {stepTitles[i]}
                      <input
                        value={item.text}
                        maxLength={700}
                        placeholder="Nhập mô tả"
                        onChange={(e) =>
                          change({
                            steps: data.steps.map((old, j) =>
                              i === j ? { ...old, text: e.target.value } : old,
                            ),
                          })
                        }
                      />
                    </label>
                  </div>
                ))}
              </div>
            )}
          </div>
          {original ? (
            <aside className={s.stack}>
              <div className={s.panelHead}>
                <h2>Xem trước</h2>
                <span data-done="true">Đã đăng</span>
              </div>
              <div className={s.cardPreview}>
                <div inert>
                  <LineupCard
                    item={data}
                    saved={ids.has(data.id)}
                    onToggle={() => {}}
                  />
                </div>
                <button
                  aria-label="Xem trước"
                  onClick={() => setPop("preview")}
                />
              </div>
              <Stats data={data} />
              <div className={s.panel}>
                <h2>Tùy chọn</h2>
                <label className={s.field}>
                  Phiên bản game
                  <input
                    value={data.patch}
                    maxLength={20}
                    onChange={(e) => change({ patch: e.target.value })}
                  />
                </label>
                {video}
              </div>
              <button className={a.primary} onClick={() => setPop("delete")}>
                <Icon name="trash" size={17} />
                Xóa lineup
              </button>
            </aside>
          ) : (
            <div className={s.panel + " " + s.stepPanel}>{guide}</div>
          )}
        </div>
        {!original && (
          <div className={s.foot}>
            <Icon name="lock" size={14} /> Lưu vào thư viện
            <span>Ảnh mẫu từ Valoranchi</span>
          </div>
        )}
      </div>
      {pop === "template" && (
        <Templates rows={templates} choose={saveTemplate} close={close} />
      )}
      {pop === "map" && (
        <MapPicker
          data={data}
          close={close}
          apply={(fields) => {
            change(fields);
            close();
          }}
        />
      )}
      {pop === "preview" && (
        <Preview data={data} files={files} close={close} initial={tab} />
      )}
      {pop === "delete" && original && (
        <DeleteDialog
          row={original}
          close={close}
          after={() => router.replace(destination)}
        />
      )}
      {pop === "steps" && (
        <Dialog title="Các bước hướng dẫn" width={680} close={close}>
          <div className={s.stepPanel}>
            {guide}
            {error && (
              <span role="alert" className={a.error}>
                {error}
              </span>
            )}
            <button className={a.secondary} onClick={close}>
              Xong
            </button>
          </div>
        </Dialog>
      )}
      {(pop === "reset" || pop === "leave") && (
        <Dialog title="Bỏ thay đổi" width={430} close={close}>
          <h2>Bỏ thay đổi?</h2>
          <p className={s.description}>Nội dung chưa lưu sẽ bị mất.</p>
          <div className={a.end}>
            <button className={a.secondary} onClick={close}>
              Tiếp tục sửa
            </button>
            <button
              className={a.primary}
              onClick={() =>
                pop === "reset" ? reset() : router.push(destination)
              }
            >
              Bỏ thay đổi
            </button>
          </div>
        </Dialog>
      )}
    </div>
  );
}
