import { z } from "zod";

const CLOTHING_SIZES = ["12M", "18M", "2T", "3T", "4T", "5T", "6", "7", "8", "10", "12", "14"] as const;
const SHOE_SIZES = ["4C", "5C", "6C", "7C", "8C", "9C", "10C", "11C", "12C", "13C", "1Y", "2Y", "3Y", "4Y", "5Y", "6Y"] as const;
const GENDERS = ["girl", "boy", "not specified"] as const;

export const childSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(1, "Enter a name.")
    .max(80, "That name is too long."),
  age: z
    .number({ invalid_type_error: "Enter an age." })
    .int("Age has to be a whole number.")
    .min(0, "Age can't be negative.")
    .max(21, "Growth Relay tracks kids up to 21."),
  gender: z.enum(GENDERS).optional(),
  clothingSize: z.enum(CLOTHING_SIZES, { errorMap: () => ({ message: "Pick a clothing size." }) }),
  shoeSize: z.enum(SHOE_SIZES).optional(),
  notes: z.string().trim().max(500, "Keep notes under 500 characters.").optional(),
});

export type ChildFormValues = z.infer<typeof childSchema>;

export const donationRequestSchema = z.object({
  childName: z
    .string()
    .trim()
    .min(1, "Enter who this request is for.")
    .max(80, "That name is too long."),
  neededItems: z
    .string()
    .trim()
    .min(1, "Describe what's needed.")
    .max(300, "Keep this under 300 characters."),
  clothingSize: z.enum(CLOTHING_SIZES, { errorMap: () => ({ message: "Pick a clothing size." }) }),
  shoeSize: z.enum(SHOE_SIZES).optional(),
  notes: z.string().trim().max(500, "Keep notes under 500 characters.").optional(),
});

export type DonationRequestFormValues = z.infer<typeof donationRequestSchema>;

export const contactSchema = z.object({
  name: z.string().trim().min(1, "Enter your name.").max(80, "That name is too long."),
  email: z.string().trim().email("Enter a valid email address."),
  message: z
    .string()
    .trim()
    .min(10, "Say a little more, at least 10 characters.")
    .max(1000, "Keep the message under 1000 characters."),
});

export type ContactFormValues = z.infer<typeof contactSchema>;

export function sanitizeText(value: string): string {
  return value.replace(/<[^>]*>/g, "").trim();
}
