import { Request, Response } from "express";
import { randomUUID } from "crypto";
import { pool } from "../../config/db";
import { RiderLocationSchema } from "./rider.schema";

export const createRiderLocation = async (req: Request, res: Response) => {
    try {
        const validatedData = RiderLocationSchema.parse(req.body);
        
        const { assignmentId, latitude, longitude } = validatedData;

        const id = randomUUID();

        const sql = `
            INSERT INTO RIDER_LOCATION (
                id,
                assignmentId,
                latitude,
                longitude
            )
            VALUES (?, ?, ?, ?)
        `;

        await pool.query(sql, [
            id, 
            assignmentId, 
            latitude, 
            longitude
        ]);

        res.status(201).json({ 
            message: "Rider location created successfully",
            data: {
                id,
                assignmentId,
                latitude,
                longitude
            }
        });
    } catch (error) {
        console.error("Error creating rider location:", error);
        res.status(500).json({ message: "Internal server error" });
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