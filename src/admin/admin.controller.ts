import { Request, Response } from 'express';
import { getAdminParcelDetails } from './admin.service';

async function respondWithParcelDetails(
    lookupColumn: 'id' | 'trackingNumber',
    lookupValue: string,
    res: Response
) {
    try {
        const data = await getAdminParcelDetails(lookupColumn, lookupValue);

        if (!data) {
            return res.status(404).json({ message: 'Parcel not found' });
        }

        return res.status(200).json({
            message: 'Complete parcel details retrieved successfully',
            data
        });
    } catch (error) {
        console.error('Error fetching admin parcel details:', error);
        return res.status(500).json({ message: 'Internal server error' });
    }
}

export function getAdminParcelById(req: Request, res: Response) {
    const id = Array.isArray(req.params.id)
        ? req.params.id[0]
        : req.params.id;
    return respondWithParcelDetails('id', id, res);
}

export function getAdminParcelByTrackingNumber(
    req: Request,
    res: Response
) {
    const trackingNumber = Array.isArray(req.params.trackingNumber)
        ? req.params.trackingNumber[0]
        : req.params.trackingNumber;
    return respondWithParcelDetails(
        'trackingNumber',
        trackingNumber,
        res
    );
}
