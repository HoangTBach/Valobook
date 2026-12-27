import { maps } from "@/constants/maps";
export function generateStaticParams() {
  return maps.map(({ slug }) => ({ slug }));
}
import { Suspense } from "react";
import MapLookup from "@/components/maps/MapLookup";

export const metadata = { title: "Tra cứu theo vị trí" };
export default function Page() {
  return (
    <Suspense fallback={<p role="status">Đang tải bản đồ…</p>}>
      <MapLookup />
    </Suspense>
  );
}
