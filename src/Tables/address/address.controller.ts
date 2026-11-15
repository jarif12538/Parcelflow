import { Request, Response } from 'express';
import { pool } from '../../config/db';
import { randomUUID } from 'crypto';
import { addressSchema } from './address.schema';

export const createAddress = async (req: Request, res: Response) => {
    try {
        // 1. Validate the address data
        const validation = addressSchema.safeParse(req.body);

        if (!validation.success) {
            return res.status(400).json({
                message: 'Validation failed',
                errors: validation.error.flatten()
            });
        }

        const { userId, ...addressData } = validation.data;

        // 3. Generate a unique address ID
        const id = randomUUID();

        // 4. Prepare the SQL query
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

        // 5. Execute the query
        await pool.execute(sql, [
            id,
            userId,
            addressData.contactName,
            addressData.phone,
            addressData.email ?? null,
            addressData.addressLine,
            addressData.city
        ]);

        // 6. Send the response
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
        const userId = Array.isArray(req.params.userId)
            ? req.params.userId[0]
            : req.params.userId;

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
            [userId]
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
