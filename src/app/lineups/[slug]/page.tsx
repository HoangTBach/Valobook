import { Suspense } from "react";
import LineupDetail from "@/components/lineups/LineupDetail";

export const metadata = { title: "Chi tiết lineup" };
export function generateStaticParams() {
  return [{ slug: "sova-ascent-a-site" }];
}
export default function Page() {
  return (
    <Suspense fallback={<p role="status">Đang tải…</p>}>
      <LineupDetail />
    </Suspense>
  );
}
