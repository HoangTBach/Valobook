import AbilityIcon from "../agents/AbilityIcon";
import { useAgents } from "../agents/AgentProvider";
import Image from "next/image";
import {
  useEffect,
  useLayoutEffect,
  useId,
  useRef,
  useState,
  type KeyboardEvent,
} from "react";
import Icon, { type IconName } from "@/components/ui/Icon";
import { useMaps } from "@/components/maps/MapProvider";

import type { Lineup, Filters } from "@/types/lineup";
import { sides } from "@/utils/lineups";
import { normalize } from "@/utils/search";
import s from "./FilterDropdown.module.css";

type Field = keyof Filters;
type Category = Field | "weapon" | "role" | "status" | "sort";
const labels = {
  weapon: "Loại vũ khí",
  sort: "Sắp xếp",
  role: "Vai trò",
  status: "Trạng thái",
  map: "Bản đồ",
  agent: "Đặc vụ",
  skill: "Kỹ năng",
  site: "Khu vực",
  side: "Phe",
};
const icons: Record<Category, IconName> = {
  weapon: "weapons",
  sort: "sort",
  role: "agents",
  status: "eye",
  map: "maps",
  agent: "agents",
  skill: "target",
  site: "marker",
  side: "target",
};
function labelFor(field: Category, value: string) {
  if (field === "sort") return value || "Mặc định";
  if (!value)
    return field === "side"
      ? "Tất cả các phe"
      : "Tất cả " + labels[field].toLowerCase();
  if (field === "side") return sides[value];
  return field === "site" && value !== "Mid" ? value + " Site" : value;
}

type Props = {
  admin?: boolean;
  field: Field;
  value: string;
  agent?: string;
  mapRows?: Lineup[];
  change: (key: Field, value: string) => void;
};
export default function FilterDropdown({
  field,
  value,
  agent = "",
  mapRows,
  change,
  admin = false,
}: Props) {
  const roster = useAgents();
  const { maps, visible, image } = useMaps();
  const catalog = admin ? maps : visible;
  const agents =
    field === "skill" || field === "agent"
      ? (admin ? roster.agents : roster.visible).filter(
          (a) => !mapRows || mapRows.some((r) => r.agentSlug === a.slug),
        )
      : [];
  const byName = new Map(agents.map((a) => [a.name, a.slug]));
  const abilities = new Map(
    (field === "skill" ? agents : [])
      .filter((a) => !agent || a.name === agent)
      .flatMap((a) =>
        a.skills
          .filter(
            (k) =>
              !mapRows ||
              mapRows.some((r) => r.agentSlug === a.slug && r.key === k.key),
          )
          .map(
            (k) =>
              [k.skill, { key: k.key, slug: a.slug, name: a.name }] as const,
          ),
      ),
  );
  const choices =
    field === "map"
      ? catalog.map((m) => m.name)
      : field === "side"
        ? Object.keys(sides)
        : field === "site"
          ? [...new Set(catalog.flatMap((m) => m.sites))].sort()
          : field === "agent"
            ? [...byName.keys()].sort()
            : agent
              ? [...abilities.keys()]
              : [...abilities.keys()].sort();
  function art(option: string) {
    const skill = field === "skill" && abilities.get(option);
    if (skill)
      return (
        <span className={s.symbol}>
          <AbilityIcon slug={skill.slug} code={skill.key} skill={option} />
        </span>
      );
    const map = field === "map" && catalog.find((m) => m.name === option);
    if (map)
      return (
        <Image
          className={s.thumb}
          width={34}
          height={26}
          unoptimized
          alt=""
          src={image(map.slug)}
        />
      );
    const slug = field === "agent" && byName.get(option);
    if (slug)
      return (
        <Image
          className={s.avatar}
          width={28}
          height={28}
          unoptimized
          alt=""
          src={roster.avatar(slug)}
        />
      );
    return null;
  }
  return (
    <FilterMenu
      field={field}
      value={value}
      choices={choices}
      scoped={!!mapRows}
      onChange={(next) => change(field, next)}
      art={art}
      detail={field === "skill" ? (option) => abilities.get(option) : undefined}
    />
  );
}
type MenuProps = {
  field: Category;
  value: string;
  choices: readonly string[];
  includeDefault?: boolean;
  onChange: (next: string) => void;
  scoped?: boolean;
  art?: (option: string) => React.ReactNode;
  detail?: (option: string) => { name: string; key: string } | undefined;
};
export function FilterMenu({
  field,
  value,
  choices,
  includeDefault = true,
  onChange,
  art,
  detail,
  scoped = false,
}: MenuProps) {
  const id = useId();
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const panel = useRef<HTMLDivElement>(null);
  function symbol(item: string) {
    return (
      art?.(item) ?? (
        <span className={s.symbol}>
          <Icon
            name={
              field === "side" && item
                ? item === "atk"
                  ? "attack"
                  : "defense"
                : icons[field]
            }
            size={17}
          />
        </span>
      )
    );
  }
  useLayoutEffect(() => {
    const box = panel.current,
      button = trigger.current;
    if (!open || !box || !button) return;
    const viewport = window.visualViewport;
    function position() {
      if (!box || !button) return;
      const bounds = button.getBoundingClientRect();
      const host = button.closest<HTMLElement>("[data-panel-scroll]");
      const limit = host?.getBoundingClientRect();
      const top = Math.max(viewport?.offsetTop ?? 0, limit?.top ?? 0);
      const bottom = Math.min(
        (viewport?.offsetTop ?? 0) + (viewport?.height ?? innerHeight),
        limit?.bottom ?? innerHeight,
      );
      const left = Math.max(12, limit?.left ?? 0),
        right = Math.min(
          document.documentElement.clientWidth - 12,
          limit?.right ?? Infinity,
        );
      box.style.maxWidth = right - left + "px";
      const x =
        field === "side" || field === "status"
          ? bounds.right - box.offsetWidth
          : bounds.left;
      box.style.left =
        Math.max(left, Math.min(x, right - box.offsetWidth)) -
        bounds.left +
        "px";
      const below = bottom - bounds.bottom - 12,
        above = bounds.top - top - 12;
      const upwards =
        below < Math.min(320, choices.length * 44 + 60) && above > below;
      box.dataset.up = String(upwards);
      box.style.maxHeight =
        Math.max(92, Math.min(366, upwards ? above : below)) + "px";
    }
    position();
    window.addEventListener("resize", position);
    viewport?.addEventListener("resize", position);
    document.addEventListener("scroll", position, true);
    return () => {
      window.removeEventListener("resize", position);
      viewport?.removeEventListener("resize", position);
      document.removeEventListener("scroll", position, true);
    };
  }, [open, field, choices.length]);
  const searchable = field !== "sort" && choices.length > 5;
  const term = normalize(query);
  const matches = term
    ? choices.filter((item) => {
        const name = normalize(
          labelFor(field, item) + " " + (detail?.(item)?.name ?? ""),
        );
        return (
          name.includes(term) ||
          name.replaceAll(" ", "").includes(term.replaceAll(" ", ""))
        );
      })
    : includeDefault
      ? ["", ...choices]
      : choices;

  useEffect(() => {
    if (!open) return;
    const outside = (event: Event) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("focusin", outside);
    if (input.current && !window.matchMedia("(pointer: coarse)").matches)
      input.current.focus({ preventScroll: true });

    root.current
      ?.querySelector<HTMLElement>('[data-option][aria-pressed="true"]')
      ?.scrollIntoView({ block: "nearest" });
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("focusin", outside);
    };
  }, [open]);

  function close() {
    setOpen(false);
    trigger.current?.focus({ preventScroll: true });
  }
  function choose(next: string) {
    onChange(next);
    close();
  }
  function toggle() {
    setQuery("");
    setOpen(!open);
  }
  function keys(e: KeyboardEvent<HTMLDivElement>) {
    if (e.nativeEvent.isComposing) return;
    if (open && e.key === "Escape") {
      e.preventDefault();
      close();
      return;
    }
    if (open && e.target === input.current && e.key === "Enter") {
      e.preventDefault();
      if (matches.length) choose(matches[0]);
      return;
    }
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
    e.preventDefault();
    if (!open) {
      toggle();
      return;
    }
    const buttons = Array.from(
      e.currentTarget.querySelectorAll<HTMLButtonElement>("[data-option]"),
    );
    if (!buttons.length) return;
    const i = buttons.indexOf(e.target as HTMLButtonElement);
    const next =
      e.key === "ArrowDown"
        ? (i + 1) % buttons.length
        : (i <= 0 ? buttons.length : i) - 1;
    buttons[next].focus({ preventScroll: true });
    buttons[next].scrollIntoView({ block: "nearest" });
  }
  const label = labels[field];
  const display = value ? labelFor(field, value) : label;
  const caption = field === "sort" ? label : display;
  return (
    <div
      className={s.root}
      ref={root}
      data-field={field}
      data-scoped={scoped}
      onKeyDown={keys}
    >
      <button
        ref={trigger}
        type="button"
        className={s.trigger}
        title={display}
        aria-label={value ? label + " · " + display : label}
        aria-expanded={open}
        aria-haspopup="dialog"
        aria-controls={open ? id : undefined}
        data-active={field !== "sort" && !!value}
        data-side={field === "side" ? value : undefined}
        onClick={toggle}
      >
        {value && field === "skill" ? (
          symbol(value)
        ) : (
          <Icon
            name={
              field === "side" && value
                ? value === "atk"
                  ? "attack"
                  : "defense"
                : icons[field]
            }
            size={17}
          />
        )}
        <span className={s.label}>{caption}</span>
        <Icon name="down" size={16} />
      </button>
      {open && (
        <div
          id={id}
          ref={panel}
          className={s.panel}
          role="dialog"
          aria-label={
            field === "sort" ? label : "Lọc theo " + label.toLowerCase()
          }
        >
          {searchable && (
            <div className={s.find}>
              <Icon name="search" size={17} />
              <input
                ref={input}
                type="text"
                spellCheck={false}
                placeholder={"Tìm " + label.toLowerCase() + "..."}
                aria-label={"Tìm " + label.toLowerCase()}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
              {query && (
                <button
                  type="button"
                  aria-label="Xóa từ khóa lọc"
                  onClick={() => {
                    setQuery("");
                    input.current?.focus();
                  }}
                >
                  <Icon name="close" size={16} />
                </button>
              )}
            </div>
          )}
          <div className={s.options}>
            {matches.map((option) => (
              <button
                key={option}
                type="button"
                className={s.option}
                data-option=""
                data-all={!option}
                data-side={field === "side" ? option : undefined}
                aria-pressed={value === option}
                onClick={() => choose(option)}
              >
                {symbol(option)}
                <span className={s.label}>
                  {labelFor(field, option)}
                  {detail?.(option) && (
                    <small aria-hidden="true">{detail(option)?.name}</small>
                  )}
                </span>
                {detail?.(option) && (
                  <kbd aria-hidden="true">{detail(option)?.key}</kbd>
                )}
                {value === option && <Icon name="check" size={16} />}
              </button>
            ))}
            {!matches.length && (
              <p role="status" className={s.empty}>
                Không tìm thấy kết quả
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
