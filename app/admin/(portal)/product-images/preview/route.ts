import { requireAdmin } from "@/lib/admin/auth";
import { records } from "@/lib/admin/photo-record";
import { photo } from "@/lib/admin/photo";
export async function GET(req: Request) {
  await requireAdmin("products");
  const params = new URL(req.url).searchParams;
  const [p] = await records(params.get("id") || "");
  const candidate = p?.candidates.find(
    (c) => c.status === "Pending" && c.digest === params.get("digest"),
  );
  if (candidate && !p.stale) {
    try {
      const { data, digest } = await photo(candidate.url);
      if (digest === candidate.digest)
        return new Response(new Uint8Array(data), {
          headers: {
            "Content-Type": "image/webp",
            "Cache-Control": "private, max-age=300",
            "X-Content-Type-Options": "nosniff",
          },
        });
    } catch {}
  }
  return new Response("Image unavailable or changed.", { status: 404 });
}
