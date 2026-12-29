const headers = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Cache-Control": "no-store",
};
function reply(code, status) {
  return Response.json({ code }, { headers, status });
}

// Không chuyển token của người gọi vào client tạo tài khoản.
export function createHandler(sessionClient, adminApi) {
  return async function handle(request) {
    if (request.method === "OPTIONS")
      return new Response(null, { headers, status: 204 });
    if (request.method !== "POST") return reply("method", 405);
    const auth = request.headers.get("Authorization") || "";
    if (!/^Bearer [^\s]+$/i.test(auth)) return reply("session", 401);
    try {
      const caller = sessionClient(auth);
      const session = await caller.auth.getUser(auth.slice(7));
      if (session.error || !session.data.user) return reply("session", 401);
      const check = await caller.rpc("is_lineup_admin");
      if (check.error || check.data !== true) return reply("forbidden", 403);
      const input = await request.json().catch(() => null);
      const name = typeof input?.name === "string" ? input.name.trim() : "";
      const email =
        typeof input?.email === "string"
          ? input.email.trim().toLowerCase()
          : "";
      const password = input?.password;
      if (
        !name ||
        name.length > 40 ||
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
        email.length > 254 ||
        typeof password !== "string" ||
        password.trim().length < 8 ||
        new TextEncoder().encode(password).length > 72
      )
        return reply("invalid", 400);
      const { data, error } = await adminApi().createUser({
        email,
        password,
        email_confirm: true,
        app_metadata: { valobook_provision: "creator" },
        user_metadata: { valobook_name: name },
      });
      if (error || !data?.user) {
        if (["email_exists", "user_already_exists"].includes(error?.code))
          return reply("exists", 409);
        if (error?.code === "weak_password") return reply("weak", 400);
        return reply("create_failed", 422);
      }
      // Lặp lại an toàn nếu mất kết nối sau khi ghi hồ sơ.
      for (let attempt = 0; attempt < 2; attempt++) {
        const result = await caller.rpc("valobook_users", {
          operation: "activate",
          target: data.user.id,
          display_name: name,
        });
        if (!result.error && result.data === true) return reply("created", 201);
      }
      return reply("pending", 503);
    } catch {
      return reply("unavailable", 503);
    }
  };
}
