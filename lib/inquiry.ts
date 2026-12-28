import { z } from "zod";
import { mobile } from "./registration";

export const purposes = ["Gaming & Streaming","Content Creation","Engineering & Software Development","Trading & Office Productivity","AI Workstations","Servers"] as const;
export const budgets = ["Under ₹50,000","₹50,000 – ₹99,999","₹1,00,000 – ₹1,49,999","₹1,50,000 and above","Custom budget"] as const;
export const timings = ["Right now","In a few days","In a month","After a month"] as const;
export const statuses = ["New","Contacted","Closed"] as const;
export const inquiryEmail = z.string().trim().email().max(254).toLowerCase();
export const inquiry = z.object({
  purpose:z.enum(purposes), budget:z.enum(budgets), timing:z.enum(timings),
  amount:z.string(), phone:mobile, email:inquiryEmail,
  name:z.string().trim().min(1).max(100).regex(/\p{L}/u)
}).refine(v=>v.budget!==budgets[4] || /^[1-9]\d{0,8}$/.test(v.amount))
.transform(({amount,budget,...fields})=>({...fields,budget:budget===budgets[4]?"₹"+Number(amount).toLocaleString("en-IN"):budget}));
