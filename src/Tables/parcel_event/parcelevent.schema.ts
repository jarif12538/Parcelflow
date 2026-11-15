import { z } from "zod";

export const parceventSchema = z.object({
    parcelId: z.string().uuid(),
    actorId: z.string().uuid(),
    eventType: z.string().min(1).max(50),
    previousStatus: z.string().min(1).max(50).optional(),
    newStatus: z.string().min(1).max(50).optional(),
    publicMessage: z.string().min(1).max(500).optional(),
    internalNote: z.string().min(1).max(500).optional(),
});

export type ParcelEvent = z.infer<typeof parceventSchema>;
