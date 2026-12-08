import {Router} from "express";
import {createParcel, getAllParcels, getParcelById, getParcelByTrackingNumber,} from "./parcel.controller";
import { requireAuthenticatedUser } from "../../admin/admin.middleware";

const parcelRouter = Router();

parcelRouter.post('/', requireAuthenticatedUser, createParcel);
parcelRouter.get('/', getAllParcels);
parcelRouter.get('/tracking/:trackingNumber', getParcelByTrackingNumber);
parcelRouter.get('/:id', getParcelById);

export default parcelRouter;