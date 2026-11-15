import { Router } from "express";
import { createAuditLog, getAuditLogs, getAuditLogById, getAuditLogsByActorId,  } from "./audit.controller";

const router = Router();

router.post("/", createAuditLog);
router.get("/", getAuditLogs);
router.get("/actor/:actorId", getAuditLogsByActorId);
router.get("/:id", getAuditLogById);

export default router;