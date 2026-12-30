import { prisma } from "@/lib/db";
import { inferredModel, hash, type Candidate } from "./photo";
export async function records(id?: string) {
  const products = await prisma.product.findMany({
    where: { id },
    select: {
      id: true,
      name: true,
      sku: true,
      brand: { select: { name: true } },
      category: { select: { name: true } },
      specifications: {
        select: { key: true, value: true },
        orderBy: { key: "asc" },
      },
      images: { orderBy: { position: "asc" }, select: { id: true, url: true } },
      discovery: true,
    },
    orderBy: { name: "asc" },
  });
  return products.map(
    ({ brand, category, specifications, discovery: d, ...p }) => {
      const model =
        specifications.find((x) =>
          /^(model( number| no)?|mpn|part number)$/i.test(x.key),
        )?.value ||
        p.sku ||
        inferredModel(p.name) ||
        "";
      const query = [
        brand.name,
        p.name,
        category.name,
        model,
        p.sku,
        ...specifications
          .filter((x) =>
            /^(color|colour|capacity|variant|size|edition)$/i.test(x.key),
          )
          .map((x) => x.value),
      ]
        .filter(Boolean)
        .join(" ")
        .slice(0, 300);
      const fingerprint = hash(query + JSON.stringify(specifications));
      return {
        ...p,
        revision: d?.updated.getTime() || 0,
        model,
        brand: brand.name,
        category: category.name,
        query,
        fingerprint,
        version: hash(JSON.stringify([p, d?.updated, fingerprint])),
        state: d?.state || "Ready",
        message: d?.message || "",
        candidates: (d?.candidates || []) as Candidate[],
        searched: d?.searched?.getTime() || 0,
        stale: !!d && d.fingerprint !== fingerprint,
      };
    },
  );
}
export type Row = Awaited<ReturnType<typeof records>>[number];
