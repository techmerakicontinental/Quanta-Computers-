import { z } from "zod";

export function todayInIndia() {
  return new Date(Date.now() + 330 * 60000).toISOString().slice(0, 10);
}

const name = z.string().trim().min(1, "Enter a name.").max(50)
  .regex(/^\p{L}[\p{L}\p{M} .'’-]*$/u, "Use letters, spaces, periods, apostrophes or hyphens.");
export const mobile = z.string().trim().transform(v => v.replace(/[ ()-]/g, ""))
  .pipe(z.string().regex(/^(?:\+91)?[6-9]\d{9}$/, "Enter a 10-digit Indian mobile number."))
  .transform(v => v.slice(-10));

export const registration = z.object({
  firstName: name,
  lastName: name,
  email: z.string().trim().email("Enter a valid email address.").max(254).toLowerCase(),
  phone: mobile,
  dob: z.string().date("Select a valid date of birth.").refine(
    value => value >= "0001-01-01" && value < todayInIndia(), "Choose a date before today."
  ),
  password: z.string().min(8, "Use at least 8 characters.").max(128).regex(/\S/, "Use more than spaces."),
  confirmPassword: z.string().min(1, "Repeat your password.")
}).refine(v => v.password === v.confirmPassword, {
  path: ["confirmPassword"], message: "Passwords do not match."
});
