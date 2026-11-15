import { z } from "zod";

export const notificationSchema = z.object({
    parcelId: z.string().uuid(),
    recipientEmail: z.string().email().max(255),
    eventType: z.string().max(50),
    status: z.enum(['pending', 'sent', 'failed']).default('pending'),
});

export type Notification = z.infer<typeof notificationSchema>;