import { Request, Response } from "express";
import { randomUUID } from "crypto";
import { pool } from "../../config/db.js";
import { ComplaintSchema } from "./complaint.schema.js";

// Create Complaint
export const createComplaint = async (req: Request,res: Response) => {
  try {
    const validation = ComplaintSchema.safeParse(req.body);

    if (!validation.success) {
      return res.status(400).json({
        message: "Validation failed",
        errors: validation.error.issues,
      });
    }

    const {
      parcelId,
      submittedBy,
      contactEmail,
      category,
      status,
    } = validation.data;

    const id = randomUUID();

    const sql = `
      INSERT INTO COMPLAINT
      (id, 
      parcelId, 
      submittedBy, 
      contactEmail, 
      category, 
      status)
      VALUES (?, ?, ?, ?, ?, ?)
    `;

    await pool.query(sql, [
      id,
      parcelId,
      submittedBy,
      contactEmail,
      category,
      status,
    ]);

    return res.status(201).json({
      message: "Complaint submitted successfully",
      data: {
        id,
        parcelId,
        submittedBy,
        contactEmail,
        category,
        status,
      },
    });
  } catch (error) {
    console.error("Create complaint error:", error);

    return res.status(500).json({
      message: "Internal server error",
    });
  }
};

// Get All Complaints
export const getComplaints = async (req: Request,res: Response) => {
  try {
    const sql = `SELECT * FROM COMPLAINT`;

    const [rows] = await pool.query(sql);

    return res.status(200).json({
      message: "Complaints retrieved successfully",
      data: rows,
    });
  } catch (error) {
    console.error("Get complaints error:", error);

    return res.status(500).json({
      message: "Internal server error",
    });
  }
};

// Get Complaint By ID
export const getComplaintById = async (req: Request,res: Response) => {
  try {
    const { id } = req.params;

    const sql = `SELECT * FROM COMPLAINT WHERE id = ?`;

    const [rows]: any = await pool.query(sql, [id]);

    if (rows.length === 0) {
      return res.status(404).json({
        message: "Complaint not found",
      });
    }

    return res.status(200).json({
      message: "Complaint retrieved successfully",
      data: rows[0],
    });
  } catch (error) {
    console.error("Get complaint by ID error:", error);

    return res.status(500).json({
      message: "Internal server error",
    });
  }
};

// Get Complaints By Parcel ID
export const getComplaintsByParcelId = async (req: Request,res: Response) => {
  try {
    const { parcelId } = req.params;

    const sql = `SELECT * FROM COMPLAINT WHERE parcelId = ?`;

    const [rows] = await pool.query(sql, [parcelId]);

    return res.status(200).json({
      message: "Complaints retrieved successfully",
      data: rows,
    });
  } catch (error) {
    console.error("Get complaints by parcel ID error:", error);

    return res.status(500).json({
      message: "Internal server error",
    });
  }
};