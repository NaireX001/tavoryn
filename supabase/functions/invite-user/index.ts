// @ts-nocheck
// Generated from server/invite-user.ts by build-functions.mjs. Edit the source, not this file.
// server/_shared/core.ts
import { createClient } from "npm:@supabase/supabase-js@2";
var env = (k) => Deno.env.get(k) || "";
var secretKey = () => {
  if (env("SUPABASE_SERVICE_ROLE_KEY")) return env("SUPABASE_SERVICE_ROLE_KEY");
  try {
    const k = JSON.parse(env("SUPABASE_SECRET_KEYS") || "{}");
    return k.default || Object.values(k)[0] || "";
  } catch {
    return "";
  }
};
var admin = () => createClient(env("SUPABASE_URL"), secretKey(), { auth: { persistSession: false } });
var CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type", "Access-Control-Allow-Methods": "GET, POST, OPTIONS" };
var json = (data, status = 200) => new Response(JSON.stringify(data), { status, headers: { ...CORS, "Content-Type": "application/json" } });
var fail = (msg, status = 400) => json({ error: msg }, status);
async function caller(req) {
  const sb = admin();
  const jwt = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
  if (!jwt) return null;
  const { data } = await sb.auth.getUser(jwt);
  if (!data?.user) return null;
  const { data: p } = await sb.from("profiles").select("*").eq("id", data.user.id).single();
  return p && p.active ? p : null;
}
var appUrl = () => env("APP_URL") || "https://app.tavoryn.com";

// server/invite-user.ts
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  const me = await caller(req);
  if (!me || me.role !== "admin") return fail("Only admins can invite", 403);
  const { email, full_name = "", role = "member", title = "" } = await req.json().catch(() => ({}));
  if (!email || !["admin", "manager", "member"].includes(role)) return fail("Email and a valid role are required", 422);
  const sb = admin();
  const inv = await sb.auth.admin.inviteUserByEmail(email, { redirectTo: appUrl(), data: { full_name } });
  if (inv.error) return fail(inv.error.message);
  const id = inv.data.user.id;
  const p = await sb.from("profiles").upsert({ id, email, full_name, role, title, active: true });
  if (p.error) return fail(p.error.message);
  return json({ id });
});
