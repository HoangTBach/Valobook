"use client";
import { useEffect, useId, useRef, type KeyboardEvent } from "react";
import Icon from "@/components/ui/Icon";
import { useSearch } from "@/hooks/useSearch";
import SearchDropdown from "./SearchDropdown";
import s from "./SearchBar.module.css";

export default function SearchBar() {
  const id = useId();
  const box = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const {
    query,
    setQuery,
    open,
    setOpen,
    typing,
    recent,
    groups,
    select,
    remove,
    clear,
    submit,
  } = useSearch();
  function focus() {
    setOpen(true);
    input.current?.focus({ preventScroll: true });
  }
  useEffect(() => {
    function shortcut(e: globalThis.KeyboardEvent) {
      if (
        !(e.ctrlKey || e.metaKey) ||
        e.key.toLowerCase() !== "k" ||
        document.querySelector("dialog[open]")
      )
        return;
      e.preventDefault();
      input.current?.focus({ preventScroll: true });
      input.current?.select();
      setOpen(true);
    }
    function outside(e: PointerEvent) {
      if (!box.current?.contains(e.target as Node)) {
        // Chỉ đóng vùng tìm kiếm, không làm mất focus của nút vừa bấm.
        if (document.activeElement === input.current) input.current?.blur();
        setOpen(false);
      }
    }
    document.addEventListener("keydown", shortcut);
    document.addEventListener("pointerdown", outside);
    return () => {
      document.removeEventListener("keydown", shortcut);
      document.removeEventListener("pointerdown", outside);
    };
  }, [setOpen]);
  function handleKey(e: KeyboardEvent<HTMLDivElement>) {
    if (e.nativeEvent.isComposing) return;
    const inField = e.target === input.current;
    if (e.key === "Escape" && open) {
      e.preventDefault();
      input.current?.focus({ preventScroll: true });
      setOpen(false);
      return;
    }
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      if (!open) {
        setOpen(true);
        return;
      }
      const options = Array.from(
        box.current?.querySelectorAll<HTMLButtonElement>("[data-choice]") ?? [],
      );
      if (!options.length) return;
      const index = options.indexOf(e.target as HTMLButtonElement);
      const next =
        index < 0
          ? e.key === "ArrowDown"
            ? 0
            : options.length - 1
          : (index + (e.key === "ArrowDown" ? 1 : -1) + options.length) %
            options.length;
      options[next].focus({ preventScroll: true });
      options[next].scrollIntoView({ block: "nearest" });
      return;
    }
    if (e.key === "Enter" && inField) {
      e.preventDefault();
      if (!open) {
        setOpen(true);
        return;
      }
      if (typing) {
        input.current?.blur();
        submit();
      }
      return;
    }
    if (
      !inField &&
      !e.altKey &&
      !e.ctrlKey &&
      !e.metaKey &&
      ((e.key.length === 1 && e.key !== " ") || e.key === "Backspace")
    ) {
      e.preventDefault();
      focus();
      setQuery(e.key === "Backspace" ? query.slice(0, -1) : query + e.key);
    }
  }
  return (
    <div
      role="search"
      ref={box}
      className={s.search}
      data-open={open}
      onKeyDown={handleKey}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
      }}
    >
      <button
        aria-label="Mở tìm kiếm"
        type="button"
        className={s.mobileSearch}
        onClick={focus}
      >
        <Icon name="search" size={21} />
      </button>
      <div className={s.field} onClick={focus}>
        <Icon name="search" />
        <input
          ref={input}
          role="combobox"
          aria-haspopup="dialog"
          aria-label="Tìm kiếm"
          aria-expanded={open}
          aria-controls={id}
          type="text"
          spellCheck={false}
          autoComplete="off"
          maxLength={100}
          enterKeyHint="search"
          placeholder="Tìm lineup, đặc vụ, bản đồ..."
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
        />
        {query ? (
          <button
            type="button"
            aria-label="Xóa từ khóa"
            onClick={() => {
              setQuery("");
              focus();
            }}
          >
            <Icon name="close" size={17} />
          </button>
        ) : (
          <kbd>Ctrl K</kbd>
        )}
      </div>
      <SearchDropdown
        id={id}
        open={open}
        typing={typing}
        onSubmit={() => {
          input.current?.blur();
          submit();
        }}
        recent={recent}
        groups={groups}
        onClear={() => {
          focus();
          clear();
        }}
        onRemove={(path) => {
          focus();
          remove(path);
        }}
        onSelect={(item, source) => {
          if (document.activeElement instanceof HTMLElement)
            document.activeElement.blur();
          select(item, source);
        }}
      />
    </div>
  );
}
