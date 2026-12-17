import {Router} from "express";
import { createComplaint, getComplaints, getComplaintById, getComplaintsByParcelId } from "./complaint.controller.js";

const router = Router();

router.post("/", createComplaint);
router.get("/", getComplaints);
router.get("/parcel/:parcelId", getComplaintsByParcelId);
router.get("/:id", getComplaintById);

export default router;