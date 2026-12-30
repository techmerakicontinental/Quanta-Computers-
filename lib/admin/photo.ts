import sharp from "sharp";
import ip from "ipaddr.js";
import { lookup } from "node:dns/promises";
import { get } from "node:https";
import { createHash } from "node:crypto";
export const hash = (value: string | Buffer) =>
  createHash("sha256").update(value).digest("hex");
export type Candidate = {
  url: string;
  source: string;
  title: string;
  width: number;
  height: number;
  digest: string;
  status: string;
  stored?: string;
};
export const clean = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
export function inferredModel(name: string) {
  return (
    name.match(
      /\b(?:i[3579]-\d{4,5}[KFTS]{0,2}|\d{4}X3D|RTX\s*\d{4}(?:\s*Ti)?(?:\s*SUPER)?|RX\s*\d{4}\s*XT[X]?)\b/i,
    )?.[0] || ""
  );
}
export function matches(brand: string, model: string, title: string) {
  return (
    !!clean(brand) &&
    new RegExp(
      "(^|[^a-z0-9])" +
        clean(brand).split("").join("[ ._-]*") +
        "($|[^a-z0-9])",
      "i",
    ).test(title) &&
    clean(model).length >= 4 &&
    new RegExp(
      "(^|[^a-z0-9])" +
        clean(model).split("").join("[ ._-]*") +
        "($|[^a-z0-9])",
      "i",
    ).test(title)
  );
}
export function safe(raw: string) {
  const url = new URL(raw);
  if (
    url.protocol !== "https:" ||
    url.port ||
    url.username ||
    url.password ||
    !/^([a-z0-9-]+\.)+[a-z]{2,}$/i.test(url.hostname) ||
    raw.length > 2048
  )
    throw Error("Expected a public HTTPS image link.");
  return url;
}
export async function photo(raw: string) {
  const url = safe(raw);
  const { address } = await lookup(url.hostname, { family: 4 });
  if (ip.parse(address).range() !== "unicast")
    throw Error("Private address blocked.");
  const bytes = await new Promise<Buffer>((resolve, reject) => {
    const req = get(
      url,
      {
        agent: false,
        headers: url.hostname === "resource.logitech.com"
          ? { "User-Agent": "QuantaProductImageManager/1.0", Accept: "image/webp,image/png,image/jpeg" }
          : undefined,
        family: 4,
        lookup: (_host, _opts, cb) => cb(null, address, 4),
        signal: AbortSignal.timeout(6500),
      },
      (res) => {
        if (res.statusCode !== 200) {
          res.destroy();
          reject(Error("Image unavailable. Use a direct image URL."));
          return;
        }
        const chunks: Buffer[] = [];
        let size = 0;
        res
          .on("error", reject)
          .on("data", (b: Buffer) => {
            size += b.length;
            if (size > 8 * 1024 * 1024)
              res.destroy(Error("Image exceeds 8 MB."));
            else chunks.push(b);
          })
          .on("end", () => resolve(Buffer.concat(chunks)));
      },
    );
    req.on("error", reject);
  });
  const img = sharp(bytes, { limitInputPixels: 25000000 });
  const { width, height, format, pages } = await img.metadata();
  if (!["png", "jpeg", "webp"].includes(format) || (pages && pages > 1))
    throw Error("Use a static JPEG, PNG or WebP.");
  if (Math.min(width, height) < 500)
    throw Error("Minimum resolution is 500 × 500.");
  const data = await img
    .rotate()
    .resize(1800, 1800, { fit: "inside", withoutEnlargement: true })
    .webp({ quality: 89 })
    .toBuffer();
  return { width, height, data, digest: hash(data) };
}
export async function upload(data: Buffer) {
  const {
    CLOUDINARY_CLOUD_NAME: cloud,
    CLOUDINARY_API_KEY: key,
    CLOUDINARY_API_SECRET: secret,
  } = process.env;
  if (!cloud || !key || !secret) throw Error("Cloudinary is not configured.");
  const timestamp = String(Math.floor(Date.now() / 1000)),
    folder = "quanta/products";
  const body = new FormData();
  body.set(
    "file",
    new Blob([new Uint8Array(data)], { type: "image/webp" }),
    "product.webp",
  );
  body.set("api_key", key);
  body.set("timestamp", timestamp);
  body.set("folder", folder);
  body.set(
    "signature",
    hash("folder=" + folder + "&timestamp=" + timestamp + secret),
  );
  const res = await fetch(
    "https://api.cloudinary.com/v1_1/" +
      encodeURIComponent(cloud) +
      "/image/upload",
    { method: "POST", body, signal: AbortSignal.timeout(15000) },
  );
  if (!res.ok)
    throw Error("Cloudinary upload failed. Check credentials and retry.");
  return safe((await res.json()).secure_url).href;
}
