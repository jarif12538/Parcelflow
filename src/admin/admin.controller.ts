import { NextFunction, Request, Response } from "express";
import { ZodError } from "zod";
import * as s from "./admin.service.js";
import {
  accountSchema,
  approvalSchema,
  assignSchema,
  complaintSchema,
  listSchema,
  parcelStatusSchema,
  reasonSchema
} from "./admin.schema.js";

const adminId = (res: Response) => {
  const id: unknown = res.locals.adminUserId;
  if (typeof id !== "string") throw new s.AdminError("Admin session missing", 401);
  return id;
};

const param = (req: Request, key: string) => {
  const value = req.params[key];
  if (typeof value !== "string" || !value) throw new s.AdminError(`Invalid ${key}`, 400);
  return value;
};

const wrap = (fn: (req: Request, res: Response) => Promise<unknown>) =>
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const result = await fn(req, res);
      if (res.headersSent) return;
      if (result && typeof result === "object" && "pagination" in result && "data" in result) {
        res.json({ success: true, ...result });
      } else {
        res.json({ success: true, data: result });
      }
    } catch (error) {
      if (error instanceof s.AdminError) {
        res.status(error.statusCode).json({ success: false, message: error.message });
      } else if (error instanceof ZodError) {
        res.status(400).json({ success: false, message: "Invalid request", errors: error.flatten() });
      } else {
        next(error);
      }
    }
  };

const q = (req: Request) => listSchema.parse(req.query);

export const dashboard = wrap(async () => s.dashboard());

export const parcels = wrap(async req => s.listParcels(q(req)));

export const parcelDetails = wrap(async (req, res) => {
  const kind = param(req, "kind");
  if (kind !== "id" && kind !== "trackingNumber") {
    throw new s.AdminError("kind must be id or trackingNumber", 400);
  }
  const data = await s.parcelDetails(kind, param(req, "value"));
  if (!data) throw new s.AdminError("Parcel not found", 404);
  return data;
});

export const parcelDetailsById = wrap(async req => {
  const data = await s.parcelDetails("id", param(req, "parcelId"));
  if (!data) throw new s.AdminError("Parcel not found", 404);
  return data;
});

export const parcelDetailsByTrackingNumber = wrap(async req => {
  const data = await s.parcelDetails("trackingNumber", param(req, "trackingNumber"));
  if (!data) throw new s.AdminError("Parcel not found", 404);
  return data;
});

export const availableRiders = wrap(async req => s.availableRiders(q(req)));

export const assign = wrap(async (req, res) =>
  s.assignParcel(param(req, "parcelId"), assignSchema.parse(req.body).riderId, adminId(res)));

export const unassign = wrap(async (req, res) =>
  s.unassignParcel(param(req, "parcelId"), reasonSchema.parse(req.body).reason, adminId(res)));

export const cancelParcel = wrap(async (req, res) => {
  const body = parcelStatusSchema.parse(req.body);
  return s.cancelParcel(param(req, "parcelId"), body.internalNote, adminId(res));
});

export const assignments = wrap(async req => s.listAssignments(q(req)));

export const riders = wrap(async req => s.listRiders(q(req)));

export const riderApproval = wrap(async (req, res) =>
  s.setRiderApproval(param(req, "riderId"), approvalSchema.parse(req.body).approvalStatus, adminId(res)));

export const users = wrap(async req => s.listUsers(q(req)));

export const userStatus = wrap(async (req, res) =>
  s.setUserStatus(param(req, "userId"), accountSchema.parse(req.body).accountStatus, adminId(res)));

export const complaints = wrap(async req => s.listComplaints(q(req)));

export const complaintStatus = wrap(async (req, res) =>
  s.setComplaintStatus(param(req, "complaintId"), complaintSchema.parse(req.body).status, adminId(res)));

export const notifications = wrap(async req => s.listNotifications(q(req)));

export const auditLogs = wrap(async req => s.listAuditLogs(q(req)));
