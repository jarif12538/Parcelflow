import {Router} from "express";
import {createParcel, getAllParcels, getParcelById, getParcelByTrackingNumber,} from "./parcel.controller";

const parcelRouter = Router();

parcelRouter.post('/', createParcel);
parcelRouter.get('/', getAllParcels);
parcelRouter.get('/tracking/:trackingNumber', getParcelByTrackingNumber);
parcelRouter.get('/:id', getParcelById);

export default parcelRouter;