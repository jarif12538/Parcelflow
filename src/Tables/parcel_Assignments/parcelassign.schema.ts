import { z } from "zod";

export const parceassignlSchema = z.object({
    parcelId: z.string().uuid(),
    riderId: z.string().uuid(),
    assignedBy: z.string().uuid().optional(),
    trackingConsentAt:z.coerce.date().optional()
});

export type ParcelAssign = z.infer<typeof parceassignlSchema>;