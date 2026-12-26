import Image from "next/image";
import Icon from "@/components/ui/Icon";
import { quickLinks } from "@/constants/search";
import type { SearchItem, SearchGroup } from "@/types/search";
import s from "./SearchDropdown.module.css";

type Source = "recent" | "quick" | "result";
type Props = {
  id: string;
  open: boolean;
  typing: boolean;
  onSubmit: () => void;
  recent: SearchItem[];
  groups: SearchGroup[];
  onSelect: (item: SearchItem, source: Source) => void;
  onRemove: (path: string) => void;
  onClear: () => void;
};

export default function SearchDropdown({
  id,
  open,
  typing,
  onSubmit,
  recent,
  groups,
  onSelect,
  onRemove,
  onClear,
}: Props) {
  function row(item: SearchItem, source: "recent" | "result") {
    const past = source === "recent";
    return (
      <div className={s.row} key={item.path}>
        <button
          type="button"
          data-choice
          className={s.choice}
          onClick={() => onSelect(item, source)}
        >
          {past ? (
            <Icon name="history" size={17} />
          ) : item.image ? (
            <Image
              unoptimized
              data-kind={item.icon}
              alt=""
              src={item.image}
              width={34}
              height={26}
            />
          ) : (
            <Icon name={item.icon} size={17} />
          )}
          <span className={s.name}>{item.label}</span>
          {past ? <small>{item.kind}</small> : <Icon name="right" size={15} />}
        </button>
        {past && (
          <button
            type="button"
            className={s.delete}
            aria-label={"Xóa " + item.label + " khỏi lịch sử"}
            onClick={() => onRemove(item.path)}
          >
            <Icon name="close" size={15} />
          </button>
        )}
      </div>
    );
  }
  const count = groups.reduce((n, group) => n + group.items.length, 0);
  return (
    <section
      id={id}
      role="dialog"
      aria-label="Gợi ý tìm kiếm"
      aria-hidden={!open}
      inert={!open}
      className={s.panel}
    >
      {typing ? (
        <>
          <span role="status" className={s.sr}>
            {count} kết quả
          </span>
          <button
            type="button"
            className={s.submit}
            data-choice
            onClick={onSubmit}
          >
            <Icon name="search" size={16} />
            Tìm trong lineup<kbd>Enter</kbd>
          </button>
          {groups.map((group) => (
            <section
              key={group.kind}
              className={s.group}
              aria-label={group.kind}
            >
              <h3>{group.kind}</h3>
              {group.items.map((item) => row(item, "result"))}
            </section>
          ))}
          {!count && (
            <div className={s.empty}>
              <Icon name="search" size={25} />
              <strong>Không tìm thấy kết quả</strong>
              <p>Thử tên đặc vụ, bản đồ hoặc vũ khí khác.</p>
            </div>
          )}
        </>
      ) : (
        <>
          {recent.length > 0 && (
            <section className={s.group} aria-label="Tìm kiếm gần đây">
              <div className={s.heading}>
                <h3>Tìm kiếm gần đây</h3>
                <button type="button" onClick={onClear}>
                  Xóa tất cả
                </button>
              </div>
              {recent.map((item) => row(item, "recent"))}
            </section>
          )}
          <section className={s.group} aria-label="Truy cập nhanh">
            <h3>Truy cập nhanh</h3>
            <div className={s.quick}>
              {quickLinks.map((item) => (
                <button
                  type="button"
                  key={item.path}
                  data-choice
                  onClick={() => onSelect(item, "quick")}
                >
                  <Icon name={item.icon} size={17} />
                  <span>{item.label}</span>
                </button>
              ))}
            </div>
          </section>
        </>
      )}
      {(!typing || count > 0) && (
        <div aria-hidden="true" className={s.hint}>
          <span>
            <kbd>↑</kbd>
            <kbd>↓</kbd> Di chuyển
          </span>
          <span>
            <kbd>↵</kbd> Chọn
          </span>
          <span>
            <kbd>Esc</kbd> Đóng
          </span>
        </div>
      )}
    </section>
  );
}
