"use client";
import { useActionState } from "react";
import { saveProfile } from "@/app/account/actions";

type Address = { line1: string; city: string; state: string; postalCode: string };

export function ProfileForm({ name, email, phone, address }: {
  name: string; email: string; phone: string; address: Address | null;
}) {
  const [message, action, pending] = useActionState(saveProfile, "");
  return <form action={action} className="filters profile-form">
    <label>Full name<input className="search" name="name" defaultValue={name} autoComplete="name" maxLength={100} required /></label>
    <label>Email (sign-in address)<input className="search" type="email" value={email} readOnly /></label>
    <label>Mobile number<input className="search" name="phone" type="tel" autoComplete="tel" placeholder="10-digit Indian mobile number" defaultValue={phone} required /></label>
    <h3>Default delivery address (optional)</h3>
    <label>Street address<input className="search" name="line1" defaultValue={address?.line1} autoComplete="address-line1" placeholder="House number, street and locality" required={!!address}/></label>
    <label>City<input className="search" name="city" defaultValue={address?.city} autoComplete="address-level2" /></label>
    <label>State<input className="search" name="state" defaultValue={address?.state} autoComplete="address-level1" /></label>
    <label>PIN code<input className="search" name="postalCode" defaultValue={address?.postalCode} autoComplete="postal-code" inputMode="numeric" maxLength={6}/></label>
    <button className="btn" disabled={pending}>{pending ? "Saving…" : "Save profile"}</button>
    <p role="status">{message}</p>
  </form>;
}
