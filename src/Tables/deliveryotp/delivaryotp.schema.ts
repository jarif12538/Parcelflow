import { z } from "zod";

export const DeliveryOtpSchema = z.object({
    parcelId: z.string().uuid(),
    assignmentId: z.string().uuid(),
    otpHash: z.string().min(1).max(255),
    expiresAt: z.coerce.date()
});

export type DeliveryOtpInput = z.infer<typeof DeliveryOtpSchema>;