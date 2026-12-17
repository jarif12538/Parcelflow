import { Router } from 'express';
import { createRiderLocation, getRiderLocationById, getRiderLocationByAssignmentId } from './rider.controller.js';
import { requireAdmin, requireApprovedRider } from '../../admin/admin.middleware.js';

const router = Router();
router.post('/', requireApprovedRider, createRiderLocation);
router.get('/assignment/:assignmentId', requireAdmin, getRiderLocationByAssignmentId);
router.get('/:id', requireAdmin, getRiderLocationById);

export default router;
