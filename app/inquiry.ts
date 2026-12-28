"use server";

import { prisma } from "@/lib/db";
import { inquiry } from "@/lib/inquiry";
import { revalidatePath } from "next/cache";

export async function sendInquiry(input: unknown) {
  const parsed = inquiry.safeParse(input);
  if (!parsed.success) return "Check your name, email, mobile number and selections.";
  const data = parsed.data;
  try {
    const saved = await prisma.$transaction(async tx => {
      const recent = await tx.pcInquiry.count({where:{
        phone:data.phone, createdAt:{gte:new Date(Date.now()-600000)}
      }});
      if (recent >= 3) return false;
      await tx.pcInquiry.create({data});
      return true;
    }, {isolationLevel:"Serializable"});
    if (!saved) return "Please wait 10 minutes before sending another inquiry.";
  } catch {
    return "Could not save your inquiry. Please try again.";
  }
  revalidatePath("/admin/inquiries");
  return null;
}
