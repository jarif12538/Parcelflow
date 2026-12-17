import { Request, Response } from "express";
import { pool } from "../../config/db.js";
import { randomUUID } from "crypto";
import { DeliveryOtpSchema } from "./delivaryotp.schema.js";

export const createDeliveryOtp = async (req: Request, res: Response) => {
    try {
        const validation = DeliveryOtpSchema.safeParse(req.body);
        if (!validation.success) {
            return res.status(400).json({
                message: "Validation failed",
                errors: validation.error.flatten()
            });
        }
        
        const { parcelId,
            assignmentId, 
            otpHash, 
            expiresAt
        } = validation.data;

        const id=randomUUID();

        const sql = `
            INSERT INTO DELIVERY_OTP (
            id, 
            parcelId, 
            assignmentId, 
            otpHash, 
            expiresAt)
            VALUES (?, ?, ?, ?, ?)
        `;

        await pool.query(sql, [
            id, 
            parcelId, 
            assignmentId, 
            otpHash, 
            expiresAt]);

        res.status(201).json({ message: "Delivery OTP created successfully",
            data: {
                id,
                parcelId,
                assignmentId,
                expiresAt
            }
        });
    } catch (error) {
        console.error("Error creating delivery OTP:", error);
        res.status(500).json({ message: "Internal server error" });
    }
};

export const getDeliveryOtpById = async (req: Request, res: Response) => {
    try {
        const { id } = req.params;
        const sql = `SELECT * 
        FROM DELIVERY_OTP 
        WHERE id = ?`;
        const [rows] = await pool.query(sql, [id]);

        if ((rows as any[]).length === 0) {
            return res.status(404).json({ message: "Delivery OTP not found" });
        }

        res.status(200).json({ message: "Delivery OTP found", 
            data: rows });

    } catch (error) {
        console.error("Error fetching delivery OTP by ID:", error); 
        
         res.status(500).json({ message: "Internal server error" });
    }
};

export const getDeliveryOtpByParcelId = async (req: Request, res: Response) => {
    try {
        const { parcelId } = req.params;
        const sql = 
        `SELECT * 
        FROM DELIVERY_OTP 
        WHERE parcelId = ?`;
        
        const [rows] = await pool.query(sql, [parcelId]);

        if ((rows as any[]).length === 0) {
            return res.status(404).json({ message: "Delivery OTP not found for the given parcel ID" });
        }
        res.status(200).json({ message: "Delivery OTP found for the given parcel ID", 
            data: rows });
    } catch (error) {
        console.error("Error fetching delivery OTP by parcel ID:", error);
        res.status(500).json({ message: "Internal server error" });
    }
};
