# Admin API

All routes below are mounted under `/admin` and require a signed-in Better Auth
session and an active `USER` account whose role is `admin` (case-insensitive).
Unauthenticated requests receive `401`; signed-in non-admin or inactive users
receive `403`. Configure a unique `BETTER_AUTH_SECRET` in production.

List endpoints accept `page` (default `1`), `limit` (default `20`, maximum `100`),
`search`, and where applicable `status`. A successful list response contains
`data` and `pagination` (`page`, `limit`, `total`, `totalPages`).

## Operations

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/admin/dashboard` | Parcel counts and pipeline, available/pending riders, open complaints, recent parcels |
| GET | `/admin/parcels` | Search/filter parcel list |
| GET | `/admin/parcels/:id` | Full parcel details by database ID |
| GET | `/admin/parcels/tracking/:trackingNumber` | Full parcel details by customer tracking number |
| POST | `/admin/parcels/:id/assign` | Offer a Pending/Failed parcel to a free, approved, available rider; parcel status does not change until rider accepts |
| PATCH | `/admin/parcels/:id/unassign` | Withdraw an offer before rider response |
| PATCH | `/admin/parcels/:id/status` | Cancel a parcel with an internal note |
| GET | `/admin/assignments` | Search/filter assignment history (`active`, `rejected`, `unassigned`) |
| GET | `/admin/riders` | Search/filter rider directory by approval (`approved`, `pending`, `rejected`) or availability (`available`, `unavailable`); NID numbers are not returned |
| GET | `/admin/users` | Search/filter users; password hashes are never returned |
| GET | `/admin/complaints` | Search/filter complaints |
| PATCH | `/admin/complaints/:id/status` | Resolve, reopen, or reject a complaint |
| GET | `/admin/notifications` | Search/filter notification delivery records |
| GET | `/admin/audit-logs` | Search/filter admin audit history; `status` filters by entity type |

Assign rider request:

```json
{ "riderId": "approved-rider-user-uuid" }
```

The dispatcher ID is taken from the authenticated session, not from the request
body. A parcel can be offered while `Pending` or `Failed`, but only if it has no
open offer or accepted assignment. The rider must be approved, active, available,
and free of other open deliveries. Offering a parcel creates a pending
assignment; it does not mark the parcel as being delivered.

Unassign request:

```json
{ "reason": "Dispatch offer withdrawn." }
```

Only an offer awaiting the rider's decision can be withdrawn. Withdrawing preserves
the parcel's current `Pending` or `Failed` status.

Status update request:

```json
{ "status": "Cancelled", "internalNote": "Customer cancelled the shipment." }
```

Admins can cancel parcels that have not already been delivered or cancelled.
Riders own assignment acceptance and delivery progress.

## People and support

Rider-facing endpoints use the rider's signed-in account:

| Method | Path | Purpose |
| --- | --- | --- |
| POST | `/parcels` | Signed-in customer creates their own parcel; sender ID comes from the session |
| POST | `/riders` | Signed-in user submits a rider profile application; approval starts as pending and availability as unavailable |
| GET | `/riders/me` | Rider views their own profile |
| PATCH | `/riders/me/availability` | Approved rider sets their own availability; cannot become available while an assignment is active |
| GET | `/parcel-assign/mine` | Approved rider sees their open offer/active assignment |
| POST | `/parcel-assign/:id/accept` | Rider accepts their own pending offer; parcel becomes `Assigned` |
| POST | `/parcel-assign/:id/reject` | Rider rejects their own offer with a reason; parcel remains available for dispatch |
| PATCH | `/parcel-assign/:id/status` | Accepted rider updates delivery progress |
| POST | `/rider-location` | Approved rider records a location only for their own active accepted assignment |
| GET | `/rider-location/assignment/:assignmentId` | Admin reads location history for an assignment |
| GET | `/rider-location/:id` | Admin reads a location record |

Rider delivery progression:

- Offer remains pending until the rider accepts or rejects it.
- Accept changes parcel status from `Pending`/`Failed` to `Assigned`.
- Accepted rider updates `Assigned` → `Picked Up` → `In Transit` → `Out for Delivery` → `Delivered`.
- Rider may report `Failed` during delivery; admin can then offer it to another free rider.
- Only the signed-in rider assigned to that parcel can accept, reject, or update its delivery status.

Rider profile applications cannot choose their own approval or availability fields.
The profile defaults to `pending`/`unavailable`; an approval process must mark it
approved before the rider can receive or act on offers.

The legacy `POST /parcel-assign` and `GET /parcel-assign` routes also require an
admin session. The legacy POST uses the same dispatch checks and ignores any
client-supplied dispatcher ID.

## Bootstrap an admin account

Create the account through the normal sign-up flow first, then promote that
specific account directly in the database using its email:

```sql
UPDATE `USER`
SET role = 'admin'
WHERE email = 'admin@example.com';
```

Do not expose an admin-promotion endpoint to public users. Admin access checks
the current database role on every request.
