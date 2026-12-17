import { Router } from 'express';
import * as c from "./admin.controller.js";

import { requireAdmin } from './admin.middleware.js';

const router = Router();

// এই router-এর সব route ব্যবহারের আগে লগইন ও admin role যাচাই হবে।
router.use(requireAdmin);

// Admin dashboard and parcel management routes
router.get("/dashboard",c.dashboard);
// Parcel management routes
router.get("/parcels",c.parcels);
// Parcel details route with kind validation
router.get("/parcels/lookup/:kind/:value",c.parcelDetails);
// Parcel details routes for specific identifiers
router.get("/parcels/tracking/:trackingNumber",c.parcelDetailsByTrackingNumber);
// Parcel details route for specific parcel ID
router.get("/parcels/:parcelId",c.parcelDetailsById);
// Rider assignment routes
router.get("/parcels/:parcelId/available-riders",c.availableRiders);
// Parcel assignment and unassignment routes
router.post("/parcels/:parcelId/assign",c.assign);
// Parcel unassignment route
router.patch("/parcels/:parcelId/unassign",c.unassign);
// Parcel cancellation route
router.patch("/parcels/:parcelId/status",c.cancelParcel);
// Parcel assignment listing route
router.get("/assignments",c.assignments);
// Rider management routes
router.get("/riders",c.riders);
// Rider approval route
router.patch("/riders/:riderId/approval",c.riderApproval);
// User management routes
router.get("/users",c.users);
// User status update route
router.patch("/users/:userId/status",c.userStatus);
// Complaint management routes
router.get("/complaints",c.complaints);
// Complaint status update route
router.patch("/complaints/:complaintId/status",c.complaintStatus);
// Notification listing route
router.get("/notifications",c.notifications);
// Audit logs route
router.get("/audit-logs",c.auditLogs);


export default router;
