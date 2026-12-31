import Link from "next/link";
import { SupportLinks } from "@/components/support-links";
import { customer } from "@/lib/customer";
import { getStoreSettings } from "@/lib/settings";
import { prisma } from "@/lib/db";
import { CheckoutForm } from "@/components/checkout-form";
import { redirect } from "next/navigation";

export const metadata = { title: "Checkout" };
export default async function Checkout() {
  const user = await customer();
  if (!user) redirect("/login?next=checkout");
  const { codEnabled } = await getStoreSettings();
  const onlineEnabled = Boolean(
    process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET,
  );
  const address = await prisma.address.findFirst({
    where: { userId: user.id, isDefault: true },
    select: {
      line1: true,
      line2: true,
      city: true,
      state: true,
      postalCode: true,
    },
  });
  return (
    <div className="shell">
      <div className="shophead">
        <nav className="qcTrail" aria-label="Checkout steps">
          <Link href="/cart">Shopping cart</Link> /{" "}
          <strong aria-current="step">Checkout</strong>
        </nav>
        <h1>Delivery & payment</h1>
        <p className="sub">
          Check your delivery details before placing your order.
        </p>
      </div>
      <CheckoutForm
        codEnabled={codEnabled}
        onlineEnabled={onlineEnabled}
        defaults={{
          ...address,
          name: user.name,
          phone: user.profile?.phone ?? null,
        }}
      />
      <SupportLinks />
    </div>
  );
}
