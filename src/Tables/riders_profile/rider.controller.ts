import { Request, Response } from 'express';
import { pool } from '../../config/db.js';
import { randomUUID } from 'crypto';
import { AdminServiceError, updateRiderAvailability } from '../../admin/admin.service.js';
import { RiderApplicationSchema, RiderAvailabilitySchema } from './rider.schema.js';

export const getRiderProfilebyId = async (req: Request, res: Response) => {
    try {
        const { userId } = req.params;
        const authenticatedUserId: unknown = res.locals.authenticatedUserId;
        if (typeof authenticatedUserId !== 'string' || authenticatedUserId !== userId) {
            return res.status(403).json({ message: 'You can only view your own rider profile' });
        }

        const sql = `
            SELECT
                rp.userId,
                rp.riderCode,
                rp.approvalStatus,
                rp.availability,
                rp.serviceAreas,
                rp.Nid_Number,
                rp.VEHICLE_TYPE,
                u.name,
                u.email
            FROM RIDER_PROFILE rp
            JOIN \`USER\` u ON rp.userId = u.id
            WHERE rp.userId = ?
            `;
        const [rows] = await pool.query(sql, [userId]);

        if ((rows as any[]).length === 0) {
            return res.status(404).json({
                message: 'Rider profile not found'
            });
        }

        res.status(200).json({
            message: 'Rider profile retrieved successfully',
            data: rows
        });

    } catch (error) {
        console.error('Error fetching rider profiles:', error);
        return res.status(500).json({ message: 'Internal server error' });
    }
};

export const getMyRiderProfile = async (req: Request, res: Response) => {
    const userId: unknown = res.locals.authenticatedUserId;
    if (typeof userId !== 'string') {
        return res.status(401).json({ message: 'Authentication required' });
    }
    const role: unknown = res.locals.authenticatedUserRole;
    if (String(role).toLowerCase() === 'admin') {
        return res.status(403).json({ message: 'Admin accounts cannot create rider applications' });
    }

    req.params.userId = userId;
    return getRiderProfilebyId(req, res);
};

export const createRiderProfile = async (req: Request, res: Response) => {
    try {
        const validation = RiderApplicationSchema.safeParse(req.body);

        if (!validation.success) {
            return res.status(400).json({
                message: 'Validation failed',
                errors: validation.error.flatten()
            });
        }

        const userId: unknown = res.locals.authenticatedUserId;
        if (typeof userId !== 'string') {
            return res.status(401).json({ message: 'Authentication required' });
        }
        if (String(res.locals.authenticatedUserRole ?? '').toLowerCase() === 'admin') {
            return res.status(403).json({ message: 'Admin accounts cannot create rider applications' });
        }

        const riderData = validation.data;
        const riderCode = `RDR-${randomUUID().slice(0, 8).toUpperCase()}`;

        const sql = `
            INSERT INTO RIDER_PROFILE (
            userId,
            riderCode,
            approvalStatus,
            availability,
            serviceAreas,
            Nid_Number,
            VEHICLE_TYPE)
            VALUES(?, ?, ?, ?, ?, ?, ?)`;

        await pool.execute(sql, [
            userId,
            riderCode,
            'pending',
            'unavailable',
            riderData.serviceAreas,
            riderData.Nid_Number,
            riderData.VEHICLE_TYPE
        ]);

        return res.status(201).json({
            message: 'Rider profile created successfully',
            data: {
                userId,
                riderCode,
                approvalStatus: 'pending',
                availability: 'unavailable',
                serviceAreas: riderData.serviceAreas,
                VEHICLE_TYPE: riderData.VEHICLE_TYPE
            }
        });

    } catch (error) {
        if (
            typeof error === 'object' &&
            error !== null &&
            'code' in error &&
            error.code === 'ER_DUP_ENTRY'
        ) {
            return res.status(409).json({ message: 'Rider profile already exists' });
        }
        console.error('Error creating rider profile:', error);
        return res.status(500).json({ message: 'Internal server error' });
    }
};

export const updateMyRiderAvailability = async (req: Request, res: Response) => {
    const userId: unknown = res.locals.riderUserId;
    if (typeof userId !== 'string') {
        return res.status(401).json({ message: 'Approved rider session required' });
    }
    const validation = RiderAvailabilitySchema.safeParse(req.body);
    if (!validation.success) {
        return res.status(400).json({
            message: 'Validation failed',
            errors: validation.error.flatten()
        });
    }

    try {
        const data = await updateRiderAvailability(userId, validation.data.availability);
        return res.status(200).json({ message: 'Rider availability updated successfully', data });
    } catch (error) {
        if (error instanceof AdminServiceError) {
            return res.status(error.statusCode).json({ message: error.message });
        }
        console.error('Update rider availability error:', error);
        return res.status(500).json({ message: 'Internal server error' });
    }
};