import { z } from 'zod';

export const UserSchema = z.object({
    name: z.string().trim().min(1, 'Name is required').max(50),

    email: z.string()
        .trim()
        .toLowerCase()
        .email('Invalid email address')
        .max(60),

    password: z.string()
        .min(8, 'Password must be at least 8 characters')
        .regex(
            /^(?=.*[A-Z])(?=.*[a-z])(?=.*\d)(?=.*[@$!*?&])[A-Za-z\d@$!*?&]{8,}$/,
            'Password must contain at least one uppercase letter, one lowercase letter, one number, and one special character'
        ),

    role: z.enum(['CUSTOMER', 'RIDER', 'ADMIN', 'DISPATCHER']).default('CUSTOMER')
});


export const UserUpdateSchema = UserSchema
    .pick({
        name: true,
        email: true
    })
    .partial()
    .refine((data) => data.name !== undefined || data.email !== undefined, {
        message: 'At least one of name or email must be provided'
    }
);

export type UserInput = z.infer<typeof UserSchema>;
export type UserUpdateInput = z.infer<typeof UserUpdateSchema>;