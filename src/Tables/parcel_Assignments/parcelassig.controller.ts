import { Request,Response } from "express";
import { pool } from "../../config/db";
import { randomUUID } from "crypto";
import { parceassignlSchema } from "./parcelassign.schema";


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
    try {
        const validation = parceassignlSchema.safeParse(req.body);

        if (!validation.success) {
             res.status(400).json({ message: 'Validation failed', errors: validation.error 
             
             });
             return;
        }

        const { parcelId, riderId, assignedBy, trackingConsentAt } = validation.data;

        const id = randomUUID(); // Generate a unique ID for the new parcel assignment
        
        const sql = `
            INSERT INTO PARCEL_ASSIGNMENT
            (
            id,
            parcelId, 
            riderId, 
            assignedBy,
            trackingConsentAt)
            VALUES (?, ?, ?, ?, ?)
        `;
        await pool.execute(
        sql, [
            id,
            parcelId,
            riderId,
            assignedBy ?? null,
            trackingConsentAt ?? null
        ]);
        res.status(201).json({ 
            message: 'Parcel assignment created successfully',
            data: {
                id,
                parcelId,
                riderId,
                assignedBy: assignedBy ?? null,
                trackingConsentAt: trackingConsentAt ?? null
            }
         });
    } catch (error) {
        console.error('Error creating parcel assignment:', error);
        res.status(500).json({
             message: 'Internal server error'
             });
    }
}