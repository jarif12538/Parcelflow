import {Router} from "express";
import {
    createRiderProfile,
    getMyRiderProfile,
    getRiderProfilebyId,
    updateMyRiderAvailability
} from "./rider.controller";
import { requireApprovedRider, requireAuthenticatedUser } from "../../admin/admin.middleware";

const router = Router();

router.post("/", requireAuthenticatedUser, createRiderProfile);
router.get("/me", requireAuthenticatedUser, getMyRiderProfile);
router.patch("/me/availability", requireApprovedRider, updateMyRiderAvailability);
router.get("/:userId", requireAuthenticatedUser, getRiderProfilebyId);

export default router;