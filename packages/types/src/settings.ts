import { z } from "zod";
import { SIDEBAR_STYLES, THEME_COLOR_PRESETS, THEME_MODES, hexColorSchema } from "./theme";

export const restaurantSettingsSchema = z.object({
  name: z.string().min(1).optional(),
  legalName: z.string().optional(),
  currency: z.string().optional(),
  timezone: z.string().optional(),
  loyaltyPointValue: z.coerce.number().min(0).optional(),
  loyaltyEarnPerCurrency: z.coerce.number().int().positive().optional(),
  themeMode: z.enum(THEME_MODES).optional(),
  themeColor: z.enum(THEME_COLOR_PRESETS).optional(),
  themeCustomColor: z.union([hexColorSchema, z.literal(""), z.null()]).optional(),
  themeSidebarStyle: z.enum(SIDEBAR_STYLES).optional(),
});
export type RestaurantSettingsDto = z.infer<typeof restaurantSettingsSchema>;

export const branchSettingsSchema = z.object({
  name: z.string().min(1).optional(),
  address: z.string().optional(),
  phone: z.string().optional(),
  gstNumber: z.string().optional(),
  // "" clears the field; branches without one simply omit the QR or link.
  upiVpa: z
    .string()
    .trim()
    .regex(/^$|^[\w.-]{2,}@[A-Za-z][\w.-]+$/, "Enter a UPI ID like name@bank")
    .optional(),
  googleReviewUrl: z
    .string()
    .trim()
    .refine((v) => v === "" || /^https:\/\/\S+$/.test(v), "Paste the full https:// link")
    .optional(),
  receiptFooter: z.string().trim().max(160).optional(),
});
export type BranchSettingsDto = z.infer<typeof branchSettingsSchema>;
