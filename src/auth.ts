import { betterAuth } from "better-auth";
import { pool } from "./config/db";
import { createAuthMiddleware, APIError } from "better-auth/api";

export const auth = betterAuth({
    database:pool,
    emailAndPassword: {
        enabled: true,
        minPasswordLength: 8,
        maxPasswordLength: 128,
    },

    hooks: {
    before: createAuthMiddleware(async (ctx) => {
        if (ctx.path !== "/sign-up/email") return;

        const password = ctx.body?.password;

        const strongPassword =
            typeof password === "string" &&
            /^(?=.*[A-Z])(?=.*[a-z])(?=.*\d)(?=.*[@$!*?&])[A-Za-z\d@$!*?&]{8,}$/.test(password);

        if (!strongPassword) {
            throw new APIError("BAD_REQUEST", {
                message: "Password must contain uppercase, lowercase, number, and special character.",
            });
        }
    }),
},

    baseURL: process.env.Backend_URL || "http://localhost:5000",
    secret: process.env.BETTER_AUTH_SECRET || "1jmukFOvfedkzwrewc7XGVZBf9KfaX0c",
    trustedOrigins: [process.env.Frontend_URL || "http://localhost:3000"],


    user: {
        modelName: "USER",
        
        additionalFields: {
            role: {
                type: "string",
                required: false,
                input: false,
                defaultValue: "user",
            },
            accountStatus: {
                type: "string",
                required: false,
                input: false,
                defaultValue: "active",
            },
        },
    },

    session: {
    expiresIn: 60 * 60 * 24 * 7, // 7 din (second e)
    updateAge: 60 * 60 * 24,     // 1 din por por session refresh hobe
  },
})
