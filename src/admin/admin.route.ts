import { Router } from 'express';
import { getAdminParcelById, getAdminParcelByTrackingNumber } from './admin.controller';

const router = Router();

router.get('/:id', getAdminParcelById);
router.get('/tracking/:trackingNumber',getAdminParcelByTrackingNumber);

export default router;
