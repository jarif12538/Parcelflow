import { z } from "zod";

export const AuditLogSchema = z.object({
  actorId: z.string().uuid(),

  action: z.string().min(1).max(100),

  entityType: z.string().min(1).max(50),

  entityId: z.string().uuid(),

  metadata: z.record(z.string(), z.unknown()).optional(),
});

export type AuditLogInput = z.infer<typeof AuditLogSchema>;