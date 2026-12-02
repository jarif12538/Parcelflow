import express, { Request, Response } from 'express';
import {json} from 'body-parser';
import { auth } from './auth';
import cors from 'cors';
import { toNodeHandler } from 'better-auth/node';

const app = express();

app.use(
  cors({
    origin: process.env.FRONTEND_URL || 'http://localhost:3000',
    credentials: true,
  })
);
app.all('/api/auth/{*any}', toNodeHandler(auth));

app.use(json());



app.get('/', (req: Request, res: Response) => {
    res.json({ message: 'Hello, World!',
        data: { status: 'success' } });
});
app.use('/users', require('./Tables/users/user.route').default);
app.use('/address', require('./Tables/address/address.route').default);
app.use('/parcels', require('./Tables/parcel/parcel.route').default);
app.use('/riders', require('./Tables/riders_profile/rider.route').default);
app.use('/parcel-assign', require('./Tables/parcel_Assignments/parcelassign.route').default);
app.use('/parcel-event', require('./Tables/parcel_event/parcelevent.routes').default);
app.use('/delivery-otp', require('./Tables/deliveryotp/delivaryotp.route').default);
app.use('/rider-location', require('./Tables/rider_location/rider.route').default);
app.use('/notification', require('./Tables/notification/notification.route').default);
app.use('/complaint', require('./Tables/complaint/complaint.route').default);
app.use('/audit-log', require('./Tables/auditlog/audit.route').default);
app.use('/admin', require('./admin/admin.route').default);


export default app;