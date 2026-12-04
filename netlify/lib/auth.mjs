import { createHmac, createHash, timingSafeEqual } from "node:crypto";

const secret = () => Netlify.env.get("ADMIN_PASSWORD") || "";
const same = (a, b) =>
  timingSafeEqual(createHash("sha256").update(a).digest(), createHash("sha256").update(b).digest());

export const token = () => createHmac("sha256", secret()).update("msm-owner-v1").digest("hex");
export const checkPassword = (p) => secret().length >= 8 && same(String(p || ""), secret());
export const isOwner = (req) => {
  if (secret().length < 8) return false;
  const m = (req.headers.get("cookie") || "").match(/(?:^|;\s*)msm=([a-f0-9]+)/);
  return !!m && same(m[1], token());
};
export const cookie = (v, age) =>
  `msm=${v}; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=${age}`;
