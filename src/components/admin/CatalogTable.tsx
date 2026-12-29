import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import Icon from "../ui/Icon";
import table from "../lineups/LineupTable.module.css";
import s from "./CatalogTable.module.css";

type Actions = {
  name: string;
  edit: string;
  remove: () => void;
  busy?: boolean;
};
type Row = {
  name: string;
  image: string;
  href: string;
  cells: [ReactNode, ReactNode, ReactNode];
  controls?: Omit<Actions, "name"> & { status: ReactNode };
};
type Props = {
  title: string;
  kind: "maps" | "agents" | "weapons";
  headings: [string, string, string, string];
  rows: Row[];
};

export function CatalogActions({
  name,
  edit,
  remove,
  busy = false,
  overlay = false,
}: Actions & { overlay?: boolean }) {
  return (
    <div className={table.operations + " " + (overlay ? s.overlay : "")}>
      <Link
        prefetch={false}
        href={edit}
        title="Chỉnh sửa"
        aria-label={"Chỉnh sửa " + name}
      >
        <Icon name="edit" size={17} />
      </Link>
      <button
        type="button"
        title="Xóa"
        aria-label={"Xóa " + name}
        onClick={remove}
        disabled={busy}
      >
        <Icon name="trash" size={17} />
      </button>
    </div>
  );
}
export function CatalogStatus({
  active,
  competitive,
}: {
  active: boolean;
  competitive?: boolean;
}) {
  const text = !active
    ? "Đã ẩn"
    : competitive === undefined
      ? "Hiển thị"
      : competitive
        ? "Competitive"
        : "Ngoài vòng";
  return (
    <span className={s.status} data-live={active && competitive !== false}>
      {text}
    </span>
  );
}

export default function CatalogTable({ title, kind, headings, rows }: Props) {
  const managed = rows.some((row) => row.controls);
  const columns = managed
    ? [...headings, "Trạng thái", "Thao tác"]
    : [...headings, "Xem"];
  return (
    <div className={table.frame + " " + s.frame}>
      <table
        data-manage={managed}
        data-catalog={kind}
        className={table.table + " " + s.table}
        aria-label={title}
      >
        <thead>
          <tr>
            {columns.map((h) => (
              <th key={h} scope="col">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.href}>
              <td>
                <div className={table.summary}>
                  <Image
                    src={row.image}
                    alt=""
                    unoptimized
                    loading="eager"
                    className={s.thumb}
                    width={
                      kind === "weapons" ? 96 : kind === "agents" ? 40 : 62
                    }
                    height={40}
                  />
                  <div>
                    <Link
                      prefetch={false}
                      href={row.href}
                      title={row.name}
                      aria-label={
                        !managed && kind === "maps"
                          ? "Tra cứu " + row.name
                          : undefined
                      }
                    >
                      {row.name}
                    </Link>
                  </div>
                </div>
              </td>
              {row.cells.map((cell, i) => (
                <td key={headings[i + 1]}>
                  <div className={s.cell} data-label={headings[i + 1]}>
                    {cell}
                  </div>
                </td>
              ))}
              {row.controls ? (
                <>
                  <td>
                    <div className={s.state}>{row.controls.status}</div>
                  </td>
                  <td>
                    <CatalogActions
                      name={row.name}
                      edit={row.controls.edit}
                      remove={row.controls.remove}
                      busy={row.controls.busy}
                    />
                  </td>
                </>
              ) : (
                <td className={s.arrow}>
                  <Icon name="right" size={18} />
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
