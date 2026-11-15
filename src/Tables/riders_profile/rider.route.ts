import {Router} from "express";
import { createRiderProfile,getRiderProfilebyId } from "./rider.controller";

const router = Router();

router.post("/", createRiderProfile);
router.get("/:userId", getRiderProfilebyId);

export default router;