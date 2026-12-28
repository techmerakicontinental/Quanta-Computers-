"use server";
import { z } from "zod";
import { customer } from "@/lib/customer";
import { prisma } from "@/lib/db";
import { revalidatePath } from "next/cache";

export async function submitReview(form: FormData) {
  const parsed = z.object({
    productId:z.string().min(1).max(128),
    rating:z.coerce.number().int().min(1).max(5),
    body:z.string().trim().min(1).max(1500)
  }).safeParse(Object.fromEntries(form));
  if (!parsed.success) return "Choose a product, rating and write a review.";
  const user = await customer();
  if (!user) return "Please sign in again to review a product.";
  const {productId} = parsed.data;
  const product = await prisma.product.findFirst({
    where:{id:productId,isPublished:true,category:{active:true}}, select:{id:true}
  });
  if (!product) return "That product is unavailable.";
  const result = await prisma.review.createMany({
    data:[{...parsed.data,userId:user.id,approved:false}],skipDuplicates:true
  });
  if (!result.count) return "You already submitted a review for this product.";
  revalidatePath("/admin/reviews");
  return null;
}
