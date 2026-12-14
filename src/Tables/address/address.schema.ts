import { z } from "zod";

export const addressSchema = z.object({
    contactName: z.string().trim().min(1, { message: "Contact name is required" }),
    phone: z.string().trim().min(1, { message: "Phone number is required" }),
    email: z.string().trim().email().optional().or(z.literal('')),
    addressLine: z.string().trim().min(1, { message: "Address line 1 is required" }),
    city: z.string().trim().min(1, { message: "City is required" }),
});

export type AddressSchema = z.infer<typeof addressSchema>;