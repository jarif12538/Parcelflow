import { Router } from 'express';
import { createAddress,getAddressesByUserId } from './address.controller.js';
import { requireAuthenticatedUser } from '../../admin/admin.middleware.js';

const router = Router();

router.post('/', requireAuthenticatedUser, createAddress);
router.get('/:userId', requireAuthenticatedUser, getAddressesByUserId);

export default router;