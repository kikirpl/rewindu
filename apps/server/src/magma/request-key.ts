import { createHash } from "node:crypto";

export function requestKey(path: string, params: Record<string, string | number>): string {
  const urut = Object.keys(params)
    .sort()
    .map((k) => `${k}=${params[k]}`)
    .join("&");
  return createHash("sha256").update(`${path}?${urut}`).digest("hex");
}
