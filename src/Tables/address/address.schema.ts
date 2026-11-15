import { z } from "zod";

export const addressSchema = z.object({
    userId: z.string().uuid('User ID must be a valid UUID'),
    contactName: z.string().min(1, { message: "Contract name is required" }),
    phone: z.string().min(1, { message: "Phone number is required" }),
    email: z.string().email().optional(),
    addressLine: z.string().min(1, { message: "Address line 1 is required" }),
    city: z.string().min(1, { message: "City is required" }),
});

export type AddressSchema = z.infer<typeof addressSchema>;