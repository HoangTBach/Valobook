import Access from "@/components/admin/Access";
import Management from "@/components/admin/Management";
export const metadata = { title: "Quản lý lineup" };
export default function Page() {
  return (
    <Access create>
      <Management />
    </Access>
  );
}
