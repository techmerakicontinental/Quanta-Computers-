"use server";
import { records, type Row } from "@/lib/admin/photo-record";
import {
  matches,
  safe,
  photo,
  upload,
  type Candidate,
} from "@/lib/admin/photo";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/admin/auth";
import { z } from "zod";
import { revalidatePath } from "next/cache";
const input = z.object({
  id: z.string().max(100),
  version: z.string(),
  op: z.enum([
    "find",
    "again",
    "manual",
    "reject",
    "none",
    "approve",
    "primary",
    "delete",
  ]),
  target: z.string().optional(),
  digest: z.string().optional(),
  url: z.string().max(2048).optional(),
  source: z.string().max(2048).optional(),
  rights: z.string().trim().max(300).optional(),
  verified: z.boolean().optional(),
});
async function discover(p: Row) {
  const key = process.env.BRAVE_SEARCH_API_KEY;
  if (!key) throw Error("Configure Brave Image Search or add a direct image.");
  if (!p.model) throw Error("No model or SKU. Add a verified direct image.");
  const res = await fetch(
    "https://api.search.brave.com/res/v1/images/search?country=IN&safesearch=strict&count=20&q=" +
      encodeURIComponent(p.query),
    {
      headers: { "X-Subscription-Token": key, Accept: "application/json" },
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    },
  );
  if (!res.ok)
    throw Error("Search failed (" + res.status + "). Check quota and retry.");
  const hits: { url: string; title: string; properties: { url: string } }[] =
    (await res.json()).results || [];
  const seen = new Set(p.candidates.map((c) => c.url));
  const found: Candidate[] = [];
  for (const hit of hits.slice(0, 20)) {
    try {
      const url = safe(hit.properties.url).href,
        source = safe(hit.url).href;
      if (
        p.images.some((i) => i.url === url) ||
        seen.has(url) ||
        !matches(p.brand, p.model, hit.title) ||
        (
          p.name.match(
            /\b(?:white|black|silver|pink|\d+GB|\d+TB|super|ti)\b/gi,
          ) || []
        ).some((v) => !new RegExp("\\b" + v + "\\b", "i").test(hit.title))
      )
        continue;
      seen.add(url);
      if (seen.size - p.candidates.length > 5) break;
      const { width, height, digest } = await photo(url);
      if (![...p.candidates, ...found].some((c) => c.digest === digest))
        found.push({
          url,
          source,
          title: hit.title.slice(0, 240),
          width,
          height,
          digest,
          status: "Pending",
        });
    } catch {
      continue;
    }
  }
  return found.sort((a, b) => b.width * b.height - a.width * a.height);
}
export async function change(raw: z.infer<typeof input>) {
  const actor = await requireAdmin("products");
  const a = input.parse(raw);
  try {
    const [p] = await records(a.id);
    if (!p) return { error: "Product no longer exists." };
    if (a.version !== p.version)
      return { error: "Product changed. Review the latest details.", row: p };
    const productId = p.id,
      op = a.op,
      search = op === "find" || op === "again";
    if (
      search &&
      !p.stale &&
      Date.now() - p.searched <
        (op === "find" && p.state !== "Failed" ? 86400000 : 30000)
    )
      return {
        row: p,
        error: "Using cached results. Wait 30 seconds before searching again.",
      };
    if (search) {
      const allowed = await prisma.$transaction(async (tx) => {
        await tx.$executeRaw`SELECT pg_advisory_xact_lock(972862)`;
        if (
          await tx.imageDiscovery.findFirst({
            where: { searched: { gt: new Date(Date.now() - 1100) } },
          })
        )
          return false;
        const data = { searched: new Date() };
        const existing = await tx.imageDiscovery.findUnique({
          where: { productId },
        });
        if (
          (existing?.updated.getTime() || 0) !== p.revision ||
          (existing?.searched &&
            Date.now() - existing.searched.getTime() < 30000)
        )
          return false;
        p.revision = (
          await tx.imageDiscovery.upsert({
            where: { productId },
            create: { productId, ...data },
            update: data,
          })
        ).updated.getTime();
        return true;
      });
      if (!allowed) return { error: "Search rate limit. Retry shortly." };
    }
    let state = p.state,
      message = "";
    const candidates = p.candidates;
    if (p.stale) {
      if (!search && op !== "manual" && op !== "delete" && op !== "primary")
        return { error: "Product details changed. Search again." };
      for (const item of candidates)
        if (item.status === "Pending") item.status = "Expired";
    }
    const c = candidates.find(
      (x) => x.digest === a.digest && x.status === "Pending",
    );
    const target = p.images.find((i) => i.id === a.target);
    if (a.target && !target)
      return { error: "Gallery changed. Refresh the page." };
    if (search) {
      try {
        const found = await discover({
          ...p,
          candidates: candidates.filter((x) => x.status !== "Expired"),
        });
        candidates.push(...found);
        state = "Ready";
        message = found.length
          ? found.length + " new matches"
          : "No new exact, usable images found.";
        if (!found.length) state = "Failed";
      } catch (e) {
        state = "Failed";
        message = e instanceof Error ? e.message : "Search unavailable.";
      }
    } else if (op === "manual") {
      const url = safe(a.url || "").href,
        source = safe(a.source || "").href;
      const { width, height, digest } = await photo(url);
      if (
        candidates.some(
          (x) =>
            x.digest === digest && ["Pending", "Approved"].includes(x.status),
        ) ||
        p.images.some((i) => i.url === url)
      )
        return { error: "Duplicate image." };
      candidates.push({
        url,
        source,
        width,
        height,
        digest,
        title: "Manual submission — verify exact variant",
        status: "Pending",
      });
    } else if (op === "none" || op === "reject") {
      for (const item of candidates)
        if (item.status === "Pending" && (op === "none" || item === c))
          item.status = "Rejected";
      state = "No suitable image";
    } else if (op === "approve") {
      if (!c || !a.verified || !a.rights || a.rights.length < 5)
        return {
          error: "Confirm the exact variant and document publication rights.",
        };
      const { data, digest } = await photo(c.url);
      if (digest !== c.digest)
        return { error: "Source changed. Reject and resubmit." };
      if (p.images.some((x) => x.url === c.url))
        return { error: "Already in gallery." };
      c.stored = await upload(data);
      c.status = "Approved";
      state = "Approved";
    } else if (!target) return { error: "Choose a gallery image." };
    if (target && (op === "approve" || op === "delete"))
      for (const x of candidates)
        if (x.stored === target.url) x.status = "Removed";
    if (candidates.some((x) => x.status === "Pending")) state = "Pending";
    else if (op === "delete" || op === "primary")
      state = candidates.some((x) => x.status === "Approved")
        ? "Approved"
        : "Ready";
    const save = { state, message, candidates, fingerprint: p.fingerprint };
    await prisma.$transaction(
      async (tx) => {
        {
          const current = await tx.imageDiscovery.findUnique({
            where: { productId },
          });
          if ((current?.updated.getTime() || 0) !== p.revision)
            throw Error("Concurrent update. Refresh.");
        }
        const images = await tx.productImage.findMany({
          where: { productId },
          orderBy: { position: "asc" },
        });
        if (
          JSON.stringify(images.map((i) => i.id)) !==
          JSON.stringify(p.images.map((i) => i.id))
        )
          throw Error("Gallery changed. Refresh.");
        if (op === "approve" && c?.stored) {
          const data = { url: c.stored, alt: p.name };
          if (target)
            await tx.productImage.update({ where: { id: target.id }, data });
          else
            await tx.productImage.create({
              data: {
                ...data,
                productId,
                position: (images.at(-1)?.position ?? -1) + 1,
              },
            });
        }
        if (op === "delete" && target)
          await tx.productImage.delete({ where: { id: target.id } });
        if (op === "primary" && target)
          await tx.productImage.update({
            where: { id: target.id },
            data: { position: images[0].position - 1 },
          });
        await tx.imageDiscovery.upsert({
          where: { productId },
          create: { productId, ...save },
          update: save,
        });
        await tx.adminActivity.create({
          data: {
            actorId: actor.id,
            actorEmail: actor.email,
            action: "image." + op,
            recordId: productId,
            details: {
              source: c?.source || "",
              url: c?.stored || "",
              previous: target?.url || "",
              rights: a.rights || "",
              state,
            },
          },
        });
      },
      { isolationLevel: "Serializable" },
    );
    if (["approve", "primary", "delete"].includes(op))
      revalidatePath("/", "layout");
    return { row: (await records(productId))[0] };
  } catch (e) {
    return {
      error:
        e instanceof Error && e.message.length < 150
          ? e.message
          : "Image operation failed. Refresh and retry.",
    };
  }
}
