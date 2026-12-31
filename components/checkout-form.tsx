"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Script from "next/script";
import { createCheckout, verifyRazorpayPayment } from "@/app/checkout/actions";
import { money } from "@/lib/catalog";
import { useCart } from "@/store/cart";

declare global {
  interface Window {
    Razorpay?: new (options: {
      key: string;
      amount: number;
      currency: string;
      name: string;
      description: string;
      order_id: string;
      handler: (response: {
        razorpay_order_id: string;
        razorpay_payment_id: string;
        razorpay_signature: string;
      }) => void;
      modal: { ondismiss: () => void };
      prefill: { name: string; contact: string };
      theme: { color: string };
    }) => { open: () => void };
  }
}

export function CheckoutForm({
  defaults,
  codEnabled,
  onlineEnabled,
}: {
  codEnabled: boolean;
  onlineEnabled: boolean;
  defaults: Record<string, string | null>;
}) {
  const paymentsAvailable = codEnabled || onlineEnabled;
  const router = useRouter();
  const items = useCart((s) => s.items);
  const clear = useCart((s) => s.clear);
  const [error, setError] = useState("");
  const [savedId, setSavedId] = useState("");
  const [busy, setBusy] = useState(false);
  const subtotal = items.reduce(
    (sum, item) => sum + item.product.price * item.quantity,
    0,
  );

  async function submit(form: FormData) {
    setError("");
    setBusy(true);
    try {
      const result = await createCheckout({
        items: items.map(({ product, quantity }) => ({
          productId: product.id,
          quantity,
        })),
        name: form.get("name"),
        phone: form.get("phone"),
        line1: form.get("line1"),
        line2: form.get("line2"),
        city: form.get("city"),
        state: form.get("state"),
        postalCode: form.get("postalCode"),
        method: form.get("method"),
        coupon: form.get("coupon"),
      });
      if ("error" in result) {
        setError(result.error ?? "Checkout failed.");
        setBusy(false);
        return;
      }
      setSavedId(result.orderId);
      if (result.method === "COD") {
        clear();
        router.replace(`/account/orders/${result.orderId}`);
        return;
      }
      if (!window.Razorpay || !result.keyId || !result.providerOrderId) {
        setError(
          "Payment checkout could not be loaded. Your payment has not been confirmed.",
        );
        setBusy(false);
        return;
      }
      const checkout = new window.Razorpay({
        key: result.keyId,
        amount: result.amount,
        currency: "INR",
        name: "Quanta Computures",
        description: "PC hardware order",
        order_id: result.providerOrderId,
        handler: async (response) => {
          try {
            const verified = await verifyRazorpayPayment({
              orderId: result.orderId,
              providerOrderId: response.razorpay_order_id,
              paymentId: response.razorpay_payment_id,
              signature: response.razorpay_signature,
            });
            if ("error" in verified) {
              setError(verified.error ?? "Payment verification failed.");
              setBusy(false);
              return;
            }
            clear();
            router.replace(`/account/orders/${result.orderId}`);
          } catch {
            setError(
              "Payment status is unknown. Check your order before retrying.",
            );
            setBusy(false);
          }
        },
        modal: {
          ondismiss: () => {
            setError(
              "Payment window closed. Check the saved order before ordering again.",
            );
            setBusy(false);
          },
        },
        prefill: {
          name: String(form.get("name") ?? ""),
          contact: String(form.get("phone") ?? ""),
        },
        theme: { color: "#284cde" },
      });
      checkout.open();
    } catch {
      setError(
        "We could not confirm checkout. Check My orders before trying again.",
      );
      setBusy(false);
    }
  }

  return (
    <>
      {onlineEnabled && (
        <Script
          src="https://checkout.razorpay.com/v1/checkout.js"
          strategy="afterInteractive"
        />
      )}
      <form
        className="builder customer-checkout"
        onSubmit={(event) => {
          event.preventDefault();
          if (!savedId && !busy && paymentsAvailable && items.length)
            void submit(new FormData(event.currentTarget));
        }}
      >
        <div className="partlist">
          <section className="filters">
            <h2>Shipping details</h2>
            <label>
              Recipient name
              <input
                className="search"
                name="name"
                defaultValue={defaults.name ?? ""}
                autoComplete="name"
                minLength={2}
                maxLength={120}
                required
              />
            </label>
            <label>
              Mobile number
              <input
                className="search"
                name="phone"
                defaultValue={defaults.phone ?? ""}
                type="tel"
                inputMode="numeric"
                pattern="[6-9][0-9]{9}"
                autoComplete="tel"
                required
              />
            </label>
            <label>
              Address line 1
              <input
                className="search"
                name="line1"
                defaultValue={defaults.line1 ?? ""}
                autoComplete="address-line1"
                minLength={5}
                maxLength={180}
                required
              />
            </label>
            <label>
              Address line 2 (optional)
              <input
                className="search"
                name="line2"
                defaultValue={defaults.line2 ?? ""}
                autoComplete="address-line2"
                maxLength={180}
              />
            </label>
            <div className="grid" style={{ gridTemplateColumns: "1fr 1fr" }}>
              <label>
                City
                <input
                  className="search"
                  name="city"
                  minLength={2}
                  maxLength={100}
                  defaultValue={defaults.city ?? ""}
                  autoComplete="address-level2"
                  required
                />
              </label>
              <label>
                State
                <input
                  className="search"
                  name="state"
                  minLength={2}
                  maxLength={100}
                  defaultValue={defaults.state ?? ""}
                  autoComplete="address-level1"
                  required
                />
              </label>
            </div>
            <label>
              PIN code
              <input
                className="search"
                name="postalCode"
                defaultValue={defaults.postalCode ?? ""}
                inputMode="numeric"
                pattern="[1-9][0-9]{5}"
                maxLength={6}
                autoComplete="postal-code"
                required
              />
            </label>
          </section>
          <section className="filters">
            <h2>Payment method</h2>
            {onlineEnabled && (
              <label>
                <input
                  type="radio"
                  name="method"
                  value="RAZORPAY"
                  defaultChecked
                />{" "}
                Pay online with Razorpay
              </label>
            )}
            {codEnabled && (
              <label>
                <input
                  type="radio"
                  name="method"
                  value="COD"
                  defaultChecked={!onlineEnabled}
                />{" "}
                Cash on delivery
              </label>
            )}
            {!paymentsAvailable && (
              <p role="status">
                Payment options are temporarily unavailable. Please contact the
                store before ordering.
              </p>
            )}
          </section>
        </div>
        <aside className="summary">
          <h3>Order summary</h3>
          <label className="spec">
            Coupon code
            <input
              name="coupon"
              className="search"
              maxLength={40}
              placeholder="Optional coupon"
            />
          </label>
          {items.map((item) => (
            <div className="sumrow" key={item.product.id}>
              <span>
                {item.product.name} × {item.quantity}
              </span>
              <strong>{money(item.product.price * item.quantity)}</strong>
            </div>
          ))}
          <div className="sumrow">
            <span>Subtotal estimate</span>
            <strong>{money(subtotal)}</strong>
          </div>
          <p className="spec">
            Shipping and final prices are recalculated from the database before
            order creation.
          </p>
          {error && (
            <p role="alert" className="spec" style={{ color: "#a12c32" }}>
              {error}
            </p>
          )}
          {savedId ? (
            <Link className="btn" href={"/account/orders/" + savedId}>
              View saved order →
            </Link>
          ) : (
            <button
              className="btn"
              type="submit"
              disabled={busy || !items.length || !paymentsAvailable}
              style={{
                width: "100%",
                justifyContent: "center",
                marginTop: 15,
                opacity: busy || !items.length || !paymentsAvailable ? 0.55 : 1,
              }}
            >
              {busy ? "Processing…" : "Place order"}
            </button>
          )}
          {!savedId && error && (
            <Link href="/account/orders">Check My orders</Link>
          )}
          {!items.length && <p className="spec">Your cart is empty.</p>}
        </aside>
      </form>
    </>
  );
}
