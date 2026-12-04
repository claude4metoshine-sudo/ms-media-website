import { getStore } from "@netlify/blobs";

export default async (req, context) => {
  const data = await getStore("photos").get(context.params.id, { type: "arrayBuffer" });
  if (!data) return new Response("Not found", { status: 404 });
  return new Response(data, {
    headers: { "content-type": "image/jpeg", "cache-control": "public, max-age=31536000, immutable" }
  });
};

export const config = { path: "/api/img/:id" };
