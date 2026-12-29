import "server-only";

import { isTrustedHost } from "@/lib/guard";

// The only way KERSADAYA reads outside pages. A hacked partner page must not be able to send this server to another address
// (internal network, attacker's site), feed it an endless file, or hand it something that is not a page.
export class UnsafeSource extends Error {}
const TYPES = /^(text\/|application\/(json|xml|rss\+xml|ld\+json|geo\+json|xhtml\+xml))/i;
const MAX_BYTES = 8 * 1024 * 1024;
const MAX_REDIRECTS = 4;

function check(url: URL) {
  if (url.protocol !== "https:" || url.username || url.password || url.port || !isTrustedHost(url.hostname))
    throw new UnsafeSource(`alamat di luar daftar tepercaya: ${url.protocol}//${url.hostname}`);
}

export async function safeFetch(url: string, timeout = 10000): Promise<Response> {
  const signal = AbortSignal.timeout(timeout);
  let at = new URL(url);
  for (let hop = 0; ; hop++) {
    check(at);
    // GDACS stalls requests that carry Node's default User-Agent.
    const res = await fetch(at, { headers: { "User-Agent": "KERSADAYA-prototype/0.1" }, signal, cache: "no-store", redirect: "manual" });
    const next = res.status >= 300 && res.status < 400 ? res.headers.get("location") : null;
    if (next) {
      await res.body?.cancel();
      if (hop >= MAX_REDIRECTS) throw new UnsafeSource(`${at.hostname}: terlalu banyak pengalihan`);
      at = new URL(next, at);
      if (at.protocol === "http:" && isTrustedHost(at.hostname)) at.protocol = "https:";
      continue;
    }
    const type = res.headers.get("content-type") ?? "";
    if (res.ok && res.status !== 204 && type && !TYPES.test(type)) {
      await res.body?.cancel();
      throw new UnsafeSource(`${at.hostname}: jenis berkas tidak terduga (${type.slice(0, 60)})`);
    }
    if (!res.body || res.status === 204) return res;
    const chunks: Uint8Array[] = [];
    let size = 0;
    const reader = res.body.getReader();
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > MAX_BYTES) {
        await reader.cancel();
        throw new UnsafeSource(`${at.hostname}: halaman terlalu besar`);
      }
      chunks.push(value);
    }
    const headers = new Headers();
    for (const h of ["content-type", "x-wp-total"]) if (res.headers.has(h)) headers.set(h, res.headers.get(h)!);
    return new Response(Buffer.concat(chunks), { status: res.status, headers });
  }
}
