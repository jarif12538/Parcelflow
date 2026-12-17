import { NextFunction, Request, Response } from 'express';
import { fromNodeHeaders } from 'better-auth/node';
import { RowDataPacket } from 'mysql2/promise';
import { auth } from '../auth.js';
import { pool } from '../config/db.js';

export async function requireAdmin(
    req: Request,
    res: Response,
    next: NextFunction
) {
    try {
        const session = await auth.api.getSession({
            headers: fromNodeHeaders(req.headers)
        });

        if (!session) {
            return res.status(401).json({ message: 'Authentication required' });
        }

        const [userRows] = await pool.query<RowDataPacket[]>(
            'SELECT role, accountStatus FROM `USER` WHERE id = ? LIMIT 1',
            [session.user.id]
        );
        if (!userRows.length) {
            return res.status(401).json({ message: 'User account not found' });
        }

        if (String(userRows[0].accountStatus).toLowerCase() !== 'active') {
            return res.status(403).json({ message: 'Active account required' });
        }

        if (String(userRows[0].role ?? '').toLowerCase() !== 'admin') {
            return res.status(403).json({ message: 'Admin access required' });
        }

        res.locals.adminUserId = session.user.id;
        return next();
    } catch (error) {
        console.error('Admin authentication error:', error);
        return res.status(500).json({ message: 'Unable to verify admin session' });
    }
}

export async function requireAuthenticatedUser(
    req: Request,
    res: Response,
    next: NextFunction
) {
    try {
        const session = await auth.api.getSession({
            headers: fromNodeHeaders(req.headers)
        });
        if (!session) {
            return res.status(401).json({ message: 'Authentication required' });
        }

        const [userRows] = await pool.query<RowDataPacket[]>(
            'SELECT role, accountStatus FROM `USER` WHERE id = ? LIMIT 1',
            [session.user.id]
        );
        if (!userRows.length) {
            return res.status(401).json({ message: 'User account not found' });
        }
        if (String(userRows[0].accountStatus).toLowerCase() !== 'active') {
            return res.status(403).json({ message: 'Active account required' });
        }

        res.locals.authenticatedUserId = session.user.id;
        res.locals.authenticatedUserRole = String(userRows[0].role ?? '').toLowerCase();
        return next();
    } catch (error) {
        console.error('User authentication error:', error);
        return res.status(500).json({ message: 'Unable to verify user session' });
    }
}

export async function requireApprovedRider(
    req: Request,
    res: Response,
    next: NextFunction
) {
    try {
        const session = await auth.api.getSession({
            headers: fromNodeHeaders(req.headers)
        });
        if (!session) {
            return res.status(401).json({ message: 'Authentication required' });
        }

        const [riderRows] = await pool.query<RowDataPacket[]>(
            `SELECT rp.approvalStatus, u.accountStatus, u.role
             FROM RIDER_PROFILE rp
             JOIN \`USER\` u ON u.id = rp.userId
             WHERE rp.userId = ?
             LIMIT 1`,
            [session.user.id]
        );
        if (!riderRows.length) {
            return res.status(403).json({ message: 'Rider profile required' });
        }
        if (String(riderRows[0].accountStatus).toLowerCase() !== 'active') {
            return res.status(403).json({ message: 'Active account required' });
        }
        if (String(riderRows[0].role ?? '').toLowerCase() === 'admin') {
            return res.status(403).json({ message: 'Admin accounts cannot use rider actions' });
        }
        if (String(riderRows[0].approvalStatus).toLowerCase() !== 'approved') {
            return res.status(403).json({ message: 'Approved rider profile required' });
        }

        res.locals.riderUserId = session.user.id;
        return next();
    } catch (error) {
        console.error('Rider authentication error:', error);
        return res.status(500).json({ message: 'Unable to verify rider session' });
    }
}
