import { Request, Response } from 'express';
import { pool } from '../../config/db.js';
import { randomUUID } from 'crypto';
import { addressSchema } from './address.schema.js';

export const createAddress = async (req: Request, res: Response) => {
    try {
        const userId: unknown = res.locals.authenticatedUserId;
        if (typeof userId !== 'string') {
            return res.status(401).json({ message: 'Authentication required' });
        }

        const validation = addressSchema.safeParse(req.body);

        if (!validation.success) {
            return res.status(400).json({
                message: 'Validation failed',
                errors: validation.error.flatten()
            });
        }
        const addressData = validation.data;

        const id = randomUUID();

        const sql = `
            INSERT INTO ADDRESS (
                id,
                userId,
                contactName,
                phone,
                email,
                addressLine,
                city
            )
            VALUES (?, ?, ?, ?, ?, ?, ?)
        `;

        await pool.execute(sql, [
            id,
            userId,
            addressData.contactName,
            addressData.phone,
            addressData.email || null,
            addressData.addressLine,
            addressData.city
        ]);

        return res.status(201).json({
            message: 'Address created successfully',
            data: {
                id,
                userId,
                ...addressData
            }
        });

    } catch (error) {
        console.error('Create address error:', error);

        return res.status(500).json({
            message: 'Internal server error'
        });
    }
};

export const getAddressesByUserId = async (req: Request, res: Response) => {
    try {
        const authenticatedUserId: unknown = res.locals.authenticatedUserId;
        if (typeof authenticatedUserId !== 'string') {
            return res.status(401).json({ message: 'Authentication required' });
        }

        const requestedUserId = Array.isArray(req.params.userId)
            ? req.params.userId[0]
            : req.params.userId;
        if (requestedUserId !== authenticatedUserId) {
            return res.status(403).json({ message: 'You can only view your own addresses' });
        }

        const [rows] = await pool.query(
            `
            SELECT
                id,
                userId,
                contactName,
                phone,
                email,
                addressLine,
                city
            FROM ADDRESS
            WHERE userId = ?
            ORDER BY id
            `,
            [authenticatedUserId]
        );

        return res.status(200).json({
            message: 'Addresses retrieved successfully',
            data: rows
        });
    } catch (error) {
        console.error('Get addresses by user ID error:', error);
        return res.status(500).json({ message: 'Internal server error' });
    }
};
