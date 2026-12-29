import { z } from "zod";

export const guestCheckInSchema = z.object({
  name: z.string().trim().min(2, "Please enter your name").max(80),
  phone: z
    .string()
    .trim()
    .min(8, "Enter a valid contact number")
    .max(20)
    .regex(/^[+\d\s()-]{8,20}$/, "Enter a valid contact number"),
  birthday: z
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Select a valid date of birth")
    .refine((v) => {
      const d = new Date(`${v}T00:00:00Z`);
      return !Number.isNaN(d.getTime()) && d <= new Date();
    }, "Date of birth cannot be in the future")
    .optional()
    .or(z.literal("")),
  marketingOptIn: z.boolean().default(true),
  tableSessionToken: z.string().optional(),
});
export type GuestCheckInDto = z.infer<typeof guestCheckInSchema>;

export const guestPaymentIntentSchema = z.object({
  method: z.enum(["UPI", "CASH", "CARD"]),
  amount: z.coerce.number().positive(),
  reference: z.string().trim().max(100).optional(),
  guestSessionToken: z.string().optional(),
});
export type GuestPaymentIntentDto = z.infer<typeof guestPaymentIntentSchema>;

const stars = z.number().int().min(1).max(5);
export const guestTableFeedbackSchema = z.object({
  rating: stars,
  food: stars.optional(),
  service: stars.optional(),
  ambience: stars.optional(),
  comment: z.string().trim().max(1000).optional(),
  guestName: z.string().trim().max(80).optional(),
  guestPhone: z.string().trim().max(20).optional(),
  guestSessionToken: z.string().optional(),
});
export type GuestTableFeedbackDto = z.infer<typeof guestTableFeedbackSchema>;
