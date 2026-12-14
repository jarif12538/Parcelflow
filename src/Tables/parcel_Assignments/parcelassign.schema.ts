import { z } from "zod";

export const parceassignlSchema = z.object({
    parcelId: z.string().uuid(),
    riderId: z.string().min(1).max(36)
});

export const rejectParcelAssignmentSchema = z.object({
    reason: z.string().trim().min(3).max(255)
});

export const riderParcelStatusSchema = z.object({
    status: z.enum(['Picked Up', 'In Transit', 'Out for Delivery', 'Delivered', 'Failed']),
    publicMessage: z.string().trim().min(1).max(255).optional(),
    internalNote: z.string().trim().min(1).max(500).optional()
});

export type ParcelAssign = z.infer<typeof parceassignlSchema>;