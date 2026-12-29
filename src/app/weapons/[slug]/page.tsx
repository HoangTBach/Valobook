import { Suspense } from "react";
import WeaponDetail from "@/components/weapons/WeaponDetail";
export const metadata = { title: "Thông số vũ khí" };
export function generateStaticParams() {
  return [{ slug: "phantom" }];
}
export default function Page() {
  return (
    <Suspense fallback={<p role="status">Đang tải…</p>}>
      <WeaponDetail />
    </Suspense>
  );
}
