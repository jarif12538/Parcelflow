import { Router } from 'express';

import { createParcelevent, getAllParcelevents, getParceleventById, getParceleventByParcelId } from './parcelevent.controller.js';

const router = Router();

router.post('/', createParcelevent);
router.get('/', getAllParcelevents);
router.get('/:parcelId', getParceleventByParcelId);
router.get('/:id', getParceleventById);

export default router;
