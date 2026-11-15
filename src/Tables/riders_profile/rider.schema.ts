import { z } from "zod";

export const RiderprofileSchema = z.object({
    userId: z.string().uuid('User ID must be a valid UUID'),
    riderCode: z.string().min(1).max(50).optional(),
    approvalStatus: z.enum(["approved", "pending", "rejected"]).default("pending"),
    availability: z.enum(["available", "unavailable"]).default("unavailable"),
    serviceAreas: z.string().min(1, "Service area is required"),
    Nid_Number: z.string().min(1, "NID number is required"),
    VEHICLE_TYPE: z.enum(["bike", "E-bike", "Cycle"]),
});
export type RiderProfile = z.infer<typeof RiderprofileSchema>;