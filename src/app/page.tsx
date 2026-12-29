import { Suspense } from "react";
import LineupBrowser from "@/components/lineups/LineupBrowser";
import styles from "@/components/lineups/LineupBrowser.module.css";

export const metadata = { title: "Tra cứu lineup" };

export default function Home({ searchParams }: PageProps<"/">) {
  return (
    <Suspense
      fallback={
        <p className={styles.loading} role="status">
          Đang tải lineup…
        </p>
      }
    >
      <LineupResults searchParams={searchParams} />
    </Suspense>
  );
}

// Chỉ đọc URL bên trong Suspense. Tìm từ Header sẽ đặt lại bộ lọc cũ.
async function LineupResults({
  searchParams,
}: Pick<PageProps<"/">, "searchParams">) {
  const { q } = await searchParams;
  return <LineupBrowser key={typeof q === "string" ? q : ""} />;
}
