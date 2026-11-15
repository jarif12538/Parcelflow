import { Router } from 'express';
import { createAddress,getAddressesByUserId } from './address.controller';

const router = Router();

router.post('/', createAddress);
router.get('/:userId', getAddressesByUserId);

export default router;