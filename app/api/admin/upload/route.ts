import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { requireAdmin } from "@/lib/admin/auth";
export async function POST(request: Request) {
  await requireAdmin("products");
  const origin = request.headers.get("origin");
  if (origin && origin !== new URL(request.url).origin)
    return NextResponse.json({ error: "Invalid origin" }, { status: 403 });
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY,
    url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!key || !url)
    return NextResponse.json(
      {
        error:
          "Storage is not configured. Set the server service-role key and create the product-images public bucket.",
      },
      { status: 503 },
    );
  const form = await request.formData();
  const f = form.get("file");
  if (
    !(f instanceof File) ||
    f.size > 5 * 1024 * 1024 ||
    !["image/jpeg", "image/png", "image/webp"].includes(f.type)
  )
    return NextResponse.json(
      { error: "Upload JPEG, PNG or WebP under 5 MB." },
      { status: 400 },
    );
  const bytes = new Uint8Array(await f.arrayBuffer());
  const valid =
    (f.type === "image/png" && bytes[0] === 137 && bytes[1] === 80) ||
    (f.type === "image/jpeg" && bytes[0] === 255 && bytes[1] === 216) ||
    (f.type === "image/webp" &&
      String.fromCharCode(...bytes.slice(8, 12)) === "WEBP");
  if (!valid)
    return NextResponse.json(
      { error: "Image content does not match its type." },
      { status: 400 },
    );
  const client = createClient(url, key, { auth: { persistSession: false } });
  const path = `catalog/${crypto.randomUUID()}.${f.type.split("/")[1]}`;
  const { error } = await client.storage
    .from("product-images")
    .upload(path, bytes, { contentType: f.type, upsert: false });
  if (error)
    return NextResponse.json(
      { error: "Storage upload failed. Check bucket configuration." },
      { status: 502 },
    );
  return NextResponse.json({
    url: client.storage.from("product-images").getPublicUrl(path).data
      .publicUrl,
  });
}
