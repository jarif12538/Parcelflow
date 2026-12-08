import { Request, Response } from 'express';
import { RowDataPacket } from 'mysql2/promise';
import { pool } from '../../config/db';
import { randomBytes, randomUUID } from 'crypto';
import { UserParcelSchema } from './parcel.schema';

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
    const senderId: unknown = res.locals.authenticatedUserId;
    if (typeof senderId !== 'string') {
        return res.status(401).json({ message: 'Authentication required' });
    }
    const senderRole: unknown = res.locals.authenticatedUserRole;
    if (!['user', 'customer'].includes(String(senderRole).toLowerCase())) {
        return res.status(403).json({ message: 'Only customer accounts can create parcels' });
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
        deliveryFee,
        expectedDeliveryAt
    } = validationResult.data;
    const connection = await pool.getConnection();
    const id = randomUUID();
    const trackingNumber = `TRK-${randomBytes(8).toString('hex').toUpperCase()}`;
    const currentStatus = 'Pending';

    try {
        await connection.beginTransaction();
        const [addressRows] = await connection.query<RowDataPacket[]>(
            `SELECT id, userId FROM ADDRESS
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
