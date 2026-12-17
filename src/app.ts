import express, { Request, Response } from 'express';
import {json} from 'body-parser';
import { auth } from './auth.js';
import cors from 'cors';
import { toNodeHandler } from 'better-auth/node';
import userRoutes from './Tables/users/user.route.js';
import addressRoutes from './Tables/address/address.route.js';
import parcelRoutes from './Tables/parcel/parcel.route.js';
import riderRoutes from './Tables/riders_profile/rider.route.js';
import parcelAssignmentRoutes from './Tables/parcel_Assignments/parcelassign.route.js';
import parcelEventRoutes from './Tables/parcel_event/parcelevent.routes.js';
import deliveryOtpRoutes from './Tables/deliveryotp/delivaryotp.route.js';
import riderLocationRoutes from './Tables/rider_location/rider.route.js';
import notificationRoutes from './Tables/notification/notification.route.js';
import complaintRoutes from './Tables/complaint/complaint.route.js';
import auditLogRoutes from './Tables/auditlog/audit.route.js';
import adminRoutes from './admin/admin.route.js';

const app = express();
const frontendOrigin = new URL(process.env.FRONTEND_URL || 'http://localhost:3000').origin;

app.use(
  cors({
    origin: frontendOrigin,
    credentials: true,
  })
);
app.all('/api/auth/{*any}', toNodeHandler(auth));

app.use(json());



app.get('/', (req: Request, res: Response) => {
    res.json({ message: 'Hello, World!',
        data: { status: 'success' } });
});
app.use('/users', userRoutes);
app.use('/address', addressRoutes);
app.use('/parcels', parcelRoutes);
app.use('/riders', riderRoutes);
app.use('/parcel-assign', parcelAssignmentRoutes);
app.use('/parcel-event', parcelEventRoutes);
app.use('/delivery-otp', deliveryOtpRoutes);
app.use('/rider-location', riderLocationRoutes);
app.use('/notification', notificationRoutes);
app.use('/complaint', complaintRoutes);
app.use('/audit-log', auditLogRoutes);
app.use('/admin', adminRoutes);


export default app;