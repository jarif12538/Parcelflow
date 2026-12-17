import { Request, Response } from "express";
import { randomUUID } from "crypto";
import { pool } from "../../config/db.js";
import { notificationSchema } from "./notification.schema.js";


export const createNotification = async (req: Request, res: Response) => {
    try {
        const validation = notificationSchema.safeParse(req.body);

        if(!validation.success) {
            return res.status(400).json({ message: "Invalid input", 
                error: validation.error });
        }

        const {
            parcelId, 
            recipientEmail, 
            eventType, 
            status
        } = validation.data;

        const id = randomUUID();

        const sql=
            `INSERT INTO NOTIFICATION (
            id, 
            parcelId,
            recipientEmail,
            eventType, 
            status)
            VALUES(?, ?, ?, ?, ?)`
        ;
            
        await pool.query(sql, [
            id, 
            parcelId, 
            recipientEmail, 
            eventType, 
            status]
        );

        return res.status(201).json({ message: "Notification created successfully",
            data: { 
                id, 
                parcelId, 
                recipientEmail, 
                eventType, 
                status 
            } 
        });
    } catch (error) {
        console.error("Error creating notification:", error);
        return res.status(500).json({ message: "Internal server error" });
    }
};



export const getAllNotificationsById = async (req: Request, res: Response) => {
    try {
        const { id } = req.params;

        const sql = `
        SELECT * 
        FROM NOTIFICATION 
        WHERE id = ?`;

        const [rows] = await pool.query(sql, [id]);

        if ((rows as any[]).length === 0) {
            return res.status(404).json({ message: "Notification not found" });
        }

        return res.status(200).json({ data: rows });

    } catch (error) {
        console.error("Error fetching notification:", error);
        return res.status(500).json({ message: "Internal server error" });
    }
};


export const getAllNotificationsByParcelId = async (req: Request, res: Response) => {
    try {
        const { parcelId } = req.params;

        const sql = `
        SELECT * 
        FROM NOTIFICATION 
        WHERE parcelId = ?`;

        const [rows] = await pool.query(sql, [parcelId]);

        if ((rows as any[]).length === 0) {
            return res.status(404).json({ message: "No notifications found for this parcel" });
        }

        return res.status(200).json({ data: rows });

    } catch (error) {
        console.error("Error fetching notifications:", error);
        return res.status(500).json({ message: "Internal server error" });
    }
};