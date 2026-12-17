import { Request,Response } from "express";
import { pool } from "../../config/db.js";
import {
    acceptRiderAssignment,
    AdminServiceError,
    assignParcel,
    getMyRiderAssignments,
    rejectRiderAssignment,
    updateRiderParcelStatus
} from "../../admin/admin.service.js";
import {
    parceassignlSchema,
    rejectParcelAssignmentSchema,
    riderParcelStatusSchema
} from "./parcelassign.schema.js";


export const getParcelAssignments = async (req: Request, res: Response) => {
    try {
        const sql = `
            SELECT * FROM PARCEL_ASSIGNMENT
        `;
        const [rows] = await pool.query(sql);

        res.status(200).json({
            message: 'Parcel assignments retrieved successfully',
            data: rows
        });
    } catch (error) {
        console.error('Error fetching parcel assignments:', error);
        res.status(500).json({ message: 'Internal server error' });
    }
};

export const getParcelAssignmentById = async (req: Request, res: Response) => {
    try {
        const { id } = req.params;

        const sql = `
            SELECT * FROM PARCEL_ASSIGNMENT WHERE id = ?
        `;
        const [rows] = await pool.query(sql, [id]);

        if ((rows as any[]).length === 0) {
            return res.status(404).json({
                message: 'Parcel assignment not found'
            });
        }

        res.status(200).json({
            message: 'Parcel assignment retrieved successfully',
            data: rows
        });
    } catch (error) {
        console.error('Error fetching parcel assignment:', error);
        res.status(500).json({ message: 'Internal server error' });
    }
};

export const createParcelAssignment = async (req: Request, res: Response) => {
    const validation = parceassignlSchema.safeParse(req.body);
    if (!validation.success) {
        return res.status(400).json({
            message: 'Validation failed',
            errors: validation.error.flatten()
        });
    }

    const actorId: unknown = res.locals.adminUserId;
    if (typeof actorId !== 'string') {
        return res.status(401).json({ message: 'Admin session required' });
    }

    try {
        const data = await assignParcel(
            validation.data.parcelId,
            validation.data.riderId,
            actorId
        );
        return res.status(201).json({
            message: 'Parcel assignment created successfully',
            data
        });
    } catch (error) {
        if (error instanceof AdminServiceError) {
            return res.status(error.statusCode).json({ message: error.message });
        }
        console.error('Error creating parcel assignment:', error);
        return res.status(500).json({ message: 'Internal server error' });
    }
}

export const acceptMyParcelAssignment = async (req: Request, res: Response) => {
    const riderId: unknown = res.locals.riderUserId;
    if (typeof riderId !== 'string') {
        return res.status(401).json({ message: 'Approved rider session required' });
    }

    const assignmentId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
    try {
        const data = await acceptRiderAssignment(assignmentId, riderId);
        return res.status(200).json({ message: 'Parcel assignment accepted', data });
    } catch (error) {
        if (error instanceof AdminServiceError) {
            return res.status(error.statusCode).json({ message: error.message });
        }
        console.error('Accept parcel assignment error:', error);
        return res.status(500).json({ message: 'Internal server error' });
    }
};

export const getMyParcelAssignmentsController = async (_req: Request, res: Response) => {
    const riderId: unknown = res.locals.riderUserId;
    if (typeof riderId !== 'string') {
        return res.status(401).json({ message: 'Approved rider session required' });
    }

    try {
        const data = await getMyRiderAssignments(riderId);
        return res.status(200).json({ message: 'Rider assignments retrieved successfully', data });
    } catch (error) {
        console.error('Get rider assignments error:', error);
        return res.status(500).json({ message: 'Internal server error' });
    }
};

export const rejectMyParcelAssignment = async (req: Request, res: Response) => {
    const riderId: unknown = res.locals.riderUserId;
    if (typeof riderId !== 'string') {
        return res.status(401).json({ message: 'Approved rider session required' });
    }

    const validation = rejectParcelAssignmentSchema.safeParse(req.body);
    if (!validation.success) {
        return res.status(400).json({
            message: 'Validation failed',
            errors: validation.error.flatten()
        });
    }

    const assignmentId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
    try {
        const data = await rejectRiderAssignment(assignmentId, riderId, validation.data.reason);
        return res.status(200).json({ message: 'Parcel assignment rejected', data });
    } catch (error) {
        if (error instanceof AdminServiceError) {
            return res.status(error.statusCode).json({ message: error.message });
        }
        console.error('Reject parcel assignment error:', error);
        return res.status(500).json({ message: 'Internal server error' });
    }
};

export const updateMyParcelAssignmentStatus = async (req: Request, res: Response) => {
    const riderId: unknown = res.locals.riderUserId;
    if (typeof riderId !== 'string') {
        return res.status(401).json({ message: 'Approved rider session required' });
    }

    const validation = riderParcelStatusSchema.safeParse(req.body);
    if (!validation.success) {
        return res.status(400).json({
            message: 'Validation failed',
            errors: validation.error.flatten()
        });
    }

    const assignmentId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
    try {
        const data = await updateRiderParcelStatus(
            assignmentId,
            riderId,
            validation.data.status,
            validation.data.publicMessage,
            validation.data.internalNote
        );
        return res.status(200).json({ message: 'Parcel delivery status updated', data });
    } catch (error) {
        if (error instanceof AdminServiceError) {
            return res.status(error.statusCode).json({ message: error.message });
        }
        console.error('Update rider parcel status error:', error);
        return res.status(500).json({ message: 'Internal server error' });
    }
};