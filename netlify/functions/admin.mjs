import { getStore } from "@netlify/blobs";
import { isOwner } from "../lib/auth.mjs";

const CATEGORIES = ["communion", "festival", "wedding", "decoration"];
const json = (data, status = 200) => new Response(JSON.stringify(data), {
  status, headers: { "content-type": "application/json", "cache-control": "no-store" }
});
const safeId = (v) => /^[a-zA-Z0-9_-]{8,100}$/.test(v || "");

export default async (req) => {
  if (!isOwner(req)) return json({ error: "Not signed in" }, 401);

  const url = new URL(req.url);
  const meta = getStore("meta");
  const photos = getStore("photos");
  const videos = getStore("videos");
  const chunks = getStore("video-chunks");
  const index = (await meta.get("index", { type: "json" })) || [];

  if (req.method === "POST") {
    const action = url.searchParams.get("action");
    const category = url.searchParams.get("category");
    if (!CATEGORIES.includes(category)) return json({ error: "Pick an event type" }, 400);

    if (action === "video-chunk") {
      const uploadId = url.searchParams.get("uploadId");
      const part = Number(url.searchParams.get("part"));
      if (!safeId(uploadId) || !Number.isInteger(part) || part < 0 || part > 40) {
        return json({ error: "Invalid upload details" }, 400);
      }
      const body = await req.arrayBuffer();
      if (!body.byteLength || body.byteLength > 3.5 * 1024 * 1024) {
        return json({ error: "Upload part must be between 1 byte and 3.5 MB" }, 413);
      }
      await chunks.set(uploadId + "/" + part, body);
      return json({ ok: true, part });
    }

    if (action === "video-finish") {
      const uploadId = url.searchParams.get("uploadId");
      const count = Number(url.searchParams.get("count"));
      const size = Number(url.searchParams.get("size"));
      const contentType = url.searchParams.get("contentType");
      const caption = (url.searchParams.get("caption") || "").slice(0, 80);
      if (!safeId(uploadId) || !Number.isInteger(count) || count < 1 || count > 40 ||
          !Number.isInteger(size) || size < 1 || size > 50 * 1024 * 1024 ||
          !["video/mp4", "video/webm"].includes(contentType)) {
        return json({ error: "Invalid video details. Use MP4 or WebM up to 50 MB." }, 400);
      }
      const parts = [];
      let total = 0;
      for (let i = 0; i < count; i++) {
        const part = await chunks.get(uploadId + "/" + i, { type: "arrayBuffer" });
        if (!part) return json({ error: "A video part is missing. Please upload again." }, 400);
        parts.push(new Uint8Array(part));
        total += part.byteLength;
      }
      if (total !== size) return json({ error: "Video size check failed. Please upload again." }, 400);
      const merged = new Uint8Array(total);
      let offset = 0;
      for (const part of parts) { merged.set(part, offset); offset += part.byteLength; }
      const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
      await videos.set(id, merged, { metadata: { contentType } });
      for (let i = 0; i < count; i++) await chunks.delete(uploadId + "/" + i);
      index.unshift({ id, type: "video", category, caption, contentType, size, created: Date.now() });
      await meta.setJSON("index", index);
      return json({ ok: true, id });
    }

    if (action) return json({ error: "Unknown upload action" }, 400);
    const body = await req.arrayBuffer();
    const head = new Uint8Array(body.slice(0, 2));
    if (body.byteLength > 4.5 * 1024 * 1024) return json({ error: "Photo too large after compression" }, 413);
    if (head[0] !== 0xff || head[1] !== 0xd8) return json({ error: "Only JPEG photos" }, 400);
    const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    await photos.set(id, body);
    index.unshift({ id, type: "image", category, caption: (url.searchParams.get("caption") || "").slice(0, 80), created: Date.now() });
    await meta.setJSON("index", index);
    return json({ ok: true, id });
  }

  if (req.method === "PATCH") {
    let body = {};
    try { body = await req.json(); } catch {}
    const id = body.id;
    if (!safeId(id)) return json({ error: "Invalid media id" }, 400);
    const item = index.find((p) => p.id === id);
    if (!item) return json({ error: "Media not found" }, 404);
    const category = body.category;
    if (!CATEGORIES.includes(category)) return json({ error: "Pick a valid event type" }, 400);
    item.category = category;
    item.caption = String(body.caption || "").slice(0, 80);
    await meta.setJSON("index", index);
    return json({ ok: true, item });
  }

  if (req.method === "DELETE") {
    const id = url.searchParams.get("id");
    if (!safeId(id)) return json({ error: "Invalid media id" }, 400);
    const item = index.find((p) => p.id === id);
    if (!item) return json({ error: "Media not found" }, 404);
    if (item.type === "video") await videos.delete(id);
    else await photos.delete(id);
    await meta.setJSON("index", index.filter((p) => p.id !== id));
    return json({ ok: true });
  }

  return json({ error: "Not allowed" }, 405);
};

export const config = { path: "/api/admin" };
