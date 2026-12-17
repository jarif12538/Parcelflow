import { Router } from "express";
import { createNotification, getAllNotificationsById,getAllNotificationsByParcelId } from "./notification.controller.js";

const router = Router();

router.post("/", createNotification);
router.get("/parcel/:parcelId", getAllNotificationsByParcelId);
router.get("/:id", getAllNotificationsById);

export default router;