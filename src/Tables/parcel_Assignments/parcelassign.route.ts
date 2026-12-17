import {Router} from "express";
import {
    acceptMyParcelAssignment,
    createParcelAssignment,
    getParcelAssignments,
    getParcelAssignmentById,
    getMyParcelAssignmentsController,
    rejectMyParcelAssignment,
    updateMyParcelAssignmentStatus
} from "./parcelassig.controller.js";
import { requireAdmin, requireApprovedRider } from "../../admin/admin.middleware.js";

const router = Router();

// Rider নিজের open assignment দেখতে এবং offer accept/reject করতে পারে।
router.get('/mine', requireApprovedRider, getMyParcelAssignmentsController);
router.post('/:id/accept', requireApprovedRider, acceptMyParcelAssignment);
router.post('/:id/reject', requireApprovedRider, rejectMyParcelAssignment);
// Accepted assignment-এর delivery progress rider-ই আপডেট করে।
router.patch('/:id/status', requireApprovedRider, updateMyParcelAssignmentStatus);

router.use(requireAdmin);
router.post('/', createParcelAssignment);
router.get('/', getParcelAssignments);
router.get('/:id', getParcelAssignmentById);

export default router;