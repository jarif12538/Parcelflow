import { RowDataPacket } from 'mysql2';
import { pool } from '../config/db';

type Row = RowDataPacket & Record<string, unknown>;

export async function getAdminParcelDetails( lookupColumn: 'id' | 'trackingNumber',lookupValue: string ) {
    
    const [parcelRows] = await pool.query<Row[]>(
        `
        SELECT
            p.id,
            p.trackingNumber,
            p.senderId,
            p.weightKg,
            p.deliveryFee,
            p.currentStatus,
            p.expectedDeliveryAt,
            sender.name AS senderName,
            sender.email AS senderEmail,
            sender.role AS senderRole,
            pickup.id AS pickupAddressId,
            pickup.contactName AS pickupContactName,
            pickup.phone AS pickupPhone,
            pickup.email AS pickupEmail,
            pickup.addressLine AS pickupAddressLine,
            pickup.city AS pickupCity,
            recipient.id AS recipientAddressId,
            recipient.contactName AS recipientContactName,
            recipient.phone AS recipientPhone,
            recipient.email AS recipientEmail,
            recipient.addressLine AS recipientAddressLine,
            recipient.city AS recipientCity
        FROM PARCEL p 
        INNER JOIN \`USER\` sender
         ON sender.id = p.senderId
        
         INNER JOIN ADDRESS pickup
         ON pickup.id = p.pickupAddressId
        
         INNER JOIN ADDRESS recipient
         ON recipient.id = p.recipientAddressId
        WHERE p.${lookupColumn} = ?
        `,
        [lookupValue]
    );

    if (parcelRows.length === 0) {
        return null;
    }

    const parcelId = parcelRows[0].id as string;

    const [
        assignmentResult,
        eventResult,
        otpResult,
        locationResult,
        notificationResult,
        complaintResult,
        auditResult
    ] = await Promise.all([
        pool.query<Row[]>(
            `
            SELECT
                pa.id AS assignmentId,
                pa.parcelId,
                pa.riderId,
                pa.assignedBy,
                pa.acceptedAt,
                pa.rejectedAt,
                pa.rejectionReason,
                pa.unassignedAt,
                pa.trackingConsentAt,
                pa.trackingStoppedAt,
                rp.riderCode,
                rp.approvalStatus,
                rp.availability,
                rp.serviceAreas,
                rp.Nid_Number,
                rp.VEHICLE_TYPE,
                rider.name AS riderName,
                rider.email AS riderEmail,
                dispatcher.name AS assignedByName
            FROM PARCEL_ASSIGNMENT pa
            INNER JOIN RIDER_PROFILE rp ON rp.userId = pa.riderId
            INNER JOIN \`USER\` rider ON rider.id = rp.userId
            LEFT JOIN \`USER\` dispatcher ON dispatcher.id = pa.assignedBy
            WHERE pa.parcelId = ?
            ORDER BY pa.acceptedAt ASC
            `,
            [parcelId]
        ),
        pool.query<Row[]>(
            `
            SELECT
                pe.id,
                pe.eventType,
                pe.previousStatus,
                pe.newStatus,
                pe.publicMessage,
                pe.internalNote,
                pe.createdAt,
                actor.id AS actorId,
                actor.name AS actorName,
                actor.role AS actorRole
            FROM PARCEL_EVENT pe
            LEFT JOIN \`USER\` actor ON actor.id = pe.actorId
            WHERE pe.parcelId = ?
            ORDER BY pe.createdAt ASC
            `,
            [parcelId]
        ),
        pool.query<Row[]>(
            `
            SELECT
                o.id,
                o.assignmentId,
                o.expiresAt,
                o.attempts,
                o.verifiedAt,
                o.invalidatedAt
            FROM DELIVERY_OTP o
            WHERE o.parcelId = ?
            ORDER BY o.expiresAt DESC
            `,
            [parcelId]
        ),
        pool.query<Row[]>(
            `
            SELECT
                rl.id,
                rl.assignmentId,
                rl.latitude,
                rl.longitude,
                rl.recordedAt
            FROM RIDER_LOCATION rl
            INNER JOIN PARCEL_ASSIGNMENT pa ON pa.id = rl.assignmentId
            WHERE pa.parcelId = ?
            ORDER BY rl.recordedAt ASC
            `,
            [parcelId]
        ),
        pool.query<Row[]>(
            `
            SELECT id, recipientEmail, eventType, status, retryCount
            FROM NOTIFICATION
            WHERE parcelId = ?
            ORDER BY id DESC
            `,
            [parcelId]
        ),
        pool.query<Row[]>(
            `
            SELECT
                c.id,
                c.category,
                c.status,
                c.contactEmail,
                c.submittedBy,
                submitter.name AS submittedByName,
                submitter.email AS submittedByEmail
            FROM COMPLAINT c
            LEFT JOIN \`USER\` submitter ON submitter.id = c.submittedBy
            WHERE c.parcelId = ?
            ORDER BY c.id DESC
            `,
            [parcelId]
        ),
        pool.query<Row[]>(
            `
            SELECT
                a.id,
                a.action,
                a.entityType,
                a.entityId,
                a.metadata,
                a.createdAt,
                actor.name AS actorName
            FROM AUDIT_LOG a
            LEFT JOIN \`USER\` actor ON actor.id = a.actorId
            WHERE a.entityType = 'PARCEL'
              AND a.entityId = ?
            ORDER BY a.createdAt ASC
            `,
            [parcelId]
        )
    ]);

    const parcel = parcelRows[0];

    return {
        parcel: {
            id: parcel.id,
            trackingNumber: parcel.trackingNumber,
            senderId: parcel.senderId,
            weightKg: parcel.weightKg,
            deliveryFee: parcel.deliveryFee,
            currentStatus: parcel.currentStatus,
            expectedDeliveryAt: parcel.expectedDeliveryAt
        },
        sender: {
            id: parcel.senderId,
            name: parcel.senderName,
            email: parcel.senderEmail,
            role: parcel.senderRole
        },
        pickupAddress: {
            id: parcel.pickupAddressId,
            contactName: parcel.pickupContactName,
            phone: parcel.pickupPhone,
            email: parcel.pickupEmail,
            addressLine: parcel.pickupAddressLine,
            city: parcel.pickupCity
        },
        recipientAddress: {
            id: parcel.recipientAddressId,
            contactName: parcel.recipientContactName,
            phone: parcel.recipientPhone,
            email: parcel.recipientEmail,
            addressLine: parcel.recipientAddressLine,
            city: parcel.recipientCity
        },
        assignments: assignmentResult[0],
        events: eventResult[0],
        deliveryOtps: otpResult[0],
        locations: locationResult[0],
        notifications: notificationResult[0],
        complaints: complaintResult[0],
        auditLogs: auditResult[0]
    };
}
