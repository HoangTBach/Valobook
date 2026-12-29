import Image from "next/image";
import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
} from "react";
import Icon from "@/components/ui/Icon";
import { normalize } from "@/utils/search";
import AbilityIcon from "../agents/AbilityIcon";
import s from "./Dropdown.module.css";

type Item = {
  value: string;
  keywords?: string;
  label?: string;
  image?: string;
  shortcut?: string;
};
type Props = {
  agentSlug?: string;
  kind:
    "map" | "agent" | "skill" | "action" | "from" | "to" | "sort" | "filter";
  label: string;
  value: string;
  options: Item[];
  change: (value: string) => void;
  className: string;
  tile?: boolean;
  placeholder?: string;
};

function matches(item: Item, query: string) {
  return normalize((item.label ?? item.value) + " " + (item.keywords ?? ""))
    .replaceAll(" ", "")
    .includes(query);
}

export default function Dropdown({
  agentSlug = "",
  kind,
  label,
  value,
  options,
  change,
  className,
  tile = false,
  placeholder,
}: Props) {
  const id = useId();
  const anchor = useRef<HTMLDivElement>(null);
  const menu = useRef<HTMLDivElement>(null);
  const search = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [cursor, setCursor] = useState(-1);
  const editable = kind === "from" || kind === "to";
  const pin = kind === "from" ? "pin" : "target";
  const sortable = kind === "sort";
  const searchable = !editable && options.length > 5;
  const selected = options.find((item) => item.value === value);
  const term = normalize(query).replaceAll(" ", "");
  const items = term ? options.filter((item) => matches(item, term)) : options;
  const visible = open && (!editable || items.length > 0);
  const current =
    cursor >= 0 && items[cursor] ? id + "-opt-" + cursor : undefined;
  const listId = id + "-list";
  const title =
    kind === "filter" && !value
      ? placeholder
      : selected?.shortcut
        ? value + " (" + selected.shortcut + ")"
        : (selected?.label ?? (value || placeholder));
  const searchLabel = "Tìm " + label.toLowerCase();

  function show() {
    setQuery("");
    setCursor(
      editable ? -1 : options.findIndex((item) => item.value === value),
    );
    setOpen(true);
  }
  function close() {
    setOpen(false);
    if (!editable)
      anchor.current?.querySelector("button")?.focus({ preventScroll: true });
  }
  function choose(item: Item) {
    if (editable || item.value !== value) change(item.value);
    close();
  }
  function filter(text: string) {
    setQuery(text);
    setCursor(-1);
    setOpen(true);
    if (editable) change(text);
  }
  function keys(e: KeyboardEvent<HTMLDivElement>) {
    if (e.nativeEvent.isComposing) return;
    const { key } = e;
    // Giữ Enter và Space cho nút xóa từ khóa.
    if (
      e.target instanceof HTMLButtonElement &&
      e.target.id !== id &&
      (key === "Enter" || key === " ")
    )
      return;
    if (open && key === "Escape") {
      e.preventDefault();
      e.stopPropagation();
      close();
    } else if (visible && (key === "ArrowDown" || key === "ArrowUp")) {
      e.preventDefault();
      if (!items.length) return;
      setCursor(
        key === "ArrowDown"
          ? (cursor + 1) % items.length
          : (cursor <= 0 ? items.length : cursor) - 1,
      );
    } else if (key === "ArrowDown" || key === "ArrowUp") {
      e.preventDefault();
      show();
    } else if (
      open &&
      (key === "Enter" ||
        (key === " " && e.target instanceof HTMLButtonElement))
    ) {
      e.preventDefault();
      const item = items[cursor] ?? (!editable && term ? items[0] : undefined);
      if (item) choose(item);
      else if (editable) close();
    } else if (
      visible &&
      !editable &&
      e.target !== search.current &&
      (key === "Home" || key === "End")
    ) {
      e.preventDefault();
      setCursor(key === "Home" ? 0 : items.length - 1);
    }
  }

  useEffect(() => {
    if (!open) return;
    function outside(e: Event) {
      if (!anchor.current?.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("pointerdown", outside);
    document.addEventListener("focusin", outside);
    if (!window.matchMedia("(pointer: coarse)").matches)
      search.current?.focus({ preventScroll: true });
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("focusin", outside);
    };
  }, [open]);

  // Đo khoảng trống thực tế cả khi bàn phím điện thoại đang mở.
  useLayoutEffect(() => {
    const root = anchor.current,
      panel = menu.current;
    if (!visible || !root || !panel) return;
    const viewport = window.visualViewport;
    function place() {
      if (!root || !panel) return;
      const box = root.getBoundingClientRect();
      const style = getComputedStyle(root);
      const offset = viewport?.offsetTop ?? 0;
      const parent = root.closest<HTMLElement>("[data-panel-scroll]");
      const bounds =
        parent && getComputedStyle(parent).overflowY === "auto"
          ? parent.getBoundingClientRect()
          : null;
      const top = Math.max(
        offset,
        parseFloat(style.scrollMarginTop),
        bounds?.top ?? 0,
      );
      const bottom = Math.min(
        bounds?.bottom ?? Infinity,
        offset + (viewport?.height ?? window.innerHeight),
        window.innerHeight - parseFloat(style.scrollMarginBottom),
      );
      const width = Math.min(
        document.documentElement.clientWidth,
        bounds?.right ?? Infinity,
      );
      const gap = 14;
      const above = box.top - top - gap;
      const below = bottom - box.bottom - gap;
      const up =
        below < Math.min(320, options.length * 44 + (searchable ? 60 : 16)) &&
        above > below;
      panel.dataset.up = String(up);
      panel.style.maxHeight =
        Math.max(96, Math.min(338, up ? above : below)) + "px";
      const alignRight = sortable || box.left + panel.offsetWidth > width - 10;
      const x = alignRight ? box.right - panel.offsetWidth : box.left;
      panel.style.left =
        Math.max(
          (bounds?.left ?? 0) + 10,
          Math.min(x, width - panel.offsetWidth - 10),
        ) -
        box.left +
        "px";
    }
    place();
    const resize = new ResizeObserver(place);
    resize.observe(root);
    window.addEventListener("resize", place);
    window.addEventListener("scroll", place, { passive: true });
    viewport?.addEventListener("resize", place);
    viewport?.addEventListener("scroll", place);
    return () => {
      resize.disconnect();
      window.removeEventListener("resize", place);
      window.removeEventListener("scroll", place);
      viewport?.removeEventListener("resize", place);
      viewport?.removeEventListener("scroll", place);
    };
  }, [visible, options.length, searchable, sortable]);

  useLayoutEffect(() => {
    const list = document.getElementById(listId);
    if (!visible || !list) return;
    const row = current ? document.getElementById(current) : null;
    if (!row) list.scrollTop = 0;
    else if (row.offsetTop < list.scrollTop) list.scrollTop = row.offsetTop;
    else if (
      row.offsetTop + row.offsetHeight >
      list.scrollTop + list.clientHeight
    )
      list.scrollTop = row.offsetTop + row.offsetHeight - list.clientHeight;
  }, [visible, current, listId, query]);

  const combo = {
    role: "combobox",
    "aria-expanded": visible,
    "aria-controls": visible ? listId : undefined,
    "aria-activedescendant": visible ? current : undefined,
  };
  return (
    <div className={className}>
      {!tile && !sortable && kind !== "filter" && (
        <label htmlFor={id}>{label}</label>
      )}
      <div className={s.root} ref={anchor} data-kind={kind} onKeyDown={keys}>
        {editable ? (
          <label className={s.place} htmlFor={id}>
            <Icon name={pin} size={16} />
            <input
              {...combo}
              id={id}
              aria-autocomplete="list"
              autoComplete="off"
              spellCheck={false}
              value={value}
              placeholder={placeholder}
              maxLength={60}
              onFocus={show}
              onClick={() => {
                if (!open) show();
              }}
              onChange={(e) => filter(e.target.value)}
            />
          </label>
        ) : (
          <button
            type="button"
            id={id}
            className={tile ? s.tile : s.trigger}
            style={
              tile
                ? { backgroundImage: "url(" + selected?.image + ")" }
                : undefined
            }
            aria-label={label}
            title={title}
            {...(searchable
              ? {
                  "aria-haspopup": "dialog" as const,
                  "aria-controls": visible ? id + "-menu" : undefined,
                  "aria-expanded": visible,
                }
              : combo)}
            onClick={() => (open ? close() : show())}
          >
            {sortable && <Icon name="sort" size={17} />}
            {kind === "skill" && (
              <AbilityIcon
                slug={agentSlug}
                code={selected?.shortcut ?? ""}
                skill={value}
              />
            )}
            {tile ? (
              <span>
                {label}
                <strong>{value}</strong>
              </span>
            ) : (
              <span className={s.text}>{title}</span>
            )}
            <Icon name="down" size={16} />
          </button>
        )}
        {visible && (
          <div
            ref={menu}
            id={id + "-menu"}
            className={s.menu}
            role={searchable ? "dialog" : undefined}
            aria-label={searchable ? label : undefined}
          >
            {searchable && (
              <div className={s.find}>
                <Icon name="search" size={16} />
                <input
                  {...combo}
                  ref={search}
                  aria-label={searchLabel}
                  aria-autocomplete="list"
                  autoComplete="off"
                  spellCheck={false}
                  placeholder={searchLabel + "…"}
                  value={query}
                  onChange={(e) => filter(e.target.value)}
                />
                {query && (
                  <button
                    type="button"
                    aria-label="Xóa từ khóa"
                    onClick={() => {
                      filter("");
                      search.current?.focus({ preventScroll: true });
                    }}
                  >
                    <Icon name="close" size={15} />
                  </button>
                )}
              </div>
            )}
            <div
              className={s.list}
              id={listId}
              role="listbox"
              aria-label={label}
            >
              {items.map((item, i) => (
                <div
                  key={item.value}
                  role="option"
                  id={id + "-opt-" + i}
                  className={s.option}
                  aria-selected={value === item.value}
                  data-cursor={cursor === i}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => choose(item)}
                >
                  {kind === "skill" && (
                    <AbilityIcon
                      slug={agentSlug}
                      code={item.shortcut ?? ""}
                      skill={item.value}
                    />
                  )}
                  {item.image && (
                    <Image
                      alt=""
                      src={item.image}
                      width={kind === "map" ? 38 : 28}
                      height={28}
                      unoptimized
                      className={s.thumb}
                    />
                  )}
                  {editable && <Icon name={pin} size={15} />}
                  <span className={s.text}>{item.label ?? item.value}</span>
                  {item.shortcut && <kbd>{item.shortcut}</kbd>}
                  {item.value === value && <Icon name="check" size={16} />}
                </div>
              ))}
            </div>
            {!items.length && (
              <p className={s.empty} role="status">
                Không tìm thấy kết quả
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
