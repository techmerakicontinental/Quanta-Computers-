"use client";

import { useState } from "react";
import { useFormStatus } from "react-dom";
import { registration, todayInIndia } from "@/lib/registration";
import { signUp } from "@/app/auth/actions";

const fields = [
  ["firstName","First name","text","given-name","Ananya"],
  ["lastName","Last name","text","family-name","Sharma"],
  ["email","Email address","email","email","you@example.com"],
  ["phone","Phone number","tel","tel","+91 98765 43210"],
  ["dob","Date of birth","date","bday","Select your date of birth"],
  ["password","Password","password","new-password","At least 8 characters"],
  ["confirmPassword","Confirm password","password","new-password","Repeat your password"]
] as const;

function Submit() {
  const {pending} = useFormStatus();
  return <button className="btn" disabled={pending}>{pending ? "Creating account…" : "Create account"}</button>;
}

export function RegisterForm({error,next}:{error?:string;next?:string}) {
  const [errors,setErrors] = useState<Record<string,string[] | undefined>>({});
  const [attempted,setAttempted] = useState(false);

  function validate(form: HTMLFormElement) {
    const result = registration.safeParse(Object.fromEntries(new FormData(form)));
    setErrors(result.success ? {} : result.error.flatten().fieldErrors);
    return result;
  }

  return <form action={signUp} className="registration" noValidate
    onChange={event => {if(attempted) validate(event.currentTarget)}}
    onSubmit={event => {
      setAttempted(true);
      const result = validate(event.currentTarget);
      if (!result.success) {
        event.preventDefault();
        const first = result.error.issues[0].path[0];
        event.currentTarget.querySelector<HTMLInputElement>('input[name="' + first + '"]')?.focus();
      }
    }}>
    <input type="hidden" name="next" value={next ?? ""}/>
    {fields.map(([key,label,type,autoComplete,placeholder]) =>
      <label key={key} className={key==="dob"?"full":undefined}>{label}
        <input type={type} name={key} autoComplete={autoComplete} placeholder={placeholder}
          max={key==="dob"?todayInIndia():undefined} required
          aria-invalid={!!errors[key]} aria-describedby={errors[key]?key+"-error":undefined}/>
        {errors[key] && <small id={key+"-error"} role="alert">{errors[key]?.[0]}</small>}
      </label>)}
    {error && !Object.keys(errors).length && <p className="full" role="alert">
      {error==="limited"?"Too many attempts. Please wait a few minutes.":error==="unavailable"||error==="setup"?"Account service temporarily unavailable.":"Could not create your account. Please check your details and try again."}
    </p>}
    <Submit/>
  </form>;
}
