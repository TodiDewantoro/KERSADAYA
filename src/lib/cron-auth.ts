import { createHash, timingSafeEqual } from "node:crypto";

const sha = (s: string) => createHash("sha256").update(s).digest();
// "Authorization: Bearer $CRON_SECRET", compared in constant time. No secret set: always refused.
export function cronAllowed(req: Request) {
  const secret = process.env.CRON_SECRET;
  return !!secret && timingSafeEqual(sha(req.headers.get("authorization") ?? ""), sha(`Bearer ${secret}`));
}
