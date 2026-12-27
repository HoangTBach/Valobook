import Access from "@/components/admin/Access";
import Editor from "@/components/admin/Editor";
export const metadata = { title: "Thêm lineup" };
export default function Page() {
  return (
    <Access create>
      <Editor />
    </Access>
  );
}
