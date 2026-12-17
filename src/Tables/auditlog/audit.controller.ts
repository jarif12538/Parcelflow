import { Request, Response } from "express";
import { randomUUID } from "crypto";
import { pool } from "../../config/db.js";
import { AuditLogSchema } from "./audit.schema.js";

// Create Audit Log
export const createAuditLog = async (req: Request,res: Response) => {
  try {
    const validation = AuditLogSchema.safeParse(req.body);

    if (!validation.success) {
      return res.status(400).json({
        message: "Validation failed",
        errors: validation.error.issues,
      });
    }

    const {
      actorId,
      action,
      entityType,
      entityId,
      metadata,
    } = validation.data;

    const id = randomUUID();

    const metadataJson = metadata
      ? JSON.stringify(metadata)
      : null;

    const sql = `
      INSERT INTO AUDIT_LOG
      (id, actorId, action, entityType, entityId, metadata)
      VALUES (?, ?, ?, ?, ?, ?)
    `;

    await pool.query(sql, [
      id,
      actorId,
      action,
      entityType,
      entityId,
      metadataJson,
    ]);

    return res.status(201).json({
      message: "Audit log created successfully",
      data: {
        id,
        actorId,
        action,
        entityType,
        entityId,
        metadata,
      },
    });
  } catch (error) {
    console.error("Create audit log error:", error);

    return res.status(500).json({
      message: "Internal server error",
    });
  }
};

// Get All Audit Logs
export const getAuditLogs = async (req: Request,res: Response) => {
  try {
    const sql = `
      SELECT * FROM AUDIT_LOG
      ORDER BY createdAt DESC
    `;

    const [rows] = await pool.query(sql);

    return res.status(200).json({
      message: "Audit logs retrieved successfully",
      data: rows,
    });
  } catch (error) {
    console.error("Get audit logs error:", error);

    return res.status(500).json({
      message: "Internal server error",
    });
  }
};

// Get Audit Log By ID
export const getAuditLogById = async (req: Request,res: Response) => {
  try {
    const { id } = req.params;

    const sql = `
      SELECT * FROM AUDIT_LOG
      WHERE id = ?
    `;

    const [rows]: any = await pool.query(sql, [id]);

    if (rows.length === 0) {
      return res.status(404).json({
        message: "Audit log not found",
      });
    }

    return res.status(200).json({
      message: "Audit log retrieved successfully",
      data: rows[0],
    });
  } catch (error) {
    console.error("Get audit log by ID error:", error);

    return res.status(500).json({
      message: "Internal server error",
    });
  }
};

// Get Audit Logs By Actor ID
export const getAuditLogsByActorId = async (req: Request,res: Response) => {
  try {
    const { actorId } = req.params;

    const sql = `
      SELECT * FROM AUDIT_LOG
      WHERE actorId = ?
      ORDER BY createdAt DESC
    `;

    const [rows] = await pool.query(sql, [actorId]);

    return res.status(200).json({
      message: "Audit logs retrieved successfully",
      data: rows,
    });
  } catch (error) {
    console.error("Get audit logs by actor ID error:", error);

    return res.status(500).json({
      message: "Internal server error",
    });
  }
};
