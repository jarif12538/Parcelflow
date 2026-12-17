import { Router } from "express";
import { createDeliveryOtp, getDeliveryOtpById ,getDeliveryOtpByParcelId } from "./delivaryotp.controller.js";

const router = Router();

router.post('/', createDeliveryOtp);
router.get('/parcel/:parcelId', getDeliveryOtpByParcelId);
router.get('/:id', getDeliveryOtpById);

export default router;