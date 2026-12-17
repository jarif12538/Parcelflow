import { Request,Response } from "express";
import { pool } from "../../config/db.js";
import { randomUUID } from "crypto";
import { parceventSchema } from "./parcelevent.schema.js";


export const getAllParcelevents = async (req: Request, res: Response) => {
    try {
        const sql = 'SELECT * FROM PARCEL_EVENT';
        const [rows] = await pool.query(sql);
        res.status(200).json({ 
            message: 'Parcel events retrieved successfully', 
            data: rows });
    } catch (error) {
        console.error('Error fetching parcel events:', error);
        res.status(500).json({ 
            message: 'Internal server error' 
        });
    }
};

export const getParceleventById = async (req: Request, res: Response) => {
    try {
        const { id } = req.params;
        const sql = 'SELECT * FROM PARCEL_EVENT WHERE id = ?';
        const [rows] = await pool.query(sql, [id]);

        if ((rows as any[]).length === 0) {
            return res.status(404).json({ 
                message: 'Parcel event not found' 
            });
        }

        res.status(200).json({ 
            message: 'Parcel event retrieved successfully', 
            data: rows 
        });
    } catch (error) {
        console.error('Error fetching parcel event:', error);
        res.status(500).json({ 
            message: 'Internal server error' 
        });
    }
};

export const getParceleventByParcelId = async (req: Request, res: Response) => {
    try {
        const { parcelId } = req.params;

        const sql = `
            SELECT *
            FROM PARCEL_EVENT
            WHERE parcelId = ?
            ORDER BY createdAt ASC
        `;

        const [rows] = await pool.query(sql, [parcelId]);

        res.status(200).json({
            message: "Parcel tracking history retrieved successfully",
            data: rows
        });
    } catch (error) {
        console.error("Get parcel tracking history error:", error);

        res.status(500).json({
            message: "Internal server error"
        });
    }
};

export const createParcelevent = async (req: Request, res: Response) => {
    try {

        const validation = parceventSchema.safeParse(req.body);
        if (!validation.success) {
             res.status(400).json({ message: 'Validation failed', errors: validation.error 
             });
             return;
        }

        const {
            parcelId,
            actorId,
            eventType,
            previousStatus,
            newStatus,
            publicMessage,
            internalNote
        } = validation.data;

        const id = randomUUID(); // Generate a unique ID for the new parcel assignment

        // Insert the new parcel assignment into the database
        const sql = `
            INSERT INTO PARCEL_EVENT (
                id,
                parcelId,
                actorId,
                eventType,
                previousStatus,
                newStatus,
                publicMessage,
                internalNote
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        `;

        await pool.query(sql, [
            id,
            parcelId,
            actorId,
            eventType,
            previousStatus,
            newStatus,
            publicMessage,
            internalNote
        ]);

        res.status(201).json({ message: 'Parcel assignment created successfully',
            data: {
                id,
                parcelId,
                actorId,
                eventType,
                previousStatus: previousStatus ?? null,
                newStatus: newStatus ?? null,
                publicMessage: publicMessage ?? null,
                internalNote: internalNote ?? null
            }
        });
    } catch (error) {
        console.error('Error creating parcel assignment:', error);
        res.status(500).json({ message: 'Internal server error' });
    }
}