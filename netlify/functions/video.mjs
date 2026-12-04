import { getStore } from "@netlify/blobs";

export default async (req, context) => {
  if (req.method !== "GET" && req.method !== "HEAD") return new Response("Not allowed", { status: 405 });
  const id = context.params.id;
  if (!/^[a-zA-Z0-9_-]{8,100}$/.test(id || "")) return new Response("Not found", { status: 404 });

  const index = (await getStore("meta").get("index", { type: "json" })) || [];
  const item = index.find((entry) => entry.id === id && entry.type === "video");
  if (!item) return new Response("Not found", { status: 404 });

  const startHeader = req.headers.get("range");
  let start = 0;
  let end = Math.min(item.size - 1, 8 * 1024 * 1024 - 1);
  if (startHeader) {
    const match = /^bytes=(\d+)-(\d*)$/.exec(startHeader);
    if (!match) return new Response("Invalid range", { status: 416, headers: { "content-range": "bytes */" + item.size } });
    start = Number(match[1]);
    const requestedEnd = match[2] ? Number(match[2]) : item.size - 1;
    if (!Number.isSafeInteger(start) || !Number.isSafeInteger(requestedEnd) || start >= item.size || requestedEnd < start) {
      return new Response("Range not satisfiable", { status: 416, headers: { "content-range": "bytes */" + item.size } });
    }
    end = Math.min(requestedEnd, item.size - 1, start + 8 * 1024 * 1024 - 1);
  }

  const headers = {
    "content-type": item.contentType || "video/mp4",
    "accept-ranges": "bytes",
    "content-length": String(end - start + 1),
    "content-range": "bytes " + start + "-" + end + "/" + item.size,
    "cache-control": "public, max-age=31536000, immutable"
  };
  if (req.method === "HEAD") return new Response(null, { status: 206, headers });

  const data = await getStore("videos").get(id, { type: "arrayBuffer" });
  if (!data) return new Response("Not found", { status: 404 });
  const bytes = new Uint8Array(data, start, end - start + 1);
  const body = new ReadableStream({
    start(controller) { controller.enqueue(bytes); controller.close(); }
  });
  return new Response(body, { status: 206, headers });
};

export const config = { path: "/api/video/:id" };
