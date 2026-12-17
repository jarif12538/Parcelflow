import { Request, Response } from 'express';
import { RowDataPacket } from 'mysql2/promise';
import { pool } from '../../config/db.js';
import { randomBytes, randomUUID } from 'crypto';
import { ParcelQuoteSchema, UserParcelSchema } from './parcel.schema.js';
import { calculateDeliveryFee } from '../../services/parcel-pricing/pricing.js';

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

// Validates the requested addresses and weight, verifies pickup ownership, and returns a delivery-fee quote.
export const quoteParcel = async (req: Request, res: Response) => {
    const senderId: unknown = res.locals.authenticatedUserId;
    if (typeof senderId !== 'string') {
        return res.status(401).json({ message: 'Authentication required' });
    }

    const validationResult = ParcelQuoteSchema.safeParse(req.body);
    if (!validationResult.success) {
        return res.status(400).json({
            message: 'Validation failed',
            errors: validationResult.error.flatten()
        });
    }

    const { pickupAddressId, recipientAddressId, weightKg } = validationResult.data;
    try {
        const [addressRows] = await pool.query<RowDataPacket[]>(
            `SELECT id, userId, city FROM ADDRESS WHERE id IN (?, ?)`,
            [pickupAddressId, recipientAddressId]
        );
        const pickup = addressRows.find((address) => address.id === pickupAddressId);
        const recipient = addressRows.find((address) => address.id === recipientAddressId);
        if (!pickup || !recipient) {
            return res.status(404).json({ message: 'Pickup or recipient address not found' });
        }
        if (pickup.userId !== senderId) {
            return res.status(403).json({ message: 'Pickup address must belong to your account' });
        }

        const pricing = calculateDeliveryFee(weightKg, pickup.city, recipient.city);
        return res.status(200).json({
            message: 'Parcel delivery fee calculated successfully',
            data: pricing
        });
    } catch (error) {
        console.error('Error calculating parcel delivery fee:', error);
        return res.status(500).json({ message: 'Unable to calculate parcel delivery fee' });
    }
};

export const createParcel = async (req: Request, res: Response) => {
    const senderId: unknown = res.locals.authenticatedUserId;
    if (typeof senderId !== 'string') {
        return res.status(401).json({ message: 'Authentication required' });
    }

    const validationResult = UserParcelSchema.safeParse(req.body);
    if (!validationResult.success) {
        return res.status(400).json({
            message: 'Validation failed',
            errors: validationResult.error.flatten()
        });
    }

    const {
        pickupAddressId,
        recipientAddressId,
        weightKg,
        expectedDeliveryAt
    } = validationResult.data;
    const connection = await pool.getConnection();
    const id = randomUUID();
    const trackingNumber = `TRK-${randomBytes(8).toString('hex').toUpperCase()}`;
    const currentStatus = 'Pending';

    try {
        await connection.beginTransaction();
        const [addressRows] = await connection.query<RowDataPacket[]>(
            `SELECT id, userId, city FROM ADDRESS
             WHERE id IN (?, ?)
             FOR UPDATE`,
            [pickupAddressId, recipientAddressId]
        );
        const pickup = addressRows.find((address) => address.id === pickupAddressId);
        const recipient = addressRows.find((address) => address.id === recipientAddressId);
        if (!pickup || !recipient) {
            await connection.rollback();
            return res.status(404).json({ message: 'Pickup or recipient address not found' });
        }
        if (pickup.userId !== senderId) {
            await connection.rollback();
            return res.status(403).json({ message: 'Pickup address must belong to your account' });
        }
        const pricing = calculateDeliveryFee(weightKg, pickup.city, recipient.city);
        const { deliveryFee } = pricing;

        await connection.execute(
            `INSERT INTO PARCEL (
                id, trackingNumber, senderId, pickupAddressId, recipientAddressId,
                weightKg, deliveryFee, currentStatus, expectedDeliveryAt
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
                id,
                trackingNumber,
                senderId,
                pickupAddressId,
                recipientAddressId,
                weightKg,
                deliveryFee,
                currentStatus,
                expectedDeliveryAt ?? null
            ]
        );
        await connection.execute(
            `INSERT INTO PARCEL_EVENT
                (id, parcelId, actorId, eventType, newStatus, publicMessage)
             VALUES (?, ?, ?, ?, ?, ?)`,
            [
                randomUUID(),
                id,
                senderId,
                'PARCEL_CREATED',
                currentStatus,
                'Your parcel request has been created and is waiting for dispatch.'
            ]
        );
        await connection.execute(
            `INSERT INTO AUDIT_LOG
                (id, actorId, action, entityType, entityId, metadata)
             VALUES (?, ?, ?, ?, ?, ?)`,
            [
                randomUUID(),
                senderId,
                'PARCEL_CREATED',
                'PARCEL',
                id,
                JSON.stringify({ trackingNumber })
            ]
        );
        await connection.commit();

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
        await connection.rollback();
        console.error('Error creating parcel:', error);
        return res.status(500).json({ error: 'Internal server error' });
    } finally {
        connection.release();
    }
};
