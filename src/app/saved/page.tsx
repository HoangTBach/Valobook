import { Suspense } from "react";
import LineupBrowser from "@/components/lineups/LineupBrowser";
import styles from "@/components/lineups/LineupBrowser.module.css";

export const metadata = { title: "Đã lưu" };

export default function Saved() {
  return (
    <Suspense
      fallback={
        <section className={styles.page} aria-busy="true">
          <div className={styles.heading}>
            <h1>Đã lưu</h1>
          </div>
          <p className={styles.loading} role="status">
            Đang tải danh sách đã lưu…
          </p>
        </section>
      }
    >
      <LineupBrowser savedOnly />
    </Suspense>
  );
}
