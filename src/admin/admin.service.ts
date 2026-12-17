import { randomUUID } from 'crypto';
import { PoolConnection, RowDataPacket } from 'mysql2/promise';
import { pool } from '../config/db.js';
import { ListQuery } from './admin.schema.js';

//RowDataPacket হচ্ছে MySQL-এর Query Result-এর একটি Type。
//Record<string, any>;
//এর অর্থ হলো একটি Object, যেখানে:
//- Key হবে String।
//- Value যেকোনো Type-এর হতে পারবে।
type Row = RowDataPacket & Record<string, any>;

export class AdminError extends Error {
  constructor(message: string, public statusCode = 400) {
    super(message);
  }
}
export { AdminError as AdminServiceError };

const activeParcel = (a: string) =>
  `LOWER(REPLACE(${a}.currentStatus, '_', ' ')) NOT IN ('delivered','cancelled','failed','delivery failed')`;

async function audit(c: PoolConnection, actor: string, action: string,
  type: string, id: string, metadata: object) {
  await c.execute(
    `INSERT INTO AUDIT_LOG (id,actorId,action,entityType,entityId,metadata)
     VALUES (?,?,?,?,?,?)`,
    [randomUUID(), actor, action, type, id, JSON.stringify(metadata)]
  );
}
async function event(c: PoolConnection, parcelId: string, actor: string,
  type: string, oldStatus: string | null, newStatus: string | null,
  publicMessage: string | null, note: string | null) {
  await c.execute(
    `INSERT INTO PARCEL_EVENT
     (id,parcelId,actorId,eventType,previousStatus,newStatus,publicMessage,internalNote)
     VALUES (?,?,?,?,?,?,?,?)`,
    [randomUUID(), parcelId, actor, type, oldStatus, newStatus, publicMessage, note]
  );
}

//এর কাজ হলো Database থেকে Pagination সহ Data বের করা।

//ধরো তোমার Database-এ ১০০টি Parcel আছে।

//কিন্তু Admin একবারে ১০টি করে দেখতে চায়।

//তাহলে:
// - Page 1 → প্রথম ১০টি
// - Page 2 → পরবর্তী ১০টি
// - Page 3 → পরবর্তী ১০টি

async function page<T extends Row>(countSql: string, dataSql: string,
  params: unknown[], q: ListQuery) {
  const [[counts], [data]] = await Promise.all([
    pool.query<Row[]>(countSql, params),
    pool.query<T[]>(dataSql, [...params, q.limit, (q.page - 1) * q.limit])
  ]);
  const total = Number(counts[0]?.total ?? 0);
  return { data, pagination: { page: q.page, limit: q.limit, total,
    totalPages: Math.ceil(total / q.limit) } };
}

export async function dashboard() {
  const [[parcels], [statuses], [riders], [complaints], [recent]] = await Promise.all([
    pool.query<Row[]>(`SELECT COUNT(*) total,
      SUM(CASE WHEN ${activeParcel("p")} THEN 1 ELSE 0 END) active FROM PARCEL p`),
    pool.query<Row[]>(`SELECT currentStatus status, COUNT(*) count
      FROM PARCEL GROUP BY currentStatus`),
    pool.query<Row[]>(`SELECT
      SUM(CASE WHEN LOWER(rp.approvalStatus)='approved'
        AND LOWER(rp.availability)='available' AND LOWER(u.accountStatus)='active'
        AND NOT EXISTS (SELECT 1 FROM PARCEL_ASSIGNMENT pa JOIN PARCEL p ON p.id=pa.parcelId
          WHERE pa.riderId=rp.userId AND pa.rejectedAt IS NULL AND pa.unassignedAt IS NULL
          AND (pa.acceptedAt IS NULL OR ${activeParcel("p")}))
        THEN 1 ELSE 0 END) available,
      SUM(CASE WHEN LOWER(rp.approvalStatus)='pending' THEN 1 ELSE 0 END) pendingApproval
      FROM RIDER_PROFILE rp JOIN \`USER\` u ON u.id=rp.userId
      WHERE LOWER(u.accountStatus)='active'`),
    pool.query<Row[]>(`SELECT COUNT(*) open FROM COMPLAINT WHERE LOWER(status)='open'`),
    pool.query<Row[]>(`SELECT p.id,p.trackingNumber,p.currentStatus,p.expectedDeliveryAt,
      u.name senderName, a.city pickupCity, r.city recipientCity
      FROM PARCEL p JOIN \`USER\` u ON u.id=p.senderId
      LEFT JOIN ADDRESS a ON a.id=p.pickupAddressId
      LEFT JOIN ADDRESS r ON r.id=p.recipientAddressId
      LEFT JOIN (SELECT parcelId,MAX(createdAt) lastActivityAt
        FROM PARCEL_EVENT GROUP BY parcelId) activity ON activity.parcelId=p.id
      ORDER BY activity.lastActivityAt DESC,p.id DESC LIMIT 8`)
  ]);

  
  const [delivered] = await pool.query<Row[]>(`SELECT COUNT(DISTINCT parcelId) count
    FROM PARCEL_EVENT WHERE LOWER(REPLACE(newStatus,'_',' '))='delivered'
    AND DATE(createdAt)=CURRENT_DATE()`);
  return {
    parcels: { total: Number(parcels[0]?.total ?? 0), active: Number(parcels[0]?.active ?? 0),
      deliveredToday: Number(delivered[0]?.count ?? 0) },
    pipeline: statuses,
    riders: { available: Number(riders[0]?.available ?? 0),
      pendingApproval: Number(riders[0]?.pendingApproval ?? 0) },
    complaints: { open: Number(complaints[0]?.open ?? 0) },
    recentParcels: recent
  };
}

export async function listParcels(q: ListQuery) {
  const cond: string[] = [], p: unknown[] = [];
  if (q.status) { cond.push("LOWER(REPLACE(p.currentStatus,'_',' '))=LOWER(?)"); p.push(q.status.replace(/_/g," ")); }
  if (q.search) {
    cond.push("(p.trackingNumber LIKE ? OR p.id LIKE ? OR u.name LIKE ? OR r.contactName LIKE ?)");
    const s = `%${q.search}%`; p.push(s,s,s,s);
  }
  
  const where = cond.length ? `WHERE ${cond.join(" AND ")}` : "";

  const joins = `FROM PARCEL p JOIN \`USER\` u ON u.id=p.senderId
    LEFT JOIN ADDRESS r ON r.id=p.recipientAddressId`;
  return page<Row>(
    `SELECT COUNT(DISTINCT p.id) total ${joins} ${where}`,
    `SELECT p.id,p.trackingNumber,p.senderId,u.name senderName,u.email senderEmail,
      p.pickupAddressId,p.recipientAddressId,r.contactName recipientName,r.city destinationCity,
      p.weightKg,p.deliveryFee,p.currentStatus,p.expectedDeliveryAt,
      EXISTS (SELECT 1 FROM PARCEL_ASSIGNMENT pa WHERE pa.parcelId=p.id
        AND pa.rejectedAt IS NULL AND pa.unassignedAt IS NULL) hasActiveAssignment
      ${joins} ${where} ORDER BY p.id DESC LIMIT ? OFFSET ?`, p, q
  );
}

export async function parcelDetails(kind: "id" | "trackingNumber", value: string) {
  const [found] = await pool.query<Row[]>(`SELECT p.*,u.name senderName,u.email senderEmail,
    pu.contactName pickupContactName,pu.phone pickupPhone,pu.addressLine pickupAddressLine,pu.city pickupCity,
    re.contactName recipientContactName,re.phone recipientPhone,re.email recipientEmail,
    re.addressLine recipientAddressLine,re.city recipientCity
    FROM PARCEL p JOIN \`USER\` u ON u.id=p.senderId
    LEFT JOIN ADDRESS pu ON pu.id=p.pickupAddressId
    LEFT JOIN ADDRESS re ON re.id=p.recipientAddressId
    WHERE p.${kind}=? LIMIT 1`, [value]);
  if (!found.length) return null;
  const id = String(found[0].id);
  const [[assignments],[events],[otps],[locations],[complaints],[logs]] = await Promise.all([
    pool.query<Row[]>(`SELECT pa.*,rp.riderCode,rp.approvalStatus,rp.availability,
      rider.name riderName,rider.email riderEmail,admin.name assignedByName
      FROM PARCEL_ASSIGNMENT pa JOIN RIDER_PROFILE rp ON rp.userId=pa.riderId
      JOIN \`USER\` rider ON rider.id=pa.riderId
      LEFT JOIN \`USER\` admin ON admin.id=pa.assignedBy
      WHERE pa.parcelId=? ORDER BY pa.id DESC`,[id]),
    pool.query<Row[]>(`SELECT e.*,u.name actorName,u.role actorRole FROM PARCEL_EVENT e
      LEFT JOIN \`USER\` u ON u.id=e.actorId WHERE e.parcelId=? ORDER BY e.createdAt DESC`,[id]),
    pool.query<Row[]>(`SELECT id,assignmentId,expiresAt,attempts,verifiedAt,invalidatedAt
      FROM DELIVERY_OTP WHERE parcelId=? ORDER BY expiresAt DESC`,[id]),
    pool.query<Row[]>(`SELECT l.* FROM RIDER_LOCATION l
      JOIN PARCEL_ASSIGNMENT pa ON pa.id=l.assignmentId
      WHERE pa.parcelId=? ORDER BY l.recordedAt DESC LIMIT 30`,[id]),
    pool.query<Row[]>(`SELECT c.*,u.name submitterName FROM COMPLAINT c
      LEFT JOIN \`USER\` u ON u.id=c.submittedBy WHERE c.parcelId=?`,[id]),
    pool.query<Row[]>(`SELECT a.*,u.name actorName FROM AUDIT_LOG a
      LEFT JOIN \`USER\` u ON u.id=a.actorId
      WHERE a.entityType='PARCEL' AND a.entityId=? ORDER BY a.createdAt DESC`,[id])
  ]);
  return { parcel: found[0], assignments, events, deliveryOtps: otps,
    locations, complaints, auditLogs: logs };
}

export async function availableRiders(q: ListQuery) {
  const cond = [`LOWER(rp.approvalStatus)='approved'`,
    `LOWER(rp.availability)='available'`,`LOWER(u.accountStatus)='active'`,
    `NOT EXISTS (SELECT 1 FROM PARCEL_ASSIGNMENT pa JOIN PARCEL p ON p.id=pa.parcelId
      WHERE pa.riderId=rp.userId AND pa.rejectedAt IS NULL AND pa.unassignedAt IS NULL
      AND (pa.acceptedAt IS NULL OR ${activeParcel("p")}))`];
  const p: unknown[] = [];
  if (q.search) { cond.push("(u.name LIKE ? OR u.email LIKE ? OR rp.riderCode LIKE ?)");
    const s=`%${q.search}%`; p.push(s,s,s); }
  const where=`WHERE ${cond.join(" AND ")}`;
  const from=`FROM RIDER_PROFILE rp JOIN \`USER\` u ON u.id=rp.userId`;
  return page<Row>(`SELECT COUNT(*) total ${from} ${where}`,
    `SELECT rp.userId,rp.riderCode,rp.approvalStatus,rp.availability,
      rp.serviceAreas,rp.VEHICLE_TYPE,u.name,u.email
      ${from} ${where} ORDER BY u.name LIMIT ? OFFSET ?`,p,q);
}

export async function assignParcel(parcelId: string, riderId: string, adminId: string) {
  const c=await pool.getConnection(), assignmentId=randomUUID();
  try {
    await c.beginTransaction();
    const [ps]=await c.query<Row[]>("SELECT currentStatus FROM PARCEL WHERE id=? FOR UPDATE",[parcelId]);
    if (!ps.length) throw new AdminError("Parcel not found",404);
    const old=String(ps[0].currentStatus);
    if (!["pending", "failed"].includes(old.toLowerCase()))
      throw new AdminError("Only Pending or Failed parcels can be assigned",409);
    const [existing]=await c.query<Row[]>(`SELECT id FROM PARCEL_ASSIGNMENT
      WHERE parcelId=? AND rejectedAt IS NULL AND unassignedAt IS NULL FOR UPDATE`,[parcelId]);
    if (existing.length) throw new AdminError("Parcel already has an active assignment",409);
    const [rs]=await c.query<Row[]>(`SELECT rp.approvalStatus,rp.availability,u.accountStatus
      FROM RIDER_PROFILE rp JOIN \`USER\` u ON u.id=rp.userId WHERE rp.userId=? FOR UPDATE`,[riderId]);
    if (!rs.length) throw new AdminError("Rider not found",404);
    if (String(rs[0].approvalStatus).toLowerCase()!=="approved") throw new AdminError("Rider is not approved",409);
    if (String(rs[0].availability).toLowerCase()!=="available") throw new AdminError("Rider is not available",409);
    if (String(rs[0].accountStatus).toLowerCase()!=="active") throw new AdminError("Rider account is not active",409);
    const [busy]=await c.query<Row[]>(`SELECT pa.id FROM PARCEL_ASSIGNMENT pa
      JOIN PARCEL p ON p.id=pa.parcelId
      WHERE pa.riderId=? AND pa.rejectedAt IS NULL AND pa.unassignedAt IS NULL
      AND (pa.acceptedAt IS NULL OR ${activeParcel("p")})
      LIMIT 1 FOR UPDATE`,[riderId]);
    if (busy.length) throw new AdminError("Rider already has an active parcel",409);
    await c.execute(`INSERT INTO PARCEL_ASSIGNMENT(id,parcelId,riderId,assignedBy) VALUES(?,?,?,?)`,
      [assignmentId,parcelId,riderId,adminId]);
    await event(c,parcelId,adminId,"RIDER_ASSIGNMENT_OFFERED",old,old,
      "A rider has been invited to deliver this parcel.","Waiting for rider response.");
    await audit(c,adminId,"RIDER_ASSIGNMENT_OFFERED","PARCEL",parcelId,{assignmentId,riderId});
    await c.commit();
    return {assignmentId,parcelId,riderId,assignmentStatus:"awaiting_rider_response",parcelStatus:old};
  } catch(e) { await c.rollback(); throw e; } finally { c.release(); }
}

export async function unassignParcel(parcelId: string, reason: string, adminId: string) {
  const c=await pool.getConnection();
  try {
    await c.beginTransaction();
    const [ps]=await c.query<Row[]>("SELECT currentStatus FROM PARCEL WHERE id=? FOR UPDATE",[parcelId]);
    if (!ps.length) throw new AdminError("Parcel not found",404);
    const old=String(ps[0].currentStatus);
    const [as]=await c.query<Row[]>(`SELECT id,riderId FROM PARCEL_ASSIGNMENT
      WHERE parcelId=? AND acceptedAt IS NULL AND rejectedAt IS NULL AND unassignedAt IS NULL
      ORDER BY id DESC LIMIT 1 FOR UPDATE`,[parcelId]);
    if (!as.length) throw new AdminError("Pending rider offer not found",404);
    await c.execute(`UPDATE PARCEL_ASSIGNMENT SET unassignedAt=CURRENT_TIMESTAMP,
      trackingStoppedAt=COALESCE(trackingStoppedAt,CURRENT_TIMESTAMP) WHERE id=?`,[as[0].id]);
    await c.execute(`UPDATE DELIVERY_OTP SET invalidatedAt=CURRENT_TIMESTAMP
      WHERE assignmentId=? AND verifiedAt IS NULL AND invalidatedAt IS NULL`,[as[0].id]);
    await event(c,parcelId,adminId,"ADMIN_UNASSIGNED_RIDER",old,
      old,"Rider assignment withdrawn.",reason);
    await audit(c,adminId,"RIDER_UNASSIGNED","PARCEL",parcelId,
      {assignmentId:as[0].id,riderId:as[0].riderId,reason});
    await c.commit();
    return {parcelId,assignmentId:as[0].id,currentStatus:old};
  } catch(e) { await c.rollback(); throw e; } finally { c.release(); }
}

export async function cancelParcel(parcelId: string, internalNote: string, adminId: string) {
  const c = await pool.getConnection();
  try {
    await c.beginTransaction();
    const [parcels] = await c.query<Row[]>(
      "SELECT currentStatus FROM PARCEL WHERE id=? FOR UPDATE",
      [parcelId]
    );
    if (!parcels.length) throw new AdminError("Parcel not found", 404);
    const previousStatus = String(parcels[0].currentStatus);
    if (["delivered", "cancelled"].includes(previousStatus.toLowerCase())) {
      throw new AdminError("Delivered or cancelled parcels cannot be cancelled", 409);
    }

    const [assignments] = await c.query<Row[]>(
      `SELECT id FROM PARCEL_ASSIGNMENT
       WHERE parcelId=? AND rejectedAt IS NULL AND unassignedAt IS NULL
       FOR UPDATE`,
      [parcelId]
    );
    for (const assignment of assignments) {
      await c.execute(
        `UPDATE PARCEL_ASSIGNMENT SET unassignedAt=CURRENT_TIMESTAMP,
         trackingStoppedAt=COALESCE(trackingStoppedAt,CURRENT_TIMESTAMP) WHERE id=?`,
        [assignment.id]
      );
      await c.execute(
        `UPDATE DELIVERY_OTP SET invalidatedAt=CURRENT_TIMESTAMP
         WHERE assignmentId=? AND verifiedAt IS NULL AND invalidatedAt IS NULL`,
        [assignment.id]
      );
    }

    await c.execute("UPDATE PARCEL SET currentStatus='Cancelled' WHERE id=?", [parcelId]);
    await event(c, parcelId, adminId, "ADMIN_CANCELLED_PARCEL", previousStatus,
      "Cancelled", "This parcel has been cancelled.", internalNote);
    await audit(c, adminId, "PARCEL_CANCELLED", "PARCEL", parcelId,
      { previousStatus, internalNote });
    await c.commit();
    return { parcelId, currentStatus: "Cancelled" };
  } catch (error) {
    await c.rollback();
    throw error;
  } finally {
    c.release();
  }
}

export async function listAssignments(q: ListQuery) {
  const conditions: string[] = [];
  const params: unknown[] = [];
  if (q.status) {
    const status = q.status.toLowerCase();
    if (status === "active") {
      conditions.push(`pa.rejectedAt IS NULL AND pa.unassignedAt IS NULL
        AND (pa.acceptedAt IS NULL OR ${activeParcel("p")})`);
    } else if (status === "rejected") {
      conditions.push("pa.rejectedAt IS NOT NULL");
    } else if (status === "unassigned") {
      conditions.push("pa.unassignedAt IS NOT NULL");
    } else {
      throw new AdminError("Invalid assignment status", 400);
    }
  }
  if (q.search) {
    conditions.push("(p.trackingNumber LIKE ? OR p.id LIKE ? OR rider.name LIKE ? OR rider.email LIKE ?)");
    const search = `%${q.search}%`;
    params.push(search, search, search, search);
  }
  const where = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";
  const from = `FROM PARCEL_ASSIGNMENT pa
    JOIN PARCEL p ON p.id=pa.parcelId
    JOIN \`USER\` rider ON rider.id=pa.riderId
    LEFT JOIN \`USER\` admin ON admin.id=pa.assignedBy`;
  return page<Row>(
    `SELECT COUNT(*) total ${from} ${where}`,
    `SELECT pa.id,pa.parcelId,p.trackingNumber,pa.riderId,rider.name riderName,
      rider.email riderEmail,admin.name assignedByName,pa.acceptedAt,
      CASE WHEN pa.rejectedAt IS NOT NULL THEN 'rejected'
        WHEN pa.unassignedAt IS NOT NULL THEN 'withdrawn'
        WHEN pa.acceptedAt IS NULL THEN 'awaiting_response'
        WHEN LOWER(p.currentStatus) IN ('delivered','cancelled') THEN 'completed'
        ELSE 'accepted' END assignmentStatus
      ${from} ${where} ORDER BY pa.id DESC LIMIT ? OFFSET ?`,
    params,
    q
  );
}

export async function listRiders(q: ListQuery) {
  const cond:string[]=[],p:unknown[]=[];
  if(q.status){
    const status=q.status.toLowerCase();
    if(["available","unavailable"].includes(status)){
      cond.push("LOWER(rp.availability)=?");
      p.push(status);
      if(status==="available"){
        cond.push(`NOT EXISTS (SELECT 1 FROM PARCEL_ASSIGNMENT pa JOIN PARCEL p ON p.id=pa.parcelId
          WHERE pa.riderId=rp.userId AND pa.rejectedAt IS NULL AND pa.unassignedAt IS NULL
          AND (pa.acceptedAt IS NULL OR ${activeParcel("p")}))`);
      }
    }else{
      cond.push("LOWER(rp.approvalStatus)=?");
      p.push(status);
    }
  }
  if(q.search){cond.push("(u.name LIKE ? OR u.email LIKE ? OR rp.riderCode LIKE ?)");
    const s=`%${q.search}%`;p.push(s,s,s);}
  const w=cond.length?`WHERE ${cond.join(" AND ")}`:"";
  const f=`FROM RIDER_PROFILE rp JOIN \`USER\` u ON u.id=rp.userId`;
  return page<Row>(`SELECT COUNT(*) total ${f} ${w}`,
    `SELECT rp.userId,rp.riderCode,rp.approvalStatus,rp.availability,rp.serviceAreas,
      rp.VEHICLE_TYPE,u.name,u.email,u.accountStatus ${f} ${w}
      ORDER BY rp.approvalStatus,u.name LIMIT ? OFFSET ?`,p,q);
}

export async function setRiderApproval(id:string,status:"approved"|"rejected"|"pending",adminId:string){
  const c=await pool.getConnection();
  try{await c.beginTransaction();
    const [r]=await c.query<Row[]>("SELECT approvalStatus FROM RIDER_PROFILE WHERE userId=? FOR UPDATE",[id]);
    if(!r.length)throw new AdminError("Rider profile not found",404);
    if(status!=="approved"){
      const [active]=await c.query<Row[]>(`SELECT pa.id FROM PARCEL_ASSIGNMENT pa
        JOIN PARCEL p ON p.id=pa.parcelId
        WHERE pa.riderId=? AND pa.acceptedAt IS NOT NULL AND pa.rejectedAt IS NULL
        AND pa.unassignedAt IS NULL AND ${activeParcel("p")} LIMIT 1 FOR UPDATE`,[id]);
      if(active.length)throw new AdminError("Rider has an active delivery and cannot be unapproved",409);
      await c.execute(`UPDATE PARCEL_ASSIGNMENT SET unassignedAt=CURRENT_TIMESTAMP
        WHERE riderId=? AND acceptedAt IS NULL AND rejectedAt IS NULL AND unassignedAt IS NULL`,[id]);
      await c.execute("UPDATE RIDER_PROFILE SET availability='unavailable' WHERE userId=?",[id]);
    }
    await c.execute("UPDATE RIDER_PROFILE SET approvalStatus=? WHERE userId=?",[status,id]);
    await audit(c,adminId,"RIDER_APPROVAL_UPDATED","USER",id,{previous:r[0].approvalStatus,status});
    await c.commit();return {riderId:id,approvalStatus:status};
  }catch(e){await c.rollback();throw e;}finally{c.release();}
}

export async function listUsers(q:ListQuery){
  const cond:string[]=[],p:unknown[]=[];
  if(q.status){cond.push("LOWER(u.accountStatus)=?");p.push(q.status.toLowerCase());}
  if(q.search){cond.push("(u.name LIKE ? OR u.email LIKE ? OR u.role LIKE ?)");
    const s=`%${q.search}%`;p.push(s,s,s);}
  const w=cond.length?`WHERE ${cond.join(" AND ")}`:"";
  return page<Row>(`SELECT COUNT(*) total FROM \`USER\` u ${w}`,
    `SELECT u.id,u.name,u.email,u.role,u.accountStatus,u.emailVerified,u.createdAt
      FROM \`USER\` u ${w} ORDER BY u.createdAt DESC LIMIT ? OFFSET ?`,p,q);
}

export async function setUserStatus(id:string,status:"active"|"suspended"|"blocked",adminId:string){
  if(id===adminId)throw new AdminError("You cannot suspend your own admin account",409);
  const c=await pool.getConnection();
  try{await c.beginTransaction();
    const [r]=await c.query<Row[]>("SELECT accountStatus FROM `USER` WHERE id=? FOR UPDATE",[id]);
    if(!r.length)throw new AdminError("User not found",404);
    await c.execute("UPDATE `USER` SET accountStatus=? WHERE id=?",[status,id]);
    await audit(c,adminId,"USER_STATUS_UPDATED","USER",id,{previous:r[0].accountStatus,status});
    await c.commit();return {userId:id,accountStatus:status};
  }catch(e){await c.rollback();throw e;}finally{c.release();}
}

export async function listComplaints(q:ListQuery){
  const cond:string[]=[],p:unknown[]=[];
  if(q.status){cond.push("LOWER(c.status)=?");p.push(q.status.toLowerCase());}
  if(q.search){cond.push("(c.id LIKE ? OR c.contactEmail LIKE ? OR p.trackingNumber LIKE ? OR u.name LIKE ?)");
    const s=`%${q.search}%`;p.push(s,s,s,s);}
  const w=cond.length?`WHERE ${cond.join(" AND ")}`:"";
  const f=`FROM COMPLAINT c LEFT JOIN PARCEL p ON p.id=c.parcelId
    LEFT JOIN \`USER\` u ON u.id=c.submittedBy`;
  return page<Row>(`SELECT COUNT(*) total ${f} ${w}`,
    `SELECT c.id,c.parcelId,p.trackingNumber,c.submittedBy,u.name submitterName,
      c.contactEmail,c.category,c.status ${f} ${w}
      ORDER BY c.id DESC LIMIT ? OFFSET ?`,p,q);
}

export async function setComplaintStatus(id:string,status:"open"|"resolved"|"rejected",adminId:string){
  const c=await pool.getConnection();
  try{await c.beginTransaction();
    const [r]=await c.query<Row[]>("SELECT status FROM COMPLAINT WHERE id=? FOR UPDATE",[id]);
    if(!r.length)throw new AdminError("Complaint not found",404);
    await c.execute("UPDATE COMPLAINT SET status=? WHERE id=?",[status,id]);
    await audit(c,adminId,"COMPLAINT_STATUS_UPDATED","COMPLAINT",id,{previous:r[0].status,status});
    await c.commit();return {complaintId:id,status};
  }catch(e){await c.rollback();throw e;}finally{c.release();}
}

export async function listAuditLogs(q:ListQuery){
  const cond:string[]=[],p:unknown[]=[];
  if(q.status){cond.push("LOWER(a.entityType)=?");p.push(q.status.toLowerCase());}
  if(q.search){cond.push("(a.action LIKE ? OR a.entityType LIKE ? OR a.entityId LIKE ? OR u.name LIKE ?)");
    const s=`%${q.search}%`;p.push(s,s,s,s);}
  const w=cond.length?`WHERE ${cond.join(" AND ")}`:"";
  const f=`FROM AUDIT_LOG a LEFT JOIN \`USER\` u ON u.id=a.actorId`;
  return page<Row>(`SELECT COUNT(*) total ${f} ${w}`,
    `SELECT a.id,a.actorId,u.name actorName,a.action,a.entityType,a.entityId,a.metadata,a.createdAt
      ${f} ${w} ORDER BY a.createdAt DESC LIMIT ? OFFSET ?`,p,q);
}

export async function listNotifications(q: ListQuery) {
  const conditions: string[] = [];
  const params: unknown[] = [];
  if (q.status) {
    conditions.push("LOWER(n.status)=?");
    params.push(q.status.toLowerCase());
  }
  if (q.search) {
    conditions.push("(n.recipientEmail LIKE ? OR n.eventType LIKE ? OR p.trackingNumber LIKE ?)");
    const search = `%${q.search}%`;
    params.push(search, search, search);
  }
  const where = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";
  const from = `FROM NOTIFICATION n JOIN PARCEL p ON p.id=n.parcelId`;
  return page<Row>(
    `SELECT COUNT(*) total ${from} ${where}`,
    `SELECT n.id,n.recipientEmail,n.eventType,p.trackingNumber,n.status,n.retryCount
      ${from} ${where} ORDER BY n.id DESC LIMIT ? OFFSET ?`,
    params,
    q
  );
}

export async function updateRiderAvailability(
  riderId: string,
  availability: "available" | "unavailable"
) {
  const c = await pool.getConnection();
  try {
    await c.beginTransaction();
    const [riders] = await c.query<Row[]>(
      `SELECT rp.approvalStatus,rp.availability,u.accountStatus
       FROM RIDER_PROFILE rp JOIN \`USER\` u ON u.id=rp.userId
       WHERE rp.userId=? FOR UPDATE`,
      [riderId]
    );
    if (!riders.length) throw new AdminError("Rider profile not found", 404);
    if (String(riders[0].approvalStatus).toLowerCase() !== "approved") {
      throw new AdminError("Approved rider profile required", 403);
    }
    if (String(riders[0].accountStatus).toLowerCase() !== "active") {
      throw new AdminError("Active account required", 403);
    }
    if (availability === "available") {
      const [assignments] = await c.query<Row[]>(`SELECT pa.id
        FROM PARCEL_ASSIGNMENT pa JOIN PARCEL p ON p.id=pa.parcelId
        WHERE pa.riderId=? AND pa.rejectedAt IS NULL AND pa.unassignedAt IS NULL
        AND (pa.acceptedAt IS NULL OR ${activeParcel("p")})
        LIMIT 1 FOR UPDATE`, [riderId]);
      if (assignments.length) {
        throw new AdminError("Rider cannot become available while an assignment is active", 409);
      }
    }
    await c.execute("UPDATE RIDER_PROFILE SET availability=? WHERE userId=?", [availability, riderId]);
    await c.commit();
    return { riderId, availability };
  } catch (error) {
    await c.rollback();
    throw error;
  } finally {
    c.release();
  }
}

export async function getMyRiderAssignments(riderId: string) {
  const [rows] = await pool.query<Row[]>(`SELECT pa.id,pa.parcelId,pa.riderId,
    pa.assignedBy,pa.acceptedAt,p.trackingNumber,p.currentStatus,p.expectedDeliveryAt,
    p.weightKg,p.deliveryFee,
    pickup.contactName pickupContactName,pickup.phone pickupPhone,
    pickup.addressLine pickupAddressLine,pickup.city pickupCity,
    recipient.contactName recipientContactName,recipient.phone recipientPhone,
    recipient.addressLine recipientAddressLine,recipient.city recipientCity,
    CASE WHEN pa.acceptedAt IS NULL THEN 'awaiting_response' ELSE 'accepted' END assignmentStatus
    FROM PARCEL_ASSIGNMENT pa JOIN PARCEL p ON p.id=pa.parcelId
    LEFT JOIN ADDRESS pickup ON pickup.id=p.pickupAddressId
    LEFT JOIN ADDRESS recipient ON recipient.id=p.recipientAddressId
    WHERE pa.riderId=? AND pa.rejectedAt IS NULL AND pa.unassignedAt IS NULL
      AND (pa.acceptedAt IS NULL OR ${activeParcel("p")})
    ORDER BY pa.acceptedAt IS NOT NULL,pa.id DESC`, [riderId]);
  return rows;
}

export async function acceptRiderAssignment(assignmentId: string, riderId: string) {
  const c = await pool.getConnection();
  try {
    await c.beginTransaction();
    const [assignments] = await c.query<Row[]>(`SELECT pa.id,pa.parcelId,pa.acceptedAt,
      pa.rejectedAt,pa.unassignedAt,p.currentStatus,rp.approvalStatus,rp.availability,
      u.accountStatus
      FROM PARCEL_ASSIGNMENT pa JOIN PARCEL p ON p.id=pa.parcelId
      JOIN RIDER_PROFILE rp ON rp.userId=pa.riderId
      JOIN \`USER\` u ON u.id=rp.userId
      WHERE pa.id=? AND pa.riderId=? FOR UPDATE`, [assignmentId, riderId]);
    if (!assignments.length) throw new AdminError("Assignment not found", 404);
    const assignment = assignments[0];
    if (assignment.acceptedAt || assignment.rejectedAt || assignment.unassignedAt) {
      throw new AdminError("This offer is no longer available", 409);
    }
    if (String(assignment.approvalStatus).toLowerCase() !== "approved" ||
      String(assignment.accountStatus).toLowerCase() !== "active") {
      throw new AdminError("Approved active rider account required", 403);
    }
    if (String(assignment.availability).toLowerCase() !== "available") {
      throw new AdminError("Rider must be available to accept an offer", 409);
    }
    const previousStatus = String(assignment.currentStatus);
    if (!["pending", "failed"].includes(previousStatus.toLowerCase())) {
      throw new AdminError("Parcel is no longer available for assignment", 409);
    }
    const [otherAssignments] = await c.query<Row[]>(`SELECT pa.id FROM PARCEL_ASSIGNMENT pa
      JOIN PARCEL p ON p.id=pa.parcelId
      WHERE pa.riderId=? AND pa.id<>? AND pa.rejectedAt IS NULL AND pa.unassignedAt IS NULL
      AND (pa.acceptedAt IS NULL OR ${activeParcel("p")}) LIMIT 1 FOR UPDATE`,
    [riderId, assignmentId]);
    if (otherAssignments.length) throw new AdminError("Rider already has an active assignment", 409);

    await c.execute("UPDATE PARCEL_ASSIGNMENT SET acceptedAt=CURRENT_TIMESTAMP WHERE id=?", [assignmentId]);
    await c.execute("UPDATE PARCEL SET currentStatus='Assigned' WHERE id=?", [assignment.parcelId]);
    await event(c, assignment.parcelId, riderId, "RIDER_ACCEPTED_ASSIGNMENT",
      previousStatus, "Assigned", "A rider accepted this parcel.", null);
    await c.commit();
    return { assignmentId, parcelId: assignment.parcelId, currentStatus: "Assigned" };
  } catch (error) {
    await c.rollback();
    throw error;
  } finally {
    c.release();
  }
}

export async function rejectRiderAssignment(
  assignmentId: string,
  riderId: string,
  reason: string
) {
  const c = await pool.getConnection();
  try {
    await c.beginTransaction();
    const [assignments] = await c.query<Row[]>(`SELECT pa.parcelId,pa.acceptedAt,
      pa.rejectedAt,pa.unassignedAt,p.currentStatus
      FROM PARCEL_ASSIGNMENT pa JOIN PARCEL p ON p.id=pa.parcelId
      WHERE pa.id=? AND pa.riderId=? FOR UPDATE`, [assignmentId, riderId]);
    if (!assignments.length) throw new AdminError("Assignment not found", 404);
    const assignment = assignments[0];
    if (assignment.acceptedAt || assignment.rejectedAt || assignment.unassignedAt) {
      throw new AdminError("This offer is no longer available", 409);
    }
    await c.execute(`UPDATE PARCEL_ASSIGNMENT SET rejectedAt=CURRENT_TIMESTAMP,
      rejectionReason=? WHERE id=?`, [reason, assignmentId]);
    const currentStatus = String(assignment.currentStatus);
    await event(c, assignment.parcelId, riderId, "RIDER_REJECTED_ASSIGNMENT",
      currentStatus, currentStatus, "The rider declined this parcel.", reason);
    await c.commit();
    return { assignmentId, parcelId: assignment.parcelId, assignmentStatus: "rejected" };
  } catch (error) {
    await c.rollback();
    throw error;
  } finally {
    c.release();
  }
}

export async function updateRiderParcelStatus(
  assignmentId: string,
  riderId: string,
  status: "Picked Up" | "In Transit" | "Out for Delivery" | "Delivered" | "Failed",
  publicMessage?: string,
  internalNote?: string
) {
  const c = await pool.getConnection();
  try {
    await c.beginTransaction();
    const [assignments] = await c.query<Row[]>(`SELECT pa.parcelId,pa.acceptedAt,
      pa.rejectedAt,pa.unassignedAt,p.currentStatus
      FROM PARCEL_ASSIGNMENT pa JOIN PARCEL p ON p.id=pa.parcelId
      WHERE pa.id=? AND pa.riderId=? FOR UPDATE`, [assignmentId, riderId]);
    if (!assignments.length) throw new AdminError("Assignment not found", 404);
    const assignment = assignments[0];
    if (!assignment.acceptedAt || assignment.rejectedAt || assignment.unassignedAt) {
      throw new AdminError("Accepted active assignment required", 409);
    }
    const previousStatus = String(assignment.currentStatus);
    const nextAllowed: Record<string, string[]> = {
      assigned: ["Picked Up", "Failed"],
      "picked up": ["In Transit", "Failed"],
      "in transit": ["Out for Delivery", "Failed"],
      "out for delivery": ["Delivered", "Failed"]
    };
    if (!nextAllowed[previousStatus.toLowerCase()]?.includes(status)) {
      throw new AdminError(`Cannot change parcel status from ${previousStatus} to ${status}`, 409);
    }

    await c.execute("UPDATE PARCEL SET currentStatus=? WHERE id=?", [status, assignment.parcelId]);
    if (status === "Delivered" || status === "Failed") {
      await c.execute(`UPDATE PARCEL_ASSIGNMENT SET trackingStoppedAt=CURRENT_TIMESTAMP
        WHERE id=? AND trackingStoppedAt IS NULL`, [assignmentId]);
    }
    if (status === "Failed") {
      await c.execute(`UPDATE PARCEL_ASSIGNMENT SET unassignedAt=CURRENT_TIMESTAMP
        WHERE id=? AND unassignedAt IS NULL`, [assignmentId]);
    }
    await event(c, assignment.parcelId, riderId, "RIDER_UPDATED_DELIVERY_STATUS",
      previousStatus, status, publicMessage ?? null, internalNote ?? null);
    await c.commit();
    return { assignmentId, parcelId: assignment.parcelId, currentStatus: status };
  } catch (error) {
    await c.rollback();
    throw error;
  } finally {
    c.release();
  }
}
