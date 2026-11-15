import { Router } from 'express';
import { createRiderLocation, getRiderLocationById, getRiderLocationByAssignmentId } from './rider.controller';

const router = Router();
router.post('/', createRiderLocation);
router.get('/assignment/:assignmentId', getRiderLocationByAssignmentId);
router.get('/:id', getRiderLocationById);

export default router;
