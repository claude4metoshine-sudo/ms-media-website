import { getStore } from "@netlify/blobs";

export default async () => {
  const index = (await getStore("meta").get("index", { type: "json" })) || [];
  return new Response(JSON.stringify(index), {
    headers: { "content-type": "application/json", "cache-control": "public, max-age=0, must-revalidate" }
  });
};

export const config = { path: "/api/gallery" };
