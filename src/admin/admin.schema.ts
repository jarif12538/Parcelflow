import { z } from "zod";

export const listSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  search: z.string().trim().max(150).optional(),
  status: z.string().trim().max(40).optional()
});
export const assignSchema = z.object({ riderId: z.string().min(1).max(36) });
export const reasonSchema = z.object({ reason: z.string().trim().min(3).max(255) });
export const approvalSchema = z.object({
  approvalStatus: z.enum(["approved", "rejected", "pending"])
});
export const accountSchema = z.object({
  accountStatus: z.enum(["active", "suspended", "blocked"])
});
export const complaintSchema = z.object({
  status: z.enum(["open", "resolved", "rejected"])
});
export const parcelStatusSchema = z.object({
  status: z.literal("Cancelled"),
  internalNote: z.string().trim().min(1).max(500)
});
export type ListQuery = z.infer<typeof listSchema>;
