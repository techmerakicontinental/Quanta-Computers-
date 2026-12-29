"use client";
import { useActionState, startTransition } from "react";
import { saveProfile } from "@/app/account/actions";

type Address = { line1: string; city: string; state: string; postalCode: string };

export function ProfileForm({ name, email, phone, address }: {
  name: string; email: string; phone: string; address: Address | null;
}) {
  const [message, action, pending] = useActionState(saveProfile, "");
  return <form onSubmit={event=>{event.preventDefault();const data=new FormData(event.currentTarget);startTransition(()=>action(data))}} className="filters profile-form">
    <label>Full name<input className="search" name="name" minLength={2} defaultValue={name} autoComplete="name" maxLength={100} required /></label>
    <label>Email (sign-in address)<input className="search" type="email" value={email} readOnly /></label>
    <label>Mobile number<input className="search" name="phone" type="tel" autoComplete="tel" placeholder="10-digit Indian mobile number" defaultValue={phone} required /></label>
    <h3>Default delivery address (optional)</h3>
    <label>Street address<input className="search" name="line1" minLength={5} maxLength={180} defaultValue={address?.line1} autoComplete="address-line1" placeholder="House number, street and locality" required={!!address}/></label>
    <label>City<input className="search" name="city" minLength={2} maxLength={100} defaultValue={address?.city} autoComplete="address-level2" /></label>
    <label>State<input className="search" name="state" minLength={2} maxLength={100} defaultValue={address?.state} autoComplete="address-level1" /></label>
    <label>PIN code<input className="search" name="postalCode" pattern="[1-9][0-9]{5}" defaultValue={address?.postalCode} autoComplete="postal-code" inputMode="numeric" maxLength={6}/></label>
    <button className="btn" disabled={pending}>{pending ? "Saving…" : "Save profile"}</button>
    <p role="status">{message}</p>
  </form>;
}
