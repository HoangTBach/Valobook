import Image from "next/image";
import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import Icon, { type IconName } from "@/components/ui/Icon";
import { useMaps } from "@/components/maps/MapProvider";
import { useLineups } from "./LineupProvider";
import type { Lineup, Filters } from "@/types/lineup";
import { sides } from "@/utils/lineups";
import { normalize } from "@/utils/search";
import s from "./FilterDropdown.module.css";

type Field = keyof Filters;
const labels = {
  map: "Bản đồ",
  agent: "Đặc vụ",
  skill: "Kỹ năng",
  site: "Khu vực",
  side: "Phe",
};
const icons: Record<Field, IconName> = {
  map: "maps",
  agent: "agents",
  skill: "target",
  site: "marker",
  side: "target",
};
function labelFor(field: Field, value: string) {
  if (!value)
    return field === "side"
      ? "Tất cả các phe"
      : "Tất cả " + labels[field].toLowerCase();
  if (field === "side") return sides[value];
  return field === "site" && value !== "Mid" ? value + " Site" : value;
}
function OptionArt({
  field,
  value,
  rows,
}: {
  field: Field;
  value: string;
  rows: Lineup[];
}) {
  const { maps, image: mapImage } = useMaps();
  const map = field === "map" && maps.find((item) => item.name === value);
  if (map)
    return (
      <Image
        className={s.thumb}
        width={34}
        height={26}
        unoptimized
        alt=""
        src={mapImage(map.slug)}
      />
    );
  const item = rows.find((item) => item[field] === value);
  if (item && (field === "agent" || field === "skill"))
    return (
      <Image
        className={s.avatar}
        width={28}
        height={28}
        unoptimized
        alt=""
        src={"/images/agents/" + item.agentSlug + ".webp"}
      />
    );
  const icon =
    field === "side" && value
      ? value === "atk"
        ? "attack"
        : "defense"
      : icons[field];
  return (
    <span className={s.symbol}>
      <Icon name={icon} size={17} />
    </span>
  );
}
type Props = {
  admin?: boolean;
  field: Field;
  value: string;
  change: (key: Field, value: string) => void;
};
export default function FilterDropdown({
  field,
  value,
  change,
  admin = false,
}: Props) {
  const id = useId();
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const { entries, published } = useLineups();
  const { maps, visible } = useMaps();
  const rows = admin ? entries : published;
  const catalog = admin ? maps : visible;
  const choices =
    field === "side"
      ? Object.keys(sides)
      : field === "map"
        ? catalog.map((map) => map.name)
        : field === "site"
          ? [...new Set(catalog.flatMap((map) => map.sites))].sort()
          : [...new Set(rows.map((row) => row[field]))].sort();
  const searchable = choices.length > 5;
  const term = normalize(query);
  const matches = term
    ? choices.filter((item) => {
        const name = normalize(labelFor(field, item));
        return (
          name.includes(term) ||
          name.replaceAll(" ", "").includes(term.replaceAll(" ", ""))
        );
      })
    : ["", ...choices];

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
    change(field, next);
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
  return (
    <div className={s.root} ref={root} data-field={field} onKeyDown={keys}>
      <button
        ref={trigger}
        type="button"
        className={s.trigger}
        title={display}
        aria-label={value ? label + " · " + display : label}
        aria-expanded={open}
        aria-haspopup="dialog"
        aria-controls={open ? id : undefined}
        data-active={!!value}
        data-side={field === "side" ? value : undefined}
        onClick={toggle}
      >
        <Icon name={icons[field]} size={17} />
        <span className={s.label}>{display}</span>
        <Icon name="down" size={16} />
      </button>
      {open && (
        <div
          id={id}
          className={s.panel}
          role="dialog"
          aria-label={"Lọc theo " + label.toLowerCase()}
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
                <OptionArt field={field} value={option} rows={rows} />
                <span className={s.label}>{labelFor(field, option)}</span>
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
