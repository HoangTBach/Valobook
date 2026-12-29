import { supabase } from "./client";
import { FunctionsHttpError } from "@supabase/supabase-js";

export type ManagedUser = {
  id: string;
  role: "super_admin" | "creator";
  name: string;
  email: string;
  enabled: boolean;
  created: string;
  total: number;
};

export async function listUsers(): Promise<ManagedUser[]> {
  const { data, error } = await supabase().rpc("valobook_users", {
    operation: "list",
  });
  if (error || !Array.isArray(data))
    throw new Error("Chưa tải được danh sách người dùng.");
  return data;
}

export async function changeAccess(user: ManagedUser) {
  const { data, error } = await supabase().rpc("valobook_users", {
    operation: "status",
    target: user.id,
    enabled: !user.enabled,
  });
  if (error || data !== true)
    throw new Error("Chưa cập nhật được quyền truy cập.");
}

const messages: Record<string, string> = {
  exists: "Email này đã có tài khoản.",
  weak: "Mật khẩu chưa đủ mạnh. Hãy dùng mật khẩu khác.",
  invalid: "Kiểm tra lại tên, email và mật khẩu.",
  session: "Phiên làm việc đã hết hạn. Vui lòng đăng nhập lại.",
  forbidden: "Bạn không có quyền tạo tài khoản.",
  pending:
    "Tài khoản đã tạo nhưng chưa xác nhận được quyền. Hãy tải lại danh sách để kiểm tra.",
};

export async function createCreator(
  name: string,
  email: string,
  password: string,
) {
  const { data, error } = await supabase().functions.invoke(
    "valobook-create-user",
    { body: { name, email, password } },
  );
  if (!error && data?.code === "created") return;
  const info =
    error instanceof FunctionsHttpError
      ? await error.context.json().catch(() => null)
      : null;
  throw new Error(
    messages[info?.code] ||
      "Chưa tạo được tài khoản. Hãy kiểm tra lại thông tin và thử lại.",
  );
}
