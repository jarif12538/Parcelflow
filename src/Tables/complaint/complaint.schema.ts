import { z } from "zod";

export const ComplaintSchema = z.object({
  parcelId: z.string().uuid(),
  submittedBy: z.string().uuid(),

  contactEmail: z.string().email().max(150),

  category: z.enum([
    "delay",
    "damage",
    "lost_parcel",
  ]),

  status: z.enum([
    "open",
    "resolved",
  ]).default("open"),
});

export type ComplaintInput = z.infer<typeof ComplaintSchema>;