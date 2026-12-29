import { createClient } from "npm:@supabase/supabase-js@2.121.0";
import { createHandler } from "./handler.mjs";

const url = Deno.env.get("SUPABASE_URL");
const key =
  Deno.env.get("SUPABASE_ANON_KEY") ||
  JSON.parse(Deno.env.get("SUPABASE_PUBLISHABLE_KEYS") || "{}").default;
const secret =
  Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ||
  JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS") || "{}").default;
const auth = {
  persistSession: false,
  autoRefreshToken: false,
  detectSessionInUrl: false,
};
Deno.serve(
  createHandler(
    (authorization) =>
      createClient(url, key, {
        auth,
        global: { headers: { Authorization: authorization } },
      }),
    () => createClient(url, secret, { auth }).auth.admin,
  ),
);
