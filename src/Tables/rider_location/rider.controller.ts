import { Request, Response } from "express";
import { RowDataPacket } from "mysql2/promise";
import { randomUUID } from "crypto";
import { pool } from "../../config/db.js";
import { RiderLocationSchema } from "./rider.schema.js";

export const createRiderLocation = async (req: Request, res: Response) => {
    const riderId: unknown = res.locals.riderUserId;
    if (typeof riderId !== 'string') {
        return res.status(401).json({ message: 'Approved rider session required' });
    }

    const validation = RiderLocationSchema.safeParse(req.body);
    if (!validation.success) {
        return res.status(400).json({
            message: 'Validation failed',
            errors: validation.error.flatten()
        });
    }

    const { assignmentId, latitude, longitude } = validation.data;
    const connection = await pool.getConnection();
    const id = randomUUID();

    try {
        await connection.beginTransaction();
        const [assignments] = await connection.query<RowDataPacket[]>(
            `SELECT pa.id
             FROM PARCEL_ASSIGNMENT pa
             JOIN PARCEL p ON p.id = pa.parcelId
             WHERE pa.id = ?
               AND pa.riderId = ?
               AND pa.acceptedAt IS NOT NULL
               AND pa.rejectedAt IS NULL
               AND pa.unassignedAt IS NULL
               AND p.currentStatus NOT IN ('Delivered', 'Cancelled', 'Failed')
             FOR UPDATE`,
            [assignmentId, riderId]
        );
        if (!assignments.length) {
            await connection.rollback();
            return res.status(403).json({ message: 'Active accepted rider assignment required' });
        }

        await connection.execute(
            `INSERT INTO RIDER_LOCATION (id, assignmentId, latitude, longitude)
             VALUES (?, ?, ?, ?)`,
            [id, assignmentId, latitude, longitude]
        );
        await connection.commit();
        return res.status(201).json({
            message: "Rider location created successfully",
            data: {
                id,
                assignmentId,
                latitude,
                longitude
            }
        });
    } catch (error) {
        await connection.rollback();
        console.error("Error creating rider location:", error);
        res.status(500).json({ message: "Internal server error" });
    } finally {
        connection.release();
    }
};


export const getRiderLocationById = async (req: Request, res: Response) => {
    try {
        const { id } = req.params;
        const sql = 
        `SELECT * 
        FROM RIDER_LOCATION 
        WHERE id = ?`;

        const [rows] = await pool.query(sql, [id]);
        
        if ((rows as any[]).length === 0) {
            return res.status(404).json({
                message: "Rider location not found" 
            });
        }
        return res.status(200).json({
            message: "Rider location fetched successfully",
            data: rows
        });
    } catch (error) {
        console.error("Error fetching rider location:", error);
        res.status(500).json({ message: "Internal server error" });
    }
};

export const getRiderLocationByAssignmentId = async (req: Request, res: Response) => {
    try {
        const { assignmentId } = req.params;
        const sql = 
        `SELECT * 
        FROM RIDER_LOCATION 
        WHERE assignmentId = ?
        ORDER BY recordedAt ASC`;

        const [rows] = await pool.query(sql, [assignmentId]);
        
        if ((rows as any[]).length === 0) {
            return res.status(404).json({
                message: "Rider location not found" 
            });
        }
        return res.status(200).json({
            message: "Rider location fetched successfully",
            data: rows
        });
    } catch (error) {
        console.error("Error fetching rider location:", error);
        res.status(500).json({ message: "Internal server error" });
    }
};