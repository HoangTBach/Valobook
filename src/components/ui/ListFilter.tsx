"use client";
import Dropdown from "../admin/Dropdown";
import s from "./ListFilter.module.css";

type Props = {
  label: string;
  all: string;
  value: string;
  options: (string | { value: string; label: string })[];
  onChange: (value: string) => void;
  className?: string;
};

export default function ListFilter({
  label,
  all,
  value,
  options,
  onChange,
  className = "",
}: Props) {
  return (
    <Dropdown
      kind="filter"
      label={label}
      className={s.filter + " " + className}
      value={value}
      placeholder={label}
      options={[
        { value: "", label: all },
        ...options.map((item) =>
          typeof item === "string" ? { value: item } : item,
        ),
      ]}
      change={onChange}
    />
  );
}
