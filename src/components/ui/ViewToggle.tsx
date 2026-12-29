import Icon from "./Icon";
import type { View } from "@/types/lineup";
import s from "./ViewToggle.module.css";
export default function ViewToggle({
  value,
  onChange,
}: {
  value: View;
  onChange: (v: View) => void;
}) {
  return (
    <div className={s.root} role="group" aria-label="Kiểu hiển thị">
      {(["grid", "list"] as const).map((v) => (
        <button
          type="button"
          key={v}
          aria-pressed={value === v}
          aria-label={v === "grid" ? "Dạng lưới" : "Dạng danh sách"}
          onClick={() => {
            if (v !== value) onChange(v);
          }}
        >
          <Icon
            name={v === "grid" ? "tiles" : "rows"}
            size={v === "grid" ? 17 : 18}
          />
        </button>
      ))}
    </div>
  );
}
