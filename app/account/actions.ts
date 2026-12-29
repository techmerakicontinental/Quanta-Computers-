"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requireCustomer } from "@/lib/customer";

export async function setFavorite(productId: string, add: boolean) {
  const user = await requireCustomer();
  z.string().min(1).max(150).parse(productId);
  z.boolean().parse(add);
  if (add) {
    const product = await prisma.product.findFirst({
      where: { id: productId, isPublished: true, category: { active: true } },
      select: { id: true },
    });
    if (!product) return false;
    const list = await prisma.wishlist.upsert({
      where: { userId: user.id }, create: { userId: user.id }, update: {},
    });
    const key = { wishlistId: list.id, productId };
    await prisma.wishlistItem.upsert({
      where: { wishlistId_productId: key }, create: key, update: {},
    });
  } else {
    await prisma.wishlistItem.deleteMany({ where: { wishlist: { userId: user.id }, productId } });
  }
  revalidatePath("/", "layout");
  return true;
}

const profile = z.object({
  name: z.string().trim().min(2).max(100),
  phone: z.string().trim().transform(v => v.replace(/[ ()-]/g, "")).pipe(z.string().regex(/^(?:\+91)?[6-9]\d{9}$/)).transform(v => v.slice(-10)),
  line1: z.string().trim().max(200),
  city: z.string().trim().max(100),
  state: z.string().trim().max(100),
  postalCode: z.string().trim().max(6),
});

export async function saveProfile(_: string, form: FormData) {
  const user = await requireCustomer();
  const parsed = profile.safeParse(Object.fromEntries(form));
  if (!parsed.success) return "Enter your full name and a valid Indian mobile number.";
  const { name, phone, ...address } = parsed.data;
  const shipping = Object.values(address).some(Boolean);
  if (shipping && (address.line1.length < 5 || address.line1.length > 180 || address.city.length < 2 || address.state.length < 2 || !/^[1-9]\d{5}$/.test(address.postalCode)))
    return "Enter a street address (5–180 characters), city and state (at least 2 characters each) and a six-digit PIN, or leave all address fields blank.";
  try {
    await prisma.$transaction(async tx => {
      await tx.user.update({
        where: { id: user.id, disabled: false },
        data: { name, profile: { upsert: { create: { phone }, update: { phone } } } },
      });
      if (shipping) {
        const current = await tx.address.findFirst({ where: { userId: user.id, isDefault: true } });
        const data = { ...address, recipient: name, phone };
        if (current) await tx.address.update({ where: { id: current.id }, data });
        else await tx.address.create({ data: { ...data, userId: user.id, isDefault: true } });
      }
    });
  } catch {
    return "Could not save your profile. Please try again.";
  }
  revalidatePath("/", "layout");
  return "Profile saved.";
}
