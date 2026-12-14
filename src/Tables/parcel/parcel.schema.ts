import { z } from 'zod';

export const ParcelSchema = z.object({
    senderId: z.string().trim().uuid('Sender ID must be a valid UUID'),
    pickupAddressId: z.string().trim().uuid('Pickup Address ID must be a valid UUID').min(1, 'Pickup Address ID is required'),
    recipientAddressId: z.string().trim().uuid('Recipient Address ID must be a valid UUID').min(1, 'Recipient Address ID is required'),
    weightKg: z.number().positive('Weight must be a positive number'),
    expectedDeliveryAt: z.coerce.date().optional()
});
export const UserParcelSchema = ParcelSchema.omit({ senderId: true });

export const ParcelQuoteSchema = UserParcelSchema.omit({ expectedDeliveryAt: true });

export type ParcelInput = z.infer<typeof ParcelSchema>;
export type UserParcelInput = z.infer<typeof UserParcelSchema>;
export type ParcelQuoteInput = z.infer<typeof ParcelQuoteSchema>;