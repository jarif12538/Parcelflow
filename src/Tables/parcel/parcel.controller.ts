import { Request, Response } from 'express';
import { pool } from '../../config/db';
import { randomUUID } from 'crypto';
import bcrypt from 'bcryptjs';
import { ParcelSchema } from './parcel.schema';

/*
export const getAllParcels = async (req: Request, res: Response) => {
    try {
        const sql = 
            `SELECT 
                id,
                trackingNumber,
                senderId,
                pickupAddressId,
                recipientAddressId,
                weightKg,
                deliveryFee,
                currentStatus,
                expectedDeliveryAt
            FROM PARCEL`
            ;
        const [rows] = await pool.query(sql);
        return res.status(200).json({message: 'Parcels retrieved successfully', data: rows});
    } catch (error) {
        console.error('Error fetching parcels:', error);
        return res.status(500).json({ error: 'Internal server error' });
    }
};
*/

export const getAllParcels = async (req: Request, res: Response) => {
    try {
        const sql =
            `SELECT p.id,
                p.trackingNumber,
                p.weightKg,
                p.deliveryFee,
                p.currentStatus,
                p.senderId,
                u.name AS Sender_name,
                u.email AS sender_mail,
                pa.contactName AS pickup_User_name,
                pa.phone AS pickup_user_phone,
                pa.addressLine AS pickup_user_address,
                pa.city AS pickup_user_city,
                ra.contactName AS reciver_User_name,
                ra.phone AS reciver_user_phone,
                ra.addressLine AS reciver_user_address,
                ra.city AS reciver_user_city,
                p.expectedDeliveryAt
                FROM PARCEL p 
                JOIN USER u ON p.senderId= u.id 
                LEFT JOIN ADDRESS pa ON p.pickupAddressId =pa.id 
                LEFT JOIN ADDRESS ra ON p.recipientAddressId= ra.id;`;
        const [rows] = await pool.query(sql);
        return res.status(200).json({ message: 'Parcels retrieved successfully', data: rows });
    } catch (error) {
        console.error('Error fetching parcels:', error);
        return res.status(500).json({ error: 'Internal server error' });
    }
};
            


export const getParcelById = async (req: Request, res: Response) => {
    const { id } = req.params;
    try {
        const sql = 
            `SELECT 
                id,
                trackingNumber,
                senderId,
                pickupAddressId,
                recipientAddressId,
                weightKg,
                deliveryFee,
                currentStatus,
                expectedDeliveryAt
            FROM PARCEL
            WHERE id = ?`;
        const [rows] = await pool.query(sql, [id]);

        if ((rows as any[]).length === 0) {
            return res.status(404).json({ error: 'Parcel not found' });
        }

        return res.status(200).json({ message: 'Parcel retrieved successfully', data: rows });
    } catch (error) {
        console.error('Error fetching parcel:', error);
        return res.status(500).json({ error: 'Internal server error' });
    }
};

export const getParcelByTrackingNumber = async (req: Request, res: Response) => {
    const { trackingNumber } = req.params;
    try {
        const sql = 
            `SELECT 
                id,
                trackingNumber,
                senderId,
                pickupAddressId,
                recipientAddressId,
                weightKg,
                deliveryFee,
                currentStatus,
                expectedDeliveryAt
            FROM PARCEL
            WHERE trackingNumber = ?`;
        const [rows] = await pool.query(sql, [trackingNumber]);

        if ((rows as any[]).length === 0) {
            return res.status(404).json({ error: 'Parcel not found' });
        }

        return res.status(200).json({ message: 'Parcel retrieved successfully', data: rows });
    } catch (error) {
        console.error('Error fetching parcel:', error);
        return res.status(500).json({ error: 'Internal server error' });
    }
};


export const createParcel = async (req: Request, res: Response) => {
    try {
        const validationResult = ParcelSchema.safeParse(req.body);
        
        if(!validationResult.success) {
            return res.status(400).json({ error: validationResult.error });
        }


        const {
            senderId,
            pickupAddressId,
            recipientAddressId,
            weightKg,
            deliveryFee,
            expectedDeliveryAt
        } = validationResult.data;

        const id = randomUUID();
        const trackingNumber = `TRK-${Math.floor(Math.random() * 1000000)}`;

        const currentStatus = 'Pending';

        const sql = `INSERT INTO PARCEL (
        id, 
        trackingNumber,
        senderId, 
        pickupAddressId, 
        recipientAddressId, 
        weightKg, 
        deliveryFee, 
        currentStatus,
        expectedDeliveryAt)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`;

        await pool.query(sql, [
            id,
            trackingNumber,
            senderId,
            pickupAddressId,
            recipientAddressId,
            weightKg,
            deliveryFee,
            currentStatus,
            expectedDeliveryAt ?? null
        ]);
        return res.status(201).json({ message: 'Parcel created successfully',
            data: {
                id,
                trackingNumber,
                senderId,
                pickupAddressId,
                recipientAddressId,
                weightKg,
                deliveryFee,
                currentStatus,
                expectedDeliveryAt: expectedDeliveryAt ?? null
            }
        });
    } catch (error) {
        console.error('Error creating parcel:', error);
        return res.status(500).json({ error: 'Internal server error' });
    }
};
