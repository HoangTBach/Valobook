import Icon from "@/components/ui/Icon";
import FilterDropdown from "./FilterDropdown";
import type { Filters, View } from "@/types/lineup";
import { sides } from "@/utils/lineups";
import s from "./LineupFilters.module.css";

type Props = {
  filters: Filters;
  change: (key: keyof Filters, value: string) => void;
  query: string;
  onQuery: (query: string) => void;
  view: View;
  onView: (view: View) => void;
};
export default function LineupFilters({
  filters,
  change,
  query,
  onQuery,
  view,
  onView,
}: Props) {
  const list = view === "list";
  function field(key: keyof Filters) {
    return (
      <FilterDropdown
        agent={filters.agent}
        field={key}
        value={filters[key]}
        change={change}
      />
    );
  }
  return (
    <div
      className={s.toolbar}
      data-view={view}
      role="group"
      aria-label="Bộ lọc lineup"
    >
      <div className={s.fields}>
        {(list || query) && (
          <div className={s.search}>
            <Icon name="search" size={18} />
            <input
              type="text"
              aria-label="Tìm tên lineup"
              maxLength={100}
              placeholder="Tìm tên lineup..."
              value={query}
              onChange={(event) => onQuery(event.target.value)}
            />
            {query && (
              <button
                type="button"
                aria-label="Xóa tìm kiếm lineup"
                onClick={() => onQuery("")}
              >
                <Icon name="close" size={17} />
              </button>
            )}
          </div>
        )}
        {field("map")}
        {field("agent")}
        {field("skill")}
        {!list && field("site")}
        {field("side")}
      </div>
      <div className={s.tools}>
        {!list && (
          <div role="group" aria-label="Chọn phe" className={s.sides}>
            {["", ...Object.keys(sides)].map((side) => (
              <button
                key={side}
                data-side={side}
                aria-pressed={filters.side === side}
                type="button"
                onClick={() => change("side", side)}
              >
                {side && (
                  <Icon
                    name={side === "atk" ? "attack" : "defense"}
                    size={15}
                  />
                )}
                {sides[side] ?? "Tất cả"}
              </button>
            ))}
          </div>
        )}
        <div role="group" aria-label="Kiểu hiển thị" className={s.view}>
          <button
            type="button"
            aria-label="Xem dạng lưới"
            aria-pressed={!list}
            title="Xem dạng lưới"
            onClick={() => onView("grid")}
          >
            <Icon name="tiles" size={17} />
          </button>
          <button
            type="button"
            aria-label="Xem dạng danh sách"
            aria-pressed={list}
            title="Xem dạng danh sách"
            onClick={() => onView("list")}
          >
            <Icon name="rows" size={18} />
          </button>
        </div>
      </div>
    </div>
  );
}
