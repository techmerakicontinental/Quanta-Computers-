import { requireAdmin } from "@/lib/admin/auth";
import { records } from "@/lib/admin/photo-record";
import Manager from "./manager";
export const maxDuration = 60;
export default async function Page() {
  await requireAdmin("products");
  return (
    <Manager
      initial={await records()}
      search={!!process.env.BRAVE_SEARCH_API_KEY}
      storage={
        !!(
          process.env.CLOUDINARY_CLOUD_NAME &&
          process.env.CLOUDINARY_API_SECRET &&
          process.env.CLOUDINARY_API_KEY
        )
      }
    />
  );
}
