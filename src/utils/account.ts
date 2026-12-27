export type Role = "super_admin" | "creator" | "guest";
export type Identity = {
  role: Role;
  name: string;
  avatar: string;
  roleLabel: string;
};
export function identityFor(data: unknown): Identity {
  const value =
    data && typeof data === "object" ? (data as Record<string, unknown>) : {};
  const role =
    value.role === "super_admin" || value.role === "creator"
      ? value.role
      : "guest";
  const roleLabel =
    role === "super_admin"
      ? "Quản trị viên"
      : role === "creator"
        ? "Cộng tác viên"
        : "Chưa cấp quyền";
  const key =
    typeof value.avatar === "string" && /^[a-z0-9-]{1,32}$/.test(value.avatar)
      ? value.avatar
      : "jett";
  return {
    role,
    roleLabel,
    name:
      role !== "guest" && typeof value.name === "string" && value.name.trim()
        ? value.name.trim().slice(0, 40)
        : "Tài khoản",
    avatar:
      key === "jett" ? "/images/jett.png" : "/images/agents/" + key + ".webp",
  };
}
export function validatePassword(password: string, confirm: string) {
  if (password.length < 8) return "Dùng ít nhất 8 ký tự cho mật khẩu mới.";
  if (password !== confirm) return "Hai mật khẩu chưa khớp.";
  return "";
}
export function authMessage(code?: string, status?: number) {
  if (status === 429)
    return "Bạn đã thử quá nhiều lần. Vui lòng chờ vài phút rồi thử lại.";
  if (status === 0 || (status && status >= 500))
    return "Chưa thể kết nối. Vui lòng thử lại sau.";
  if (code === "invalid_credentials" || code === "email_not_confirmed")
    return "Email hoặc mật khẩu chưa đúng. Vui lòng thử lại.";
  if (code === "same_password")
    return "Mật khẩu mới cần khác mật khẩu hiện tại.";
  if (code === "weak_password")
    return "Mật khẩu chưa đủ mạnh. Hãy dùng mật khẩu dài và khó đoán hơn.";
  if (code === "reauthentication_needed")
    return "Để đổi mật khẩu, hãy đăng nhập lại hoặc dùng liên kết đặt lại mật khẩu.";
  return "Chưa thể hoàn tất yêu cầu. Vui lòng thử lại sau.";
}
