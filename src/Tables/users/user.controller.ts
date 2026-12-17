import { Request, Response } from 'express';
import { pool } from '../../config/db.js';
import { randomUUID } from 'crypto';
import bcrypt from 'bcryptjs';
import { UserSchema ,UserUpdateSchema } from './user.schema.js';

export const getUsers = async (req: Request, res: Response) => {
    try {
        const [rows] = await pool.query(
            `SELECT
                id,
                name,
                email,
                role,
                accountStatus,
                emailVerified,
                createdAt
             FROM \`USER\``
        );

        res.status(200).json({
            message: 'Users retrieved successfully',
            data: rows
        });

    } catch (error) {
        console.error('Error retrieving users:', error);

        res.status(500).json({
            message: 'Internal server error'
        });
    }
};

export const getUserById = async (req: Request, res: Response) => {
    const { id } = req.params;

    try {
        const [rows] = await pool.query(
            `SELECT
                id,
                name,
                email,
                role,
                accountStatus,
                emailVerified,
                createdAt
             FROM \`USER\`
             WHERE id = ?`,
             [id]
        );

        if ((rows as any[]).length === 0) {
            return res.status(404).json({
                message: 'User not found'
            });
        }

        res.status(200).json({
            message: 'User retrieved successfully',
            data: rows
        });

    } catch (error) {
        console.error('Error retrieving user:', error);

        res.status(500).json({
            message: 'Internal server error'
        });
    }
};

/*
export const createUser = async (req: Request, res: Response) => {
  try {

    // Validate the input using Zod schema
    
    const result = UserSchema.safeParse(req.body);

    if (!result.success) {
      return res.status(400).json({
        message: 'Validation failed',
        errors: result.error.issues
      });
    }

    // Validate required fields
    const { name, email, password } = result.data;// Destructure the validated data
    const accountStatus = 'ACTIVE'; // Default account status for new users
    
    // Check if the email already exists
    const [existingUser] = await pool.query(
      'SELECT id FROM `USER` WHERE email = ?',
      [email.toLowerCase().trim()]
    );

    if ((existingUser as any[]).length > 0) {
      return res.status(409).json({
        message: 'Email already exists'
      });
    }

    // Hash the password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Generate a unique ID for the new user
    const id = randomUUID();
    const role = 'CUSTOMER'; // Default role for new users
    
    //Insert the new user into the database
     await pool.execute(
      `INSERT INTO \`USER\` (
       id, 
       name, 
       email, 
       passwordHash, 
       role, 
       accountStatus) 
      VALUES (?, ?, ?, ?, ?, ?)`,
      [
        id,
         name.trim(),
        email.toLowerCase().trim(),
        hashedPassword,
         role,
        accountStatus
      ]
    );
    
    res.status(201).json({
      message: 'User created successfully',
      data: {
        id,
        name: name.trim(),
        email: email.toLowerCase().trim(),
        accountStatus: 'ACTIVE'
      }
    });
  } catch (error) {
    console.error('Error creating user:', error);
    if (typeof error === 'object' && error !== null && 'code' in error && (error as any).code === 'ER_DUP_ENTRY') {
      return res.status(409).json({
        message: 'Email already exists'
      });
    }
    res.status(500).json({
      message: 'Internal server error for post request',
    });
  }
};
*/

export const updateUserById = async (req: Request, res: Response) => {
  try {
    const { id,name } = req.params;
  
    const result = UserUpdateSchema.safeParse(req.body);

    if (!result.success) {
      return res.status(400).json({
        message: 'Validation failed',
        errors: result.error.issues
      });
      return;
    }
   // 
    const [existingUser] = await pool.query(
      'SELECT id FROM `USER` WHERE id = ? AND name = ?',
      [id, name]
    );


    // Check if the user exists
    if ((existingUser as any[]).length === 0) {
      return res.status(404).json({
        message: 'User not found'
      });
    }
    // Update the user in the database
    await pool.execute(
      'UPDATE `USER` SET name = COALESCE(?, name), email = COALESCE(?, email) WHERE id = ? AND name = ?',
      [
        result.data.name?.trim() || null,
        result.data.email?.toLowerCase().trim() || null,
        id,
        name
      ]
    );
    
    res.status(200).json({
      message: 'User updated successfully'
    });
  } catch (error) {
    console.error('Error updating user:', error);
    res.status(500).json({
      message: 'Internal server error for put request',
    });
  }
};

export const deleteUserById = async (req: Request, res: Response) => {
  try {
    const { id, name } = req.params;
    
    // Check if the user exists
    const [existingUser] = await pool.query(
      'SELECT id FROM `USER` WHERE id = ? AND name = ?',
      [id, name]
    );

    if ((existingUser as any[]).length === 0) {
      return res.status(404).json({
        message: 'User not found'
      });
    }

    // Delete the user from the database
    await pool.execute(
      'DELETE FROM `USER` WHERE id = ? AND name = ?',
      [id, name]
    );

    res.status(200).json({
      message: 'User deleted successfully'
    });
  } catch (error) {
    console.error('Error deleting user:', error);
    res.status(500).json({
      message: 'Internal server error for delete request',
    });
  }
};
