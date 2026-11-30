import { Request, Response } from 'express';
import { pool } from '../../config/db';
import { randomUUID } from 'crypto';
import { RiderprofileSchema } from './rider.schema';

export const getRiderProfilebyId = async (req: Request, res: Response) => {
    try {

        const { userId } = req.params;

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

export const createRiderProfile = async (req: Request, res: Response) => {
    try {
        const validation = RiderprofileSchema.safeParse(req.body);

        if (!validation.success) {
            return res.status(400).json({ message: 'Validation failed', errors: validation.error });
        }

        const riderData = validation.data; 
        const riderCode = riderData.riderCode
            ?? `RDR-${randomUUID().slice(0, 8).toUpperCase()}`;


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
            riderData.userId,
            riderCode,
            riderData.approvalStatus,
            riderData.availability,
            riderData.serviceAreas,
            riderData.Nid_Number,
            riderData.VEHICLE_TYPE
        ]);

        return res.status(201).json({
            message: 'Rider profile created successfully',
            data: {
                userId: riderData.userId,
                riderCode,
                approvalStatus: riderData.approvalStatus,
                availability: riderData.availability,
                serviceAreas: riderData.serviceAreas,
                Nid_Number: riderData.Nid_Number,
                VEHICLE_TYPE: riderData.VEHICLE_TYPE
            }
        });

    } catch (error) {
        console.error('Error creating rider profile:', error);
        return res.status(500).json({ message: 'Internal server error' });
    }
};