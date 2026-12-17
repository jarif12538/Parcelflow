CREATE TABLE IF NOT EXISTS `USER` (
    id CHAR(36) NOT NULL PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(150) NOT NULL UNIQUE,
    passwordHash VARCHAR(255) DEFAULT NULL,
    role VARCHAR(30) NOT NULL,
    accountStatus VARCHAR(30) NOT NULL,
    emailVerifiedAt DATETIME DEFAULT NULL,
    createdAt TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS RIDER_PROFILE (
    userId CHAR(36) NOT NULL PRIMARY KEY,
    riderCode VARCHAR(50) NOT NULL UNIQUE,
    approvalStatus VARCHAR(30) NOT NULL,
    availability VARCHAR(30) NOT NULL,
    serviceAreas VARCHAR(255) DEFAULT NULL,
    Nid_Number VARCHAR(50) NOT NULL,      
    VEHICLE_TYPE VARCHAR(30) NOT NULL,    
    CONSTRAINT fk_rider_user FOREIGN KEY (userId) REFERENCES `USER`(id) ON DELETE CASCADE 
);

CREATE TABLE IF NOT EXISTS ADDRESS (
    id CHAR(36) NOT NULL PRIMARY KEY,
    userId CHAR(36) NOT NULL,
    contactName VARCHAR(100) NOT NULL,
    phone VARCHAR(20) NOT NULL,
    email VARCHAR(150) DEFAULT NULL,
    addressLine VARCHAR(255) NOT NULL,
    city VARCHAR(100) NOT NULL,
    INDEX idx_address_user (userId),
    CONSTRAINT fk_address_user FOREIGN KEY (userId) REFERENCES `USER`(id) ON DELETE CASCADE 
);

CREATE TABLE IF NOT EXISTS PARCEL (
    id CHAR(36) NOT NULL PRIMARY KEY,
    trackingNumber VARCHAR(100) NOT NULL UNIQUE,
    senderId CHAR(36) NOT NULL,
    pickupAddressId CHAR(36) NOT NULL,
    recipientAddressId CHAR(36) NOT NULL,
    weightKg DECIMAL(10,2) NOT NULL,
    deliveryFee DECIMAL(10,2) NOT NULL,
    currentStatus VARCHAR(30) NOT NULL,
    expectedDeliveryAt DATETIME DEFAULT NULL,
    INDEX idx_parcel_sender (senderId),
    INDEX idx_parcel_pickup (pickupAddressId),
    INDEX idx_parcel_recipient (recipientAddressId),
    CONSTRAINT fk_parcel_sender    FOREIGN KEY (senderId)           REFERENCES `USER`(id)    ON DELETE RESTRICT,
    CONSTRAINT fk_parcel_pickup    FOREIGN KEY (pickupAddressId)    REFERENCES ADDRESS(id) ON DELETE RESTRICT,
    CONSTRAINT fk_parcel_recipient FOREIGN KEY (recipientAddressId) REFERENCES ADDRESS(id) ON DELETE RESTRICT
);

CREATE TABLE IF NOT EXISTS PARCEL_ASSIGNMENT (
    id CHAR(36) NOT NULL PRIMARY KEY,
    parcelId CHAR(36) NOT NULL,
    riderId CHAR(36) NOT NULL,
    assignedBy CHAR(36) DEFAULT NULL,
    acceptedAt DATETIME DEFAULT NULL,
    rejectedAt DATETIME DEFAULT NULL,
    rejectionReason VARCHAR(255) DEFAULT NULL,
    unassignedAt DATETIME DEFAULT NULL,
    trackingConsentAt DATETIME DEFAULT NULL,
    trackingStoppedAt DATETIME DEFAULT NULL,
    INDEX idx_assignment_parcel (parcelId),
    INDEX idx_assignment_rider (riderId),
    INDEX idx_assignment_assigned_by (assignedBy),
    UNIQUE KEY uq_assignment_parcel (id, parcelId),
    CONSTRAINT fk_assignment_parcel     FOREIGN KEY (parcelId)   REFERENCES PARCEL(id)              ON DELETE CASCADE,
    CONSTRAINT fk_assignment_rider      FOREIGN KEY (riderId)    REFERENCES RIDER_PROFILE(userId)   ON DELETE RESTRICT,
    CONSTRAINT fk_assignment_dispatcher FOREIGN KEY (assignedBy) REFERENCES `USER`(id)                ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS PARCEL_EVENT (
    id CHAR(36) NOT NULL PRIMARY KEY,
    parcelId CHAR(36) NOT NULL,
    actorId CHAR(36) NOT NULL,
    eventType VARCHAR(50) NOT NULL,
    previousStatus VARCHAR(30) DEFAULT NULL,
    newStatus VARCHAR(30) DEFAULT NULL,
    publicMessage VARCHAR(255) DEFAULT NULL,
    internalNote TEXT DEFAULT NULL,
    createdAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_event_parcel (parcelId),
    INDEX idx_event_actor (actorId),
    CONSTRAINT fk_event_parcel FOREIGN KEY (parcelId) REFERENCES PARCEL(id) ON DELETE CASCADE,
    CONSTRAINT fk_event_actor  FOREIGN KEY (actorId)  REFERENCES `USER`(id)   ON DELETE RESTRICT
);

CREATE TABLE IF NOT EXISTS DELIVERY_OTP (
    id CHAR(36) NOT NULL PRIMARY KEY,
    parcelId CHAR(36) NOT NULL,
    assignmentId CHAR(36) NOT NULL,
    otpHash VARCHAR(255) NOT NULL,
    expiresAt DATETIME NOT NULL,
    attempts INT NOT NULL DEFAULT 0,
    verifiedAt DATETIME DEFAULT NULL,
    invalidatedAt DATETIME DEFAULT NULL,
    INDEX idx_otp_parcel (parcelId),
    INDEX idx_otp_assignment (assignmentId),
    CONSTRAINT fk_otp_assignment_parcel FOREIGN KEY (assignmentId, parcelId)
        REFERENCES PARCEL_ASSIGNMENT(id, parcelId) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS RIDER_LOCATION (
    id CHAR(36) NOT NULL PRIMARY KEY,
    assignmentId CHAR(36) DEFAULT NULL,
    latitude FLOAT NOT NULL,
    longitude FLOAT NOT NULL,
    recordedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_location_assignment (assignmentId),
    CONSTRAINT fk_location_assignment FOREIGN KEY (assignmentId) REFERENCES PARCEL_ASSIGNMENT(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS NOTIFICATION (
    id CHAR(36) NOT NULL PRIMARY KEY,
    parcelId CHAR(36) NOT NULL,
    recipientEmail VARCHAR(150) NOT NULL,
    eventType VARCHAR(50) NOT NULL,
    status VARCHAR(30) NOT NULL,
    retryCount INT NOT NULL DEFAULT 0,
    INDEX idx_notification_parcel (parcelId),
    CONSTRAINT fk_notification_parcel FOREIGN KEY (parcelId) REFERENCES PARCEL(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS COMPLAINT (
    id CHAR(36) NOT NULL PRIMARY KEY,
    parcelId CHAR(36) NOT NULL,
    submittedBy CHAR(36) NOT NULL,
    contactEmail VARCHAR(150) NOT NULL,
    category VARCHAR(50) NOT NULL,
    status VARCHAR(30) NOT NULL,
    INDEX idx_complaint_parcel (parcelId),
    INDEX idx_complaint_user (submittedBy),
    CONSTRAINT fk_complaint_parcel FOREIGN KEY (parcelId)    REFERENCES PARCEL(id) ON DELETE CASCADE,
    CONSTRAINT fk_complaint_user   FOREIGN KEY (submittedBy) REFERENCES `USER`(id)   ON DELETE RESTRICT
);

CREATE TABLE IF NOT EXISTS AUDIT_LOG (
    id CHAR(36) NOT NULL PRIMARY KEY,
    actorId CHAR(36) NOT NULL,
    action VARCHAR(100) NOT NULL,
    entityType VARCHAR(50) NOT NULL,
    entityId CHAR(36) NOT NULL,
    metadata LONGTEXT DEFAULT NULL,
    createdAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_audit_actor (actorId),
    INDEX idx_audit_entity (entityType, entityId),
    CONSTRAINT fk_audit_actor FOREIGN KEY (actorId) REFERENCES `USER`(id) ON DELETE RESTRICT
);
