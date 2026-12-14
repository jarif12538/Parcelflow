import {Router} from "express";
import {createParcel, getAllParcels, getParcelById, getParcelByTrackingNumber, quoteParcel} from "./parcel.controller";
import { requireAuthenticatedUser } from "../../admin/admin.middleware";

const parcelRouter = Router();

parcelRouter.post('/quote', requireAuthenticatedUser, quoteParcel);
parcelRouter.post('/', requireAuthenticatedUser, createParcel);
parcelRouter.get('/', getAllParcels);
parcelRouter.get('/tracking/:trackingNumber', getParcelByTrackingNumber);
parcelRouter.get('/:id', getParcelById);

export default parcelRouter;