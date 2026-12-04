import { getStore } from "@netlify/blobs";
import { isOwner } from "../lib/auth.mjs";

const CATEGORIES = ["communion", "festival", "wedding", "decoration"];
const json = (data, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { "content-type": "application/json", "cache-control": "no-store" } });

export default async (req) => {
  if (!isOwner(req)) return json({ error: "Not signed in" }, 401);

  const url = new URL(req.url);
  const meta = getStore("meta");
  const photos = getStore("photos");
  const index = (await meta.get("index", { type: "json" })) || [];

  if (req.method === "POST") {
    const category = url.searchParams.get("category");
    if (!CATEGORIES.includes(category)) return json({ error: "Pick an event type" }, 400);
    const body = await req.arrayBuffer();
    const head = new Uint8Array(body.slice(0, 2));
    if (body.byteLength > 5.5 * 1024 * 1024) return json({ error: "Photo too large" }, 413);
    if (head[0] !== 0xff || head[1] !== 0xd8) return json({ error: "Only JPEG photos" }, 400);
    const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    await photos.set(id, body);
    index.unshift({ id, category, caption: (url.searchParams.get("caption") || "").slice(0, 80), created: Date.now() });
    await meta.setJSON("index", index);
    return json({ ok: true, id });
  }

  if (req.method === "DELETE") {
    const id = url.searchParams.get("id");
    await photos.delete(id);
    await meta.setJSON("index", index.filter((p) => p.id !== id));
    return json({ ok: true });
  }

  return json({ error: "Not allowed" }, 405);
};

export const config = { path: "/api/admin" };
