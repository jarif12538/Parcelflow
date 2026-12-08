import { z } from "zod";

export const RiderApplicationSchema = z.object({
    serviceAreas: z.string().min(1, "Service area is required"),
    Nid_Number: z.string().min(1, "NID number is required"),
    VEHICLE_TYPE: z.enum(["bike", "E-bike", "Cycle"]),
});

export const RiderAvailabilitySchema = z.object({
    availability: z.enum(["available", "unavailable"]),
});

export type RiderApplication = z.infer<typeof RiderApplicationSchema>;