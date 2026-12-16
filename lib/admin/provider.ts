import "server-only";
import { z } from "zod";
export function paymentHeaders() {
  const key = process.env.RAZORPAY_KEY_ID,
    secret = process.env.RAZORPAY_KEY_SECRET;
  if (!key || !secret)
    throw new Error(
      "Razorpay is not configured. Add the server-side API credentials.",
    );
  return {
    Authorization: `Basic ${Buffer.from(`${key}:${secret}`).toString("base64")}`,
    "Content-Type": "application/json",
  };
}
export const providerPaymentSchema = z.object({
  id: z.string(),
  order_id: z.string(),
  amount: z.number(),
  currency: z.literal("INR"),
  status: z.string(),
  amount_refunded: z.number().default(0),
  created_at:z.number().optional(),
});
export async function fetchProviderPayment(id: string) {
  const r = await fetch(
    "https://api.razorpay.com/v1/payments/" + encodeURIComponent(id),
    { headers: paymentHeaders(), cache: "no-store" },
  );
  if (!r.ok) throw new Error("Unable to verify payment with Razorpay.");
  return providerPaymentSchema.parse(await r.json());
}
