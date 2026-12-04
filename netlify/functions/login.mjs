import { checkPassword, token, cookie } from "../lib/auth.mjs";

export default async (req) => {
  if (req.method === "DELETE") {
    return new Response("{}", { headers: { "set-cookie": cookie("", 0), "content-type": "application/json" } });
  }
  if (req.method !== "POST") return new Response("Not allowed", { status: 405 });
  let body = {};
  try { body = await req.json(); } catch {}
  if (!checkPassword(body.password)) {
    await new Promise((r) => setTimeout(r, 1500)); // slows down password guessing
    return new Response(JSON.stringify({ error: "Wrong password" }), { status: 401, headers: { "content-type": "application/json" } });
  }
  return new Response("{}", {
    headers: { "set-cookie": cookie(token(), 60 * 60 * 24 * 30), "content-type": "application/json" }
  });
};

export const config = { path: "/api/login" };
